import { useState } from 'react';
import { supabase } from '../supabase';

export default function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);

    setSubmitting(true);
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setSubmitting(false);
    // console.log(data);

    if (authError) {
      setError(
        /invalid/i.test(authError.message)
          ? 'That email and password did not match. Please try again.'
          : authError.message,
      );
    }
    // On success, onAuthStateChange in AdminPage flips to the dashboard.
  };

  return (
    <div className="login-shell">
      <div className="login-card">
        <div className="mark" style={{ marginBottom: 24 }}>
          <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M6 26 C 10 18, 14 12, 22 6" stroke="#7A8F6C" strokeWidth="1.3" strokeLinecap="round" />
            <path d="M12 22 C 14 20, 17 17, 20 15 C 18 19, 15 22, 12 22 Z" fill="#7A8F6C" fillOpacity="0.9" />
            <path d="M17 15 C 19 13, 22 11, 25 10 C 24 13, 21 15, 17 15 Z" fill="#7A8F6C" fillOpacity="0.7" />
            <circle cx="24" cy="7" r="1.4" fill="#C87850" />
          </svg>
          <span className="mark-word">Willow Lane · Day Book</span>
        </div>

        <div className="eyebrow" style={{ marginBottom: 10 }}>
          Staff sign in
        </div>
        <h2 className="login-title">Open the day book.</h2>
        <p className="login-lede">
          For clinic staff only. If you can't sign in, ask the practice
          manager to add you.
        </p>

        <form className="form" onSubmit={submit} style={{ marginTop: 28 }}>
          <div className="field">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              type="email"
              autoFocus
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@willowlane.com"
            />
          </div>
          <div className="field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {error && <div className="error">{error}</div>}

          <div className="actions" style={{ marginTop: 20 }}>
            <a href="/" className="btn-link">Back to the clinic site</a>
            <button
              type="submit"
              className="btn-primary"
              disabled={submitting || !email || !password}
            >
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
