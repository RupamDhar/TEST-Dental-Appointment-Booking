import pg from 'pg';

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    'DATABASE_URL is not set. Create backend/.env with your Supabase connection string.'
  );
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

// Create the table once on boot. Safe to run every time.
await pool.query(`
  CREATE TABLE IF NOT EXISTS bookings (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (date, time)
  );
`);

export async function getBookingsForDate(date) {
  const { rows } = await pool.query(
    'SELECT id, date, time, name FROM bookings WHERE date = $1 ORDER BY time',
    [date]
  );
  return rows;
}

export async function getAllBookings() {
  const { rows } = await pool.query(
    'SELECT * FROM bookings ORDER BY date, time'
  );
  return rows;
}

export async function createBooking({ date, time, name, phone, email, reason }) {
  const { rows } = await pool.query(
    `INSERT INTO bookings (date, time, name, phone, email, reason)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, date, time, name`,
    [date, time, name, phone, email ?? null, reason ?? null]
  );
  return rows[0];
}

export default pool;
