import { useCallback, useEffect, useState } from 'react';
import Sidebar from './Sidebar';
import DayStrip from './DayStrip';
import DayBook from './DayBook';
import BookingModal from './BookingModal';
import { fetchSlots } from '../api';
import { toDateKey } from '../utils';

function initialDateKey() {
  const today = new Date();
  if (today.getDay() === 0) today.setDate(today.getDate() + 1);
  today.setHours(0, 0, 0, 0);
  return toDateKey(today);
}

export default function PatientPage() {
  const [dateKey, setDateKey] = useState(initialDateKey);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [modalTime, setModalTime] = useState(null);

  const load = useCallback(async (key) => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetchSlots(key);
      setData(res);
    } catch (err) {
      setLoadError(err.message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(dateKey);
  }, [dateKey, load]);

  return (
    <div className="page">
      <Sidebar />

      <main className="booking">
        <div className="eyebrow" style={{ marginBottom: 16 }}>
          Reserve a time · 30 minutes
        </div>
        <h2
          style={{
            fontSize: 'clamp(30px, 3.4vw, 44px)',
            letterSpacing: '-0.015em',
            marginBottom: 28,
            fontVariationSettings: "'opsz' 96, 'wght' 400",
          }}
        >
          Choose a day.
        </h2>

        <DayStrip selected={dateKey} onSelect={setDateKey} />

        {loadError && (
          <div className="error" style={{ marginTop: 24 }}>
            {loadError}
          </div>
        )}

        <DayBook
          dateKey={dateKey}
          data={data}
          loading={loading}
          onPick={setModalTime}
        />

        <p className="footnote">
          Times shown are for Dr. Alcott. If you're a returning patient and
          would like Dr. Alcott specifically, just mention it when we call
          to confirm.
        </p>
      </main>

      {modalTime && (
        <BookingModal
          dateKey={dateKey}
          time={modalTime}
          onClose={() => setModalTime(null)}
          onBooked={() => load(dateKey)}
        />
      )}
    </div>
  );
}
