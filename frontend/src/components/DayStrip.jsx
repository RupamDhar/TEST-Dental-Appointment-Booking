import { nextDays, toDateKey } from '../utils';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function DayStrip({ selected, onSelect }) {
  const days = nextDays(10);

  return (
    <div className="day-strip" role="tablist" aria-label="Choose a day">
      {days.map((d) => {
        const key = toDateKey(d);
        const isSunday = d.getDay() === 0;
        const isActive = key === selected;
        return (
          <button
            key={key}
            role="tab"
            aria-selected={isActive}
            className={`day-pill${isActive ? ' is-active' : ''}`}
            onClick={() => onSelect(key)}
            disabled={isSunday}
            title={isSunday ? 'The clinic is closed on Sundays.' : ''}
          >
            <div className="dow">{DOW[d.getDay()]}</div>
            <div className="num">{d.getDate()}</div>
          </button>
        );
      })}
    </div>
  );
}
