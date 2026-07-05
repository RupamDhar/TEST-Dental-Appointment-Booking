import { useEffect, useState } from 'react';
import { bookSlot } from '../api';
import { formatDayTitle, formatTime } from '../utils';

export default function BookingModal({ dateKey, time, onClose, onBooked }) {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    reason: '',
  });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !submitting && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, submitting]);

  const { h, m, meridiem } = formatTime(time);
  const prettyTime = `${h}:${m} ${meridiem}`;

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await bookSlot({ date: dateKey, time, ...form });
      setConfirmed(true);
      onBooked?.();
    } 
    catch (err) {
      setError(err.message);
    } 
    finally {
      setSubmitting(false);
    }
  };

  const update = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div
      className="overlay"
      onClick={(e) => e.target === e.currentTarget && !submitting && onClose()}
    >
      <div className="modal" role="dialog" aria-modal="true">
        {confirmed ? (
          <div className="confirm">
            <div className="eyebrow">You're on the book</div>
            <h3>See you {prettyTime}</h3>
            <p>{formatDayTitle(dateKey)}</p>
            <p style={{ marginTop: 14 }}>
              We'll send a reminder the day before.
            </p>
            <button type="button" className="close" onClick={onClose}>
              Close
            </button>
          </div>
        ) : (
          <>
            <div className="eyebrow">Reserve a time</div>
            <h3 className="modal-title">{prettyTime}</h3>
            <div className="modal-sub">{formatDayTitle(dateKey)}</div>

            <form className="form" onSubmit={submit}>
              <div className="field">
                <label htmlFor="name">Your name</label>
                <input
                  id="name"
                  autoFocus
                  value={form.name}
                  onChange={update('name')}
                  placeholder="First and last"
                />
              </div>
              <div className="field">
                <label htmlFor="phone">Phone</label>
                <input
                  id="phone"
                  value={form.phone}
                  onChange={update('phone')}
                  placeholder="(555) 000 0000"
                  inputMode="tel"
                />
              </div>
              <div className="field">
                <label htmlFor="email">Email — optional</label>
                <input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={update('email')}
                  placeholder="you@example.com"
                />
              </div>
              <div className="field">
                <label htmlFor="reason">What brings you in? — optional</label>
                <textarea
                  id="reason"
                  value={form.reason}
                  onChange={update('reason')}
                  placeholder="A cleaning, a chipped tooth, a general checkup…"
                  rows={2}
                />
              </div>

              {error && <div className="error">{error}</div>}

              <div className="actions">
                <button
                  type="button"
                  className="btn-link"
                  onClick={onClose}
                  disabled={submitting}
                >
                  Never mind
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Reserving…' : 'Reserve this time'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
