// Locally: leave VITE_API_URL empty. Vite proxies /api to :4000.
// In production: set VITE_API_URL to the deployed backend, e.g.
//   https://willow-lane-backend.vercel.app
const API = import.meta.env.VITE_API_URL || '';

export async function fetchSlots(date) {
  const r = await fetch(`${API}/api/slots?date=${date}`);
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || 'Could not load times.');
  return data;
}

export async function fetchAllBookings(token) {
  const r = await fetch(`${API}/api/bookings`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || 'Could not load bookings.');
  return data;
}

export async function bookSlot(payload) {
  const r = await fetch(`${API}/api/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  console.log(r);
  const data = await r.json();
  console.log(data);
  if (!r.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}
