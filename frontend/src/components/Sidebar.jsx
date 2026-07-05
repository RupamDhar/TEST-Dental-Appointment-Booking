export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="mark">
        <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M6 26 C 10 18, 14 12, 22 6"
            stroke="#7A8F6C"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <path
            d="M12 22 C 14 20, 17 17, 20 15 C 18 19, 15 22, 12 22 Z"
            fill="#7A8F6C"
            fillOpacity="0.9"
          />
          <path
            d="M17 15 C 19 13, 22 11, 25 10 C 24 13, 21 15, 17 15 Z"
            fill="#7A8F6C"
            fillOpacity="0.7"
          />
          <circle cx="24" cy="7" r="1.4" fill="#C87850" />
        </svg>
        <span className="mark-word">Willow Lane Dental</span>
      </div>

      <div>
        <div className="eyebrow" style={{ marginBottom: 20 }}>
          A quiet family practice · est. 2007
        </div>
        <h1 className="headline">
          A calmer<br />
          way to visit<br />
          the <em>dentist</em>.
        </h1>
      </div>

      <p className="lede">
        Reserve a time below. We keep the day unhurried — thirty minutes
        for every visit, tea in the waiting room, and no small talk unless
        you want it.
      </p>

      <hr className="rule" />

      <div className="dentist">
        <div className="dentist-portrait">MA</div>
        <div>
          <div className="dentist-name">Dr. Mara Alcott, DDS</div>
          <div className="dentist-title">
            Practicing since 2004 · Restorative &amp; preventive care
          </div>
        </div>
      </div>

      <hr className="rule" />

      <div className="meta-grid">
        <div>
          <div className="meta-label">Hours</div>
          <div className="meta-value">
            Mon – Sat<br />
            9:00 – 5:00
          </div>
        </div>
        <div>
          <div className="meta-label">Find us</div>
          <div className="meta-value">
            14 Willow Lane<br />
            Second floor
          </div>
        </div>
        <div>
          <div className="meta-label">Call</div>
          <div className="meta-value">(555) 218 · 0490</div>
        </div>
        <div>
          <div className="meta-label">In pain?</div>
          <div className="meta-value" style={{ fontStyle: 'italic' }}>
            Call and we'll fit you in today.
          </div>
        </div>
      </div>
    </aside>
  );
}
