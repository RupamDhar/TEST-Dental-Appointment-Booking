import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchAllBookings } from '../api';
import { formatDayTitle, formatTime, toDateKey } from '../utils';
import { supabase, supabaseConfigured } from '../supabase';
import LoginForm from './LoginForm';

const POLL_MS = 15000;
const NEW_GLOW_MS = 60000;

const FILTERS = [
  { id: 'today', label: 'Today' },
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: 'week', label: 'This week' },
  { id: 'all', label: 'All' },
];

function todayKey() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return toDateKey(d);
}

function tomorrowKey() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(0, 0, 0, 0);
  return toDateKey(d);
}

function daysAheadKey(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(0, 0, 0, 0);
  return toDateKey(d);
}

function agoString(iso) {
  if (!iso) return '';
  const then = new Date(iso).getTime();
  const seconds = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (seconds < 30) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

function playChime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;

    const make = (freq, start, dur) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.12, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur);
    };

    make(660, 0, 0.4);
    make(880, 0.12, 0.5);
  } catch (_) { /* audio blocked, no-op */ }
}

async function notifyBrowser(booking) {
  if (!('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    new Notification('New booking · Willow Lane', {
      body: `${booking.name} · ${booking.time} on ${booking.date}`,
      tag: `booking-${booking.id}`,
    });
  } catch (_) { /* no-op */ }
}

