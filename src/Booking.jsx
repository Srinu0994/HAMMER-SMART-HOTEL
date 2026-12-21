import { VisitSummary } from "./Itinerary";
import React, { useEffect, useState } from "react";
import { useSearchParams, useLocation, Link } from "react-router-dom";
import { stay, plus, iso, today, date, nights } from "./stay";
import { euro, extras } from "./data";
import { Arrow, Action, Sun, Photo, src } from "./ui";

function Calendar({ s, update }) {
  const [month, show] = useState(
    () => (s.start || today()).slice(0, 7) + "-01",
  );
  const shift = (n) => {
    const d = new Date(month);
    d.setUTCMonth(d.getUTCMonth() + n);
    return iso(d);
  };
  const last = plus(today(), 730),
    first = today(),
    offset = (new Date(month).getUTCDay() + 6) % 7;
  const { start, end } = s;
  const choose = (d) =>
    !start || end || d <= start
      ? update({ in: d, out: "", step: "" })
      : update({ out: d, step: "" });
  return (
    <div className="calendar">
      <div className="row">
        <button
          disabled={month <= first}
          aria-label="Earlier month"
          onClick={() => show(shift(-1))}
        >
          <Arrow deg={180} />
        </button>
        <h3 aria-live="polite">
          {date(month, { month: "long", year: "numeric" })}
        </h3>
        <button
          disabled={shift(1) > last}
          aria-label="Following month"
          onClick={() => show(shift(1))}
        >
          <Arrow />
        </button>
      </div>
      <div className="days">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((v) => (
          <span key={v}>{v}</span>
        ))}
        {Array.from({ length: nights(month, shift(1)) }, (_, i) => {
          const d = plus(month, i);
          return (
            <button
              key={d}
              type="button"
              style={i === 0 ? { gridColumn: offset + 1 } : {}}
              disabled={
                d < first || d > last || (d === last && (!start || !!end))
              }
              aria-label={date(d)}
              aria-pressed={d === start || d === end}
              className={d > start && d < end ? "between" : ""}
              onClick={() => choose(d)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <div className="row">
        <small aria-live="polite">
          {!start
            ? "Pick arrival date"
            : !end
              ? "Pick departure date"
              : s.length + " night" + (s.length === 1 ? "" : "s")}
        </small>
        <button className="text" onClick={() => update({ in: "", out: "" })}>
          Reset dates
        </button>
      </div>
    </div>
  );
}
function Counter({ label, value, min, limit, set }) {
  return (
    <div className="row counter">
      <span>{label}</span>
      <button
        aria-label={"Decrease " + label}
        onClick={() => set(value - 1)}
        disabled={value <= min}
      >
        −
      </button>
      {value}
      <button
        aria-label={"Increase " + label}
        disabled={value >= limit}
        onClick={() => set(value + 1)}
      >
        +
      </button>
    </div>
  );
}
export function Booking() {
  const [q, change] = useSearchParams(),
    s = stay(q);
  const {
    start,
    end,
    length,
    offer,
    guests,
    room,
    selected,
    total,
    options,
    adults,
    kids,
  } = s;
  const [details, setDetails] = useState({ name: "", email: "" });
  const receipt = useLocation().state?.receipt;
  const requested = Number(q.get("step"));
  const maxStage = !s.ready ? 0 : !room?.available ? 1 : receipt ? 4 : 3;
  const stage =
    Number.isInteger(requested) && requested > 0
      ? Math.min(maxStage, requested)
      : 0;
  const update = (values, replace = true) => {
    const p = new URLSearchParams(q);
    for (const [k, v] of Object.entries(values)) {
      p.delete(k);
      if (Array.isArray(v)) v.forEach((id) => p.append(k, id));
      else if (v) p.set(k, v);
    }
    change(p, { replace });
  };
  function go(n, values = {}) {
    update({ ...values, step: n }, false);
  }
  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector(".booking h1")?.focus({ preventScroll: true });
  }, [stage]);
  function toggle(id) {
    update({
      add: selected.some((x) => x.id === id)
        ? q.getAll("add").filter((x) => x !== id)
        : [...q.getAll("add"), id],
    });
  }
  async function confirm(e) {
    e.preventDefault();
    if (!details.name.trim() || !s.ready || !room.available || receipt) return;
    let code = "HM–" + crypto.randomUUID().slice(0, 8).toUpperCase();
    try {
      const res = await fetch("/api/rooms/reserve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomSlug: room.slug,
          checkIn: start,
          checkOut: end,
          name: details.name.trim(),
          email: details.email.trim(),
          guestsCount: guests,
          totalAmount: total,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        code = `${json.reservationId} · Gate ${json.approvalId}`;
      }
    } catch {
      // Keep local confirmation code if offline
    }
    const complete = new URLSearchParams(q);
    complete.set("step", "4");
    change(complete, {
      replace: true,
      state: { receipt: code },
    });
  }
  const order = room ? [room, ...options.filter((r) => r !== room)] : options;
  const party =
    adults +
    " adult" +
    (adults > 1 ? "s" : "") +
    (kids ? " · " + kids + (kids === 1 ? " child" : " children") : "");
  return (
    <section className="booking" data-stage={stage}>
      <div className="ed-s2-head">
        <div className="ed-folio-sm">
          Book a stay
          <br />
          Preview
        </div>
        <div className="ed-s2-title">
          <h1 className="ed-display" tabIndex={-1}>
            {
              [
                "Shape your stay",
                "Pick your room",
                "Add an outing",
                "Confirm your notes",
                details.name
                  ? "A presto, " + details.name.trim().split(" ")[0]
                  : "A presto",
              ][stage]
            }
          </h1>
        </div>
        <div className="ed-num">{String(stage + 1).padStart(2, "0")}</div>
      </div>
      <div className="ed-meta">
        <span>
          Step<strong>{stage + 1} of 5</strong>
        </span>
        <span>
          Guests<strong>{party}</strong>
        </span>
        <span>
          Dates<strong>{start && end ? date(start) + " – " + date(end) : "Select dates"}</strong>
        </span>
        <span>
          Estimate<strong>{total ? euro(total) : "Preview"}</strong>
        </span>
      </div>
      {stage < 4 && (
        <nav>
          {["Dates", "Rooms", "Outings", "Summary"].map((title, i) => (
            <button
              className="label"
              key={title}
              aria-current={stage === i ? "step" : undefined}
              disabled={i >= stage}
              onClick={() => go(i)}
            >
              {i + 1}. {title}
            </button>
          ))}
        </nav>
      )}
      <div className="bookgrid">
        <div>
          {stage === 0 && (
            <>
              {offer && (
                <div className="offer">
                  <div className="row">
                    <h3>{offer.name}</h3>
                    <button
                      className="text"
                      onClick={() => update({ offer: "" })}
                    >
                      Clear
                    </button>
                  </div>
                  <p>{offer.copy}</p>
                </div>
              )}
              <div className="datepair">
                {[start, end].map((d, i) => (
                  <div key={i}>
                    <span className="label">{i ? "Departing" : "Arriving"}</span>
                    {d ? date(d) : "Choose date"}
                  </div>
                ))}
              </div>
              <Calendar s={s} update={update} />
              {end && !s.ready && (
                <p role="alert">
                  {!s.party
                    ? "Update your guest count."
                    : length > 30
                      ? "Stays may run up to 30 nights."
                      : "This invitation requires at least " +
                        s.min +
                        " nights. Pick longer dates or clear the offer."}
                </p>
              )}
              <div className="mobileParty">
                <Party {...{ s, update }} />
              </div>
              <Action solid disabled={!s.ready} onClick={() => go(1)}>
                See open rooms
              </Action>
            </>
          )}
          {stage === 1 && (
            <>
              {room && !room.available && (
                <p role="status">
                  {room.name}{" "}
                  {guests > room.max
                    ? "sleeps up to " + room.max + " guests."
                    : "is booked across these dates."}{" "}
                  Pick another room or adjust your dates.
                </p>
              )}
              {!order.some((r) => r.available) ? (
                <>
                  <h3>No open rooms for this search</h3>
                  <p>
                    Our largest suites sleep up to four guests. For bigger
                    parties, arrange two bookings or drop the house a note.
                  </p>
                  <Action onClick={() => go(0)}>Adjust dates</Action>{" "}
                  <Action to="/contact">Enquiries</Action>
                </>
              ) : (
                order
                  .filter((r) => r.available)
                  .map((r) => (
                    <article className="result" key={r.slug}>
                      <Link to={r.url}>
                        <Photo id={r.photos[0]} alt={r.name} />
                      </Link>
                      <div>
                        <h3>
                          <Link to={r.url}>{r.name}</Link>
                        </h3>
                        <small>
                          {r.size} m² · Up to {r.max} · {r.view}
                        </small>
                        <p>
                          {euro(r.amount)} across {length}{" "}
                          {length === 1 ? "night" : "nights"}
                        </p>
                        <Action onClick={() => go(2, { room: r.slug })}>
                          Choose room
                        </Action>
                      </div>
                    </article>
                  ))
              )}
            </>
          )}
          {stage === 2 && (
            <>
              <div className="row">
                <p>Optional additions, billed once per stay.</p>
                <Action onClick={() => go(3)}>Continue</Action>
              </div>
              {extras.map((x) => (
                <article className="result" key={x.id}>
                  <Photo id={x.pic} />
                  <div>
                    <h3>{x.title}</h3>
                    <small>
                      {x.time} ·{" "}
                      {s.price(x) ? euro(x.price) : "Included with offer"}
                    </small>
                    <p className="ed-extra-copy">{x.copy}</p>
                    {s.price(x) > 0 && (
                      <button
                        className="text"
                        aria-pressed={selected.includes(x)}
                        onClick={() => toggle(x.id)}
                      >
                        {selected.includes(x) ? "Remove" : "Include"}
                      </button>
                    )}
                  </div>
                </article>
              ))}
              <Action solid onClick={() => go(3)}>
                Review summary
              </Action>
            </>
          )}
          {stage === 3 && (
            <form onSubmit={confirm}>
              <h3>Your details</h3>
              <p>
                Enter sample details below. This preview takes no payment, sends
                no mail and holds no room.
              </p>
              <label>
                Guest name
                <input
                  required
                  autoComplete="off"
                  maxLength="70"
                  pattern=".*\S.*"
                  value={details.name}
                  onChange={(e) =>
                    setDetails({ ...details, name: e.target.value })
                  }
                />
              </label>
              <label>
                Email
                <input
                  type="email"
                  required
                  autoComplete="off"
                  value={details.email}
                  onChange={(e) =>
                    setDetails({ ...details, email: e.target.value })
                  }
                />
              </label>
              <p>
                Check-in from 3 pm · Check-out by 11 am
                <br />
                Pergola breakfast, beach club access and taxes included. Free
                changes up to seven days before arrival.
              </p>
              <Action solid type="submit">
                Complete preview stay
              </Action>
            </form>
          )}
          {stage === 4 && (
            <div className="receipt" role="status">
              <img className="keepsake" crossOrigin="anonymous" src={src("ink-7")} alt="" />
              <h3>Reservation proposal recorded</h3>
              <p>{receipt}</p>
              <p>
                Your request has been routed to the HAMMER Reservation Agent and is
                waiting in the Operations Approval Gate for final confirmation.
              </p>
              <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginTop: 14 }}>
                <Action solid to="/operations">Open Operations</Action>
                <button className="text" onClick={() => window.print()}>
                  Print or save PDF
                </button>
                <Action to="/">Back to HAMMER</Action>
              </div>
            </div>
          )}
        </div>
        <aside key={stage}>
          <VisitSummary q={q} length={length} />
          {stage === 0 ? (
            <>
              <div className="desktopParty">
                <Party {...{ s, update }} />
              </div>
              <Photo id={room?.photos[0] || "salon"} />
              {room && (
                <>
                  <h3>{room.name}</h3>
                  <p>
                    {room.size} m² · Up to {room.max} guests
                    <br />
                    From {euro(room.rate)} a night
                  </p>
                </>
              )}
              <small>
                Covers pergola breakfast, sea deck access and all taxes. Stays
                run up to 30 nights.
              </small>
            </>
          ) : (
            <>
              <div className="row">
                <h3>Stay summary</h3>
                {stage < 4 && (
                  <button className="text" onClick={() => go(0)}>
                    Change dates
                  </button>
                )}
              </div>
              <p>
                {date(start)} – {date(end)}
                <br />
                {party} · {length} {length === 1 ? "night" : "nights"}
              </p>
              {offer && <p>{offer.name}</p>}
              {stage >= 2 && (
                <>
                  <Photo id={room.photos[0]} />
                  <div className="row">
                    <span>{room.name}</span>
                    <span>{euro(room.base)}</span>
                  </div>
                  <div className="ed-open-block ed-open-compact">
                    <div className="ed-open-title">Night-by-night</div>
                    {room.fees.map((n, i) => (
                      <div className="row" key={i}>
                        {date(plus(start, i))} <span>{euro(n)}</span>
                      </div>
                    ))}
                  </div>
                  {room.discount > 0 && (
                    <div className="row">
                      Offer reduction <span>−{euro(room.discount)}</span>
                    </div>
                  )}
                  {selected.map((x) => (
                    <div className="row" key={x.id}>
                      {x.title}
                      <span>
                        {s.price(x) ? euro(x.price) : "Complimentary"}
                      </span>
                    </div>
                  ))}
                  <h3 className="row total" aria-live="polite">
                    Estimate{" "}
                    <span key={total} className="figure-in">
                      {euro(total)}
                    </span>
                  </h3>
                  <small>Local taxes included</small>
                </>
              )}
              {stage === 1 &&
                selected.map((x) => (
                  <p key={x.id}>
                    {x.title} · {s.price(x) ? euro(x.price) : "Complimentary"}
                  </p>
                ))}
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
function Party({ s, update }) {
  return (
    <div className="party">
      <h3>Travellers</h3>
      <Counter
        label="Adults"
        min={1}
        limit={5 - s.kids}
        value={s.adults}
        set={(adults) => update({ adults })}
      />
      <Counter
        label="Children"
        min={0}
        limit={5 - s.adults}
        value={s.kids}
        set={(kids) => update({ kids })}
      />
    </div>
  );
}
