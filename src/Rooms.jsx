import { Save } from "./Itinerary";
import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Action,
  Photo,
  Viewer,
  Modal,
  Controls,
  num,
} from "./ui";
import { rooms, euro } from "./data";
import { today, plus, stay } from "./stay";

export function Rooms() {
  const [filter, set] = useState("All");
  const visible = rooms.filter(
    (r) =>
      filter === "All" ||
      filter === r.type ||
      (filter === "For four" && r.max === 4),
  );
  const [hovered, setHovered] = useState(rooms[0].slug);
  const preview = visible.find((r) => r.slug === hovered) || visible[0];

  return (
    <div className="ed-page">
      <div className="ed-dir">
        <aside className="ed-dir-rail">
          <div>
            <div className="ed-folio">HAMMER</div>
            <div className="ed-folio">Suites & Rooms</div>
          </div>
          <div className="ed-dir-filters" role="group" aria-label="Filter rooms">
            {["All", "Rooms", "Suites", "For four"].map((f) => (
              <button key={f} aria-pressed={filter === f} onClick={() => set(f)}>
                {f}
              </button>
            ))}
          </div>
          <div className="ed-copy">
            <p>
              Eight brass keys hang inside the hall. Pick a walled orchard room,
              a balcony facing the bay or a generous suite for four. Every stay
              includes pergola breakfast and sea deck access.
            </p>
          </div>
          {preview && (
            <Link to={preview.url} className="ed-dir-preview">
              <Photo
                key={preview.slug}
                id={preview.photos[0]}
                alt={preview.captions[0]}
                eager
              />
              <figcaption>
                {num(preview.i + 1)} · {preview.name} — {preview.view}
              </figcaption>
            </Link>
          )}
        </aside>

        <section className="ed-dir-list" aria-label="Rooms directory">
          {visible.map((r) => (
            <Link
              key={r.slug}
              to={r.url}
              className="ed-dir-row"
              onMouseEnter={() => setHovered(r.slug)}
              onFocus={() => setHovered(r.slug)}
            >
              <div>
                <span className="ed-dir-name">{r.name}</span>
                <span className="ed-dir-sub">
                  {r.size} m² · Up to {r.max} · {r.view} · From {euro(r.rate)} a
                  night
                </span>
              </div>
              <span className="ed-dir-index">{num(r.i + 1)}</span>
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}

function Plan({ r }) {
  const suite = r.i >= 4,
    flip = r.i % 2 === 1,
    court = r.i !== 1 && r.i !== 6;
  const x = flip ? 310 : 120,
    b = flip ? 120 : 310;
  return (
    <svg
      viewBox="0 0 430 320"
      className="plan"
      role="img"
      aria-label={r.name + " layout drawing"}
    >
      <g stroke="currentColor" fill="none">
        {r.i === 7 && (
          <rect x="39" y="256" width="95" height="35" rx="5" fill="#d0e3e2" />
        )}
        {[0, 3, 4, 5].includes(r.i) &&
          [65, 365].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="273" r="14" />
              <circle cx={cx + 20} cy="283" r="6" />
              <circle cx={cx - 20} cy="264" r="6" />
            </g>
          ))}
        <g strokeWidth="4">
          <path d="M180 23H22V244H408V23H225M215 23V112M215 141V165" />
          <path d={"M" + (flip ? 22 : 215) + " 141h71m35 0h85"} />
          {suite && <path d="M215 199v45" />}
        </g>
        <path d="M180 23v45q45 0 45-45" />
        <rect x={x - 56} y="46" width="112" height="93" />
        <path d={"M" + (x - 56) + " 72h112"} />
        {[-47, 5].map((m) => (
          <rect key={m} x={x + m} y="50" width="42" height="17" rx="4" />
        ))}
        <rect
          x={b - 68}
          y="34"
          width="135"
          height="40"
          rx={r.i % 3 === 0 ? 0 : 19}
        />
        <circle cx={b + 50} cy="53" r="4" />
        {r.i === 6 ? (
          [-68, 25].map((m) => (
            <rect key={m} x={b + m} y="152" width="43" height="55" />
          ))
        ) : (
          <>
            <rect x={b - 67} y="152" width="65" height="29" rx="4" />
            <circle cx={b + 38} cy="183" r="22" />
          </>
        )}
        <path d={"M" + (x - 50) + " 220h100v15h-100z"} />
        {court && (
          <path
            strokeDasharray="4 3"
            d={
              "M" +
              (r.i === 2 ? 121 : 22) +
              " 244v56H" +
              (r.i === 2 ? 309 : 408) +
              "V244"
            }
          />
        )}
      </g>
      <g fontSize="14" fill="currentColor" textAnchor="middle">
        <text x={x} y="181">
          Sleeping
        </text>
        <text x={b} y="112">
          Bathing
        </text>
        <text x={b} y="229">
          {r.i === 6
            ? "Second bed"
            : suite
              ? "Parlour"
              : r.i === 3
                ? "Daybed"
                : "Sitting nook"}
        </text>
        {court && (
          <text x="215" y="278">
            {r.feature}
          </text>
        )}
      </g>
    </svg>
  );
}

export function Room({ r }) {
  const [i, set] = useState(0),
    [view, show] = useState(""),
    [arrival, a] = useState(""),
    [end, b] = useState("");
  const q = new URLSearchParams({
    room: r.slug,
    in: arrival,
    out: end,
    adults: 2,
  });
  const s = stay(q);
  const related = [1, 2, 3].map((n) => rooms[(r.i + n) % 8]);

  return (
    <div className="ed-page">
      {/* Spread 2: Numbered Reference Feature */}
      <section className="ed-band ed-room-stage">
        <div className="ed-s2-head">
          <div className="ed-folio-sm">
            <Link to="/rooms">Suites & Rooms</Link>
            <br />
            {r.type}
          </div>
          <div className="ed-s2-title">
            <h1 className="ed-display">
              {r.name}
            </h1>
          </div>
          <div className="ed-num">{num(r.i + 1)}</div>
        </div>

        <div className="ed-meta">
          <span>
            Floor area<strong>{r.size} m²</strong>
          </span>
          <span>
            Occupancy<strong>Up to {r.max} guests</strong>
          </span>
          <span>
            Orientation<strong>{r.view}</strong>
          </span>
          <span>
            Nightly rate<strong>From {euro(r.rate)}</strong>
          </span>
        </div>

        <div className="ed-s2-stage">
          <div className="ed-s2-inset">
            <button
              aria-label={"View " + r.captions[1]}
              onClick={() => {
                set(1);
                show("photos");
              }}
            >
              <Photo id={r.photos[1]} alt={r.captions[1]} />
            </button>
          </div>

          <div className="ed-s2-copy ed-copy">
            <p>{r.line}</p>
            <p>{r.copy}</p>
            <p>
              {r.beds} · {r.feature}
            </p>
            <div className="ed-actions">
              <Action to="#availability">Check dates</Action>
              <Action onClick={() => show("plan")}>See room layout</Action>
              <Save id={r.slug} />
            </div>
          </div>

          <div className="ed-s2-hero">
            <section className="roomshow">
              <button
                className="openpic"
                aria-label="Open full-screen photographs"
                onClick={() => show("photos")}
              >
                <Photo key={i} id={r.photos[i]} alt={r.captions[i]} eager />
              </button>
              <div className="row">
                <button onClick={() => show("photos")} className="label">
                  ＋ Open gallery
                </button>
                <Controls i={i} count={3} change={set} />
              </div>
            </section>
          </div>
        </div>
      </section>

      {/* Spread 3: Two-Tier Alternating Details */}
      <section className="ed-band">
        <div className="ed-s3-head">
          <div className="ed-folio-sm">Inside {r.name}</div>
          <h2 className="ed-h2">Architecture & Appointments</h2>
          <div className="ed-folio-sm">{r.level}</div>
        </div>

        <div className="ed-s3-top">
          <div className="ed-s3-wide">
            <button
              style={{ width: "100%", display: "block" }}
              onClick={() => {
                set(2);
                show("photos");
              }}
            >
              <Photo id={r.photos[2]} alt={r.captions[2]} />
            </button>
          </div>

          <div className="ed-s3-col1">
            <ul className="ed-room-list">
              {[
                r.feature,
                r.captions[1],
                r.beds,
                "Washed linen robes & olive-leaf soap",
              ].map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>

          <div className="ed-s3-col2">
            <ul className="ed-room-list">
              {[
                "Quiet climate control & Wi-Fi",
                "Stovetop espresso, orchard fruit & pantry bar",
                "Morning service & evening turndown",
                "Pergola breakfast & sea deck included",
              ].map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Availability Band */}
      <section id="availability" className="ed-band">
        <div className="ed-avail">
          <div>
            <span className="ed-avail-rate">From {euro(r.rate)} a night</span>
            <h2 className="ed-h2">Sleep in {r.name}</h2>
            <p role="status" style={{ marginTop: 18 }}>
              {s.ready
                ? s.room.available
                  ? "Open · " +
                    euro(s.total) +
                    " for " +
                    s.length +
                    (s.length === 1 ? " night" : " nights")
                  : "Booked on these dates. Try another window."
                : "Pick dates to preview an estimate for two guests."}
            </p>
          </div>
          <div className="ed-avail-controls">
            <div>
              <label>
                Arriving
                <input
                  type="date"
                  min={today()}
                  max={plus(today(), 729)}
                  value={arrival}
                  onChange={(e) => {
                    a(e.target.value);
                    b("");
                  }}
                />
              </label>
              <label>
                Departing
                <input
                  type="date"
                  disabled={!s.start}
                  min={s.start ? plus(s.start, 1) : today()}
                  max={
                    s.start
                      ? [plus(s.start, 30), plus(today(), 730)].sort()[0]
                      : undefined
                  }
                  value={end}
                  onChange={(e) => b(e.target.value)}
                />
              </label>
            </div>
            <div className="ed-actions">
              <Action
                solid
                to={"/reservations?" + q + (s.ready ? "&step=1" : "")}
              >
                {s.ready
                  ? s.room.available
                    ? "Continue reservation"
                    : "Browse other rooms"
                  : "Go to reservations"}
              </Action>
            </div>
          </div>
        </div>
      </section>

      {/* Spread 4 Mini Directory: More Rooms */}
      <section className="ed-band">
        <div className="ed-dir">
          <div className="ed-dir-rail" style={{ position: "static" }}>
            <div className="ed-folio">More rooms</div>
            <div className="ed-actions">
              <Action to="/rooms">All eight rooms</Action>
            </div>
          </div>
          <div className="ed-dir-list">
            {related.map((other) => (
              <Link key={other.slug} to={other.url} className="ed-dir-row">
                <div>
                  <span className="ed-dir-name">{other.name}</span>
                  <span className="ed-dir-sub">
                    {other.size} m² · Up to {other.max} · {other.view} · From{" "}
                    {euro(other.rate)} a night
                  </span>
                </div>
                <span className="ed-dir-index">{num(other.i + 1)}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {view === "photos" && (
        <Viewer
          photos={r.photos}
          captions={r.captions}
          index={i}
          close={() => show("")}
        />
      )}
      {view === "plan" && (
        <Modal label="Room layout" close={() => show("")} className="floor">
          <h3>{r.name}</h3>
          <ExplorePlan r={r} />
          <small>
            {r.size} m² · {r.level} · Sketch plan, not to scale
          </small>
        </Modal>
      )}
    </div>
  );
}

function ExplorePlan({ r }) {
  const [area, select] = useState(0);
  const flip = r.i % 2 === 1;
  const points = [
    [flip ? 72 : 28, 28],
    [flip ? 28 : 72, 20],
    ...([1, 6].includes(r.i) ? [[flip ? 28 : 72, 54]] : [[50, 85]]),
  ];
  return (
    <div className="planTour">
      <div className="planDrawing">
        <Plan r={r} />
        {r.captions.map((caption, n) => (
          <button
            key={caption}
            aria-label={caption}
            aria-pressed={area === n}
            onClick={() => select(n)}
            style={{ left: points[n][0] + "%", top: points[n][1] + "%" }}
          >
            {n + 1}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <Photo key={area} id={r.photos[area]} eager />
        <em>{r.captions[area]}</em>
      </div>
    </div>
  );
}