export default function AdminPage() {
  const [session, setSession] = useState(undefined); // undefined = not checked yet, null = signed out
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState('today');
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [newIds, setNewIds] = useState(() => new Set());
  const [toast, setToast] = useState(null);
  const [notifPermission, setNotifPermission] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
  );

  const seenIdsRef = useRef(new Set());
  const firstLoadRef = useRef(true);

  // Watch the auth session — set on mount, keep in sync as it changes
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, sess) => {
      console.log('Auth state changed', _event, sess);
      setSession(sess);
      // Reset polling state when auth changes
      seenIdsRef.current = new Set();
      firstLoadRef.current = true;
      setBookings([]);
      setNewIds(new Set());
      setToast(null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return; // don't poll unless signed in
    let cancelled = false;
    // console.log(session);

    async function poll() {
      try {
        const all = await fetchAllBookings(session.access_token);
        if (cancelled) return;

        if (firstLoadRef.current) {
          all.forEach((b) => seenIdsRef.current.add(String(b.id)));
          firstLoadRef.current = false;
        } 
        else {
          const fresh = all.filter((b) => !seenIdsRef.current.has(String(b.id)));
          if (fresh.length > 0) {
            fresh.forEach((b) => seenIdsRef.current.add(String(b.id)));
            const freshIdSet = new Set(fresh.map((b) => String(b.id)));
            setNewIds((prev) => new Set([...prev, ...freshIdSet]));
            playChime();
            notifyBrowser(fresh[fresh.length - 1]);
            setToast({
              count: fresh.length,
              at: Date.now(),
              latest: fresh[fresh.length - 1],
            });
            // Clear "new" glow after a minute
            setTimeout(() => {
              setNewIds((prev) => {
                const next = new Set(prev);
                freshIdSet.forEach((id) => next.delete(id));
                return next;
              });
            }, NEW_GLOW_MS);
          }
        }

        setBookings(all);
        setLastUpdated(Date.now());
        setError(null);
      } catch (e) {
        if (!cancelled) setError(e.message);
      }
    }

    poll();
    const interval = setInterval(poll, POLL_MS);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [session]);

  // Force "ago" strings to refresh every 20s
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 20000);
    return () => clearInterval(id);
  }, []);

  const filtered = useMemo(() => {
    const t = todayKey();
    const tm = tomorrowKey();
    const wk = daysAheadKey(7);
    return bookings
      .filter((b) => {
        if (filter === 'today') return b.date === t;
        if (filter === 'tomorrow') return b.date === tm;
        if (filter === 'week') return b.date >= t && b.date <= wk;
        return true;
      })
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  }, [bookings, filter]);

  const grouped = useMemo(() => {
    const map = new Map();
    for (const b of filtered) {
      if (!map.has(b.date)) map.set(b.date, []);
      map.get(b.date).push(b);
    }
    return [...map.entries()];
  }, [filtered]);

  const askNotifications = async () => {
    if (!('Notification' in window)) return;
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  // Auth gate — four states
  if (!supabaseConfigured) {
    return (
      <div className="login-shell">
        <div className="login-card">
          <div className="eyebrow" style={{ marginBottom: 10 }}>Setup incomplete</div>
          <h2 className="login-title">Add your Supabase keys.</h2>
          <p className="login-lede" style={{ marginTop: 12 }}>
            Create <code>frontend/.env</code> with <code>VITE_SUPABASE_URL</code> and
            {' '}<code>VITE_SUPABASE_ANON_KEY</code>, then restart the dev server.
          </p>
        </div>
      </div>
    );
  }
  if (session === undefined) {
    return <div className="loading" style={{ paddingTop: 120 }}>Loading…</div>;
  }
  if (session === null) {
    return <LoginForm />;
  }
  else return (
    <div className="admin">
      <header className="admin-head">
        <div>
          <div className="mark" style={{ marginBottom: 10 }}>
            <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M6 26 C 10 18, 14 12, 22 6" stroke="#7A8F6C" strokeWidth="1.3" strokeLinecap="round" />
              <path d="M12 22 C 14 20, 17 17, 20 15 C 18 19, 15 22, 12 22 Z" fill="#7A8F6C" fillOpacity="0.9" />
              <path d="M17 15 C 19 13, 22 11, 25 10 C 24 13, 21 15, 17 15 Z" fill="#7A8F6C" fillOpacity="0.7" />
              <circle cx="24" cy="7" r="1.4" fill="#C87850" />
            </svg>
            <span className="mark-word">Willow Lane · Day Book</span>
          </div>
          <div className="eyebrow">
            Admin view · live · signed in as {session.user?.email}
          </div>
        </div>

        <div className="admin-head-actions">
          <div className="live-dot" title={lastUpdated ? `Updated ${agoString(new Date(lastUpdated).toISOString())}` : ''}>
            <span className="dot" />
            <span className="live-label">
              {lastUpdated ? `Updated ${agoString(new Date(lastUpdated).toISOString())}` : 'Connecting…'}
            </span>
          </div>
          {notifPermission === 'default' && (
            <button className="btn-ghost" onClick={askNotifications}>
              Enable desktop pings
            </button>
          )}
          {notifPermission === 'denied' && (
            <span className="hint-denied">Pings blocked in browser settings</span>
          )}
          {notifPermission === 'granted' && (
            <span className="hint-ok">Desktop pings on</span>
          )}
          <button className="btn-link" onClick={signOut} style={{ padding: '4px 0' }}>
            Sign out
          </button>
        </div>
      </header>

      <nav className="filter-tabs" aria-label="Filter bookings">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            className={`filter-tab${filter === f.id ? ' is-active' : ''}`}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
        <div className="filter-count">
          {filtered.length} {filtered.length === 1 ? 'booking' : 'bookings'}
        </div>
      </nav>

      {error && <div className="error" style={{ margin: '20px 0' }}>{error}</div>}

      {toast && (
        <div className="toast" role="status" onClick={() => setToast(null)}>
          <span className="toast-dot" />
          {toast.count === 1
            ? `New booking — ${toast.latest.name} · ${toast.latest.time}, ${formatDayTitle(toast.latest.date)}`
            : `${toast.count} new bookings just came in`}
          <span className="toast-dismiss">Dismiss</span>
        </div>
      )}

      {grouped.length === 0 && (
        <div className="admin-empty">
          <p>Nothing on the book for this range.</p>
        </div>
      )}

      {grouped.map(([date, group]) => (
        <section key={date} className="admin-day">
          <h3 className="admin-day-title">{formatDayTitle(date)}</h3>
          <div className="admin-list">
            {group.map((b) => {
              const t = formatTime(b.time);
              const isNew = newIds.has(String(b.id));
              return (
                <article
                  key={b.id}
                  className={`admin-row${isNew ? ' is-new' : ''}`}
                >
                  <div className="admin-time">
                    {t.h}:{t.m}
                    <span className="meridiem">{t.meridiem}</span>
                  </div>
                  <div className="admin-body">
                    <div className="admin-name-row">
                      <span className="admin-name">{b.name}</span>
                      {isNew && <span className="new-badge">New</span>}
                    </div>
                    <div className="admin-meta">
                      <a href={`tel:${b.phone}`} className="admin-phone">
                        {b.phone}
                      </a>
                      {b.email && (
                        <>
                          <span className="dot-sep">·</span>
                          <a href={`mailto:${b.email}`} className="admin-email">
                            {b.email}
                          </a>
                        </>
                      )}
                    </div>
                    {b.reason && (
                      <div className="admin-reason">"{b.reason}"</div>
                    )}
                  </div>
                  <div className="admin-when">
                    booked {agoString(b.created_at)}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}

      <p className="footnote" style={{ marginTop: 40 }}>
        This page updates every 15 seconds. Unprotected in this build — add
        authentication before deploying.
      </p>
    </div>
  );
}
