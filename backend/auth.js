import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const anonKey = process.env.SUPABASE_ANON_KEY;

let supabase = null;
if (url && anonKey) {
  supabase = createClient(url, anonKey);
} else {
  console.warn(
    '[auth] SUPABASE_URL or SUPABASE_ANON_KEY missing in backend/.env. Protected routes will reject every request.'
  );
}

/**
 * Express middleware. Reads the `Authorization: Bearer <jwt>` header,
 * asks Supabase to validate it, attaches `req.user` on success.
 * Responds 401 otherwise.
 */
export async function requireAuth(req, res, next) {
  if (!supabase) {
    return res.status(503).json({
      error: 'Server auth is not configured. Add SUPABASE_URL and SUPABASE_ANON_KEY to backend/.env.',
    });
  }

  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Please sign in.' });
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    }
    req.user = data.user;
    next();
  } 
  catch (err) {
    console.error('[auth] verify failed:', err);
    res.status(401).json({ error: 'Could not verify your session.' });
  }
}
