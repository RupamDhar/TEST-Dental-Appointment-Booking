// Clinic hours: 9:00–17:00, 30-min slots. Lunch 12:30 & 13:00 blocked.
// Closed Sundays.

const OPEN_HOUR = 9;
const CLOSE_HOUR = 17;
const LUNCH_TIMES = new Set(['12:30', '13:00']);

export function generateSlotsForDate(dateStr) {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  if (d.getDay() === 0) return []; // Sunday closed

  const slots = [];
  for (let h = OPEN_HOUR; h < CLOSE_HOUR; h++) {
    for (const m of [0, 30]) {
      const time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      if (LUNCH_TIMES.has(time)) continue;
      slots.push(time);
    }
  }
  return slots;
}

export function isValidTime(dateStr, time) {
  const valid = generateSlotsForDate(dateStr);
  return valid && valid.includes(time);
}

export function isPast(dateStr, time) {
  const slot = new Date(`${dateStr}T${time}:00`);
  return slot.getTime() <= Date.now();
}
