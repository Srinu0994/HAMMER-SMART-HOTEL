import React, { useEffect, useState, useRef } from "react";
import { getStage, scrollElementIntoStage } from "./scroll";
const chapters = [
  ["morning", "07:00", "Daybreak"],
  ["breakfast", "09:00", "La Pergola"],
  ["grove", "11:30", "The terraces"],
  ["noon", "14:00", "The cove"],
  ["rest", "16:30", "The baths"],
  ["evening", "18:30", "Aperitivo"],
  ["supper", "20:30", "Supper"],
  ["closing", "23:00", "Starlight"],
];
const quiet = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export function useDay() {
  const [hour, set] = useState(0),
    [active, open] = useState(false);
  useEffect(() => {
    const stage = getStage();
    if (!stage) return;
    const moments = chapters.map(([name]) =>
      document.querySelector(".home ." + name),
    );
    const start = document.getElementById("day");
    if (!start || moments.some((m) => !m)) return;
    let frame;
    function track() {
      frame = null;
      const coords = moments.map((el) => el.getBoundingClientRect());
      const w = innerWidth;
      open(
        start.getBoundingClientRect().left < w * 0.42 &&
          coords.at(-1).right > w * 0.22,
      );
      let idx = coords.findLastIndex((r) => r.left <= w * 0.52);
      if (coords[6].right < w * 0.38 && idx === 6) idx = 7;
      set(Math.max(0, idx));
      if (!quiet()) {
        for (let i = 0; i < coords.length; i++) {
          const r = coords[i],
            p = Math.min(1, Math.max(0, (w - r.left) / (w * 0.72)));
          moments[i].style.setProperty("--reveal", p);
        }
      }
    }
    const tick = () => {
      if (!frame) frame = requestAnimationFrame(track);
    };
    track();
    stage.addEventListener("scroll", tick, { passive: true });
    window.addEventListener("resize", tick);
    return () => {
      stage.removeEventListener("scroll", tick);
      window.removeEventListener("resize", tick);
      cancelAnimationFrame(frame);
    };
  }, []);
  return { hour, active };
}
export function Dial({ day }) {
  const [choice, preview] = useState(null);
  const [dragging, drag] = useState(false);
  const i = choice ?? day.hour;
  const rail = useRef();
  const toHour = (e) => {
    const rect = rail.current.getBoundingClientRect();
    return Math.min(
      7,
      Math.max(0, Math.round(((e.clientX - rect.left) * 7) / rect.width)),
    );
  };
  function go(index) {
    const target = document.querySelector(".home ." + chapters[index][0]);
    if (target) scrollElementIntoStage(target, 0);
    preview(null);
  }
  return (
    <nav
      aria-label="Hours at HAMMER"
      className={"dial " + (i >= 6 ? "late" : "")}
      hidden={!day.active}
    >
      <div className="currentMoment">
        <span className="label">{chapters[i][1]}</span>
        <em>{chapters[i][2]}</em>
      </div>
      <div
        className="arc"
        ref={rail}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          preview(toHour(e));
          drag(true);
        }}
        onPointerMove={(e) => {
          if (dragging) preview(toHour(e));
        }}
        onPointerCancel={() => {
          drag(false);
          preview(null);
        }}
        onPointerUp={(e) => {
          if (dragging) {
            go(toHour(e));
            drag(false);
          }
        }}
      >
        <svg
          className="orbit"
          viewBox="0 0 700 30"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 21 Q350 -3 700 21" fill="none" stroke="currentColor" />
        </svg>
        {chapters.map(([k, t, name], n) => (
          <button
            type="button"
            key={k}
            aria-label={t + " " + name}
            aria-current={i === n ? "time" : undefined}
            style={{
              left: (n / 7) * 100 + "%",
              top: 21 - ((48 * n) / 7) * (1 - n / 7),
            }}
            onClick={(e) => {
              if (!e.detail) go(n);
            }}
          >
            <i />
            <small>{t}</small>
          </button>
        ))}
      </div>
      <span aria-hidden="true" />
    </nav>
  );
}
