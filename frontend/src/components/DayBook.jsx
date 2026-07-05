import { formatTime, formatDayTitle } from '../utils';

export default function DayBook({ dateKey, data, loading, onPick }) {
  const dayTitle = formatDayTitle(dateKey);

  return (
    <section className="book" aria-live="polite">
      <div className="book-head">
        <div className="day-title">{dayTitle}</div>
        <div className="caption">Day Book · No. {dayNumber(dateKey)}</div>
      </div>

      <div className="book-body">
        {loading && <div className="loading">Turning the page…</div>}

        {!loading && data?.closed && (
          <div className="book-closed">
            The clinic is closed today. See you tomorrow.
          </div>
        )}

        {!loading && !data?.closed && data?.slots?.length === 0 && (
          <div className="loading">No times to show.</div>
        )}

        {!loading &&
          !data?.closed &&
          data?.slots?.map((slot) => (
            <SlotRow key={slot.time} slot={slot} onPick={onPick} />
          ))}
      </div>
    </section>
  );
}

function SlotRow({ slot, onPick }) {
  const { h, m, meridiem } = formatTime(slot.time);
  const isOpen = slot.status === 'open';

  return (
    <div
      className={`slot slot--${slot.status}`}
      onClick={isOpen ? () => onPick(slot.time) : undefined}
      role={isOpen ? 'button' : undefined}
      tabIndex={isOpen ? 0 : -1}
      onKeyDown={(e) => {
        if (isOpen && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onPick(slot.time);
        }
      }}
    >
      <div className="slot-time">
        {h}:{m}
        <span className="meridiem">{meridiem}</span>
      </div>

      <div className="slot-line" aria-hidden />

      <div className="slot-state">
        {slot.status === 'open' && (
          <>
            <span className="bullet open" aria-hidden />
            <span className="slot-reserve">
              Reserve this time <span className="arrow">→</span>
            </span>
          </>
        )}
        {slot.status === 'reserved' && (
          <div className="reserved-mark">
            <span className="reserved-initial">{slot.bookedInitial}</span>
            <span className="slot-status">Reserved</span>
          </div>
        )}
        {slot.status === 'past' && (
          <>
            <span className="bullet past" aria-hidden />
            <span className="slot-status">Passed</span>
          </>
        )}
      </div>
    </div>
  );
}

function dayNumber(dateKey) {
  const d = new Date(dateKey + 'T00:00:00');
  const start = new Date(d.getFullYear(), 0, 0);
  const diff = d - start;
  return String(Math.floor(diff / 86400000)).padStart(3, '0');
}
