import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { getBookingsForDate, getAllBookings, createBooking } from './db.js';
import { generateSlotsForDate, isValidTime, isPast } from './slots.js';
import { requireAuth } from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// --- API ---

app.get(['/', '/api', '/api/'], (_req, res) => {
  res.json({ ok: true, service: 'willow-lane-backend' });
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/bookings', requireAuth, async (_req, res) => {
  try {
    res.json(await getAllBookings());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load bookings.' });
  }
});

app.get('/api/slots', async (req, res) => {
  const date = String(req.query.date || '');

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'Please pass a date as YYYY-MM-DD.' });
  }

  const all = generateSlotsForDate(date);
  if (all === null) {
    return res.status(400).json({ error: 'That date is not valid.' });
  }
  if (all.length === 0) {
    return res.json({ date, closed: true, slots: [] });
  }

  let bookings;
  try {
    bookings = await getBookingsForDate(date);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Could not load times.' });
  }
  const bookedMap = new Map(bookings.map((b) => [b.time, b.name]));

  const slots = all.map((time) => {
    const bookedBy = bookedMap.get(time);
    return {
      time,
      status: bookedBy ? 'reserved' : isPast(date, time) ? 'past' : 'open',
      bookedInitial: bookedBy ? initial(bookedBy) : null,
    };
  });

  res.json({ date, closed: false, slots });
});

app.post('/api/bookings', async (req, res) => {
  const { date, time, name, phone, email, reason } = req.body ?? {};

  if (!date || !time || !name || !phone) {
    return res.status(400).json({
      error: 'Please fill in the date, time, name, and a phone number.',
    });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'That date does not look right.' });
  }
  if (!isValidTime(date, time)) {
    return res.status(400).json({ error: 'That time is outside our clinic hours.' });
  }
  if (isPast(date, time)) {
    return res.status(400).json({ error: 'That time has already passed. Please pick a later slot.' });
  }
  if (String(name).trim().length < 2) {
    return res.status(400).json({ error: 'Please share your full name.' });
  }
  if (String(phone).replace(/\D/g, '').length < 7) {
    return res.status(400).json({ error: 'Please check the phone number.' });
  }

  try {
    const booking = await createBooking({
      date,
      time,
      name: String(name).trim(),
      phone: String(phone).trim(),
      email: email ? String(email).trim() : null,
      reason: reason ? String(reason).trim() : null,
    });
    res.status(201).json(booking);
  } 
  catch (err) {
    // Postgres unique-violation code is '23505'
    if (err?.code === '23505') {
      return res.status(409).json({ error: 'That slot was just taken. Please choose another.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
});

function initial(name) {
  const parts = String(name).trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

// --- Static frontend in production ---
const distDir = path.join(__dirname, '..', 'frontend', 'dist');
app.use(express.static(distDir));
app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'), (err) => {
    if (err) res.status(404).end();
  });
});

// Only bind a port in local dev. On Vercel serverless, the exported app
// is invoked per-request — no port to listen on.
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`[willow-lane] API listening on http://localhost:${PORT}`);
  });
}

export default app;
