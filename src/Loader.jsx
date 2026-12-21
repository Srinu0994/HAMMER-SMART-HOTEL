import React, { useEffect, useRef, useState } from "react";
import { Logo, src } from "./ui";

const captions = [
  "Unlatching the shutters",
  "Syncing room inventory",
  "Preparing the terrace",
  "Welcome to HAMMER",
];

export function Loader() {
  const skipImmediately =
    typeof window !== "undefined" &&
    (new URLSearchParams(window.location.search).get("autostart") === "1" ||
      window.location.pathname.startsWith("/concierge") ||
      window.location.pathname.startsWith("/operations") ||
      window.location.pathname.startsWith("/login") ||
      window.location.pathname.startsWith("/admin"));
  const [pct, setPct] = useState(skipImmediately ? 100 : 0);
  const [phase, setPhase] = useState(skipImmediately ? "done" : "loading"); // "loading" | "opening" | "done"
  const [gust, setGust] = useState(0);
  const [puffs, setPuffs] = useState([]);
  const boostRef = useRef(0);
  const finishedRef = useRef(skipImmediately);
  const readyRef = useRef(skipImmediately);

  useEffect(() => {
    if (skipImmediately) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setPct(100);
      const t = setTimeout(() => setPhase("opening"), 180);
      const t2 = setTimeout(() => setPhase("done"), 480);
      return () => {
        clearTimeout(t);
        clearTimeout(t2);
      };
    }

    // Preload hero artwork and web fonts while running the playful Riviera sequence
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = src("cover");
    const imgDone = new Promise((res) => {
      if (img.complete) res();
      else {
        img.onload = res;
        img.onerror = res;
      }
    });
    const fontsDone = document.fonts ? document.fonts.ready : Promise.resolve();
    Promise.all([imgDone, fontsDone]).then(() => {
      readyRef.current = true;
    });

    // Safety fallback so readyRef never stalls
    const safety = setTimeout(() => {
      readyRef.current = true;
    }, 1400);

    const start = performance.now();
    const duration = 2450;
    let raf = 0;

    function tick(now) {
      if (finishedRef.current) return;
      const elapsed = now - start;
      const base = Math.min(1, elapsed / duration);
      // Smooth ease-in-out curve + interactive wind-gust boosts
      const eased =
        base < 0.5 ? 2 * base * base : 1 - Math.pow(-2 * base + 2, 2) / 2;
      let next = Math.min(100, Math.round(eased * 100 + boostRef.current));

      // Pause gently at 96 until fonts/hero image are ready
      if (next >= 96 && !readyRef.current) {
        next = 96;
      }

      setPct(next);

      if (next >= 100) {
        finishedRef.current = true;
        setTimeout(() => setPhase("opening"), 240);
        setTimeout(() => setPhase("done"), 1120);
        return;
      }
      raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(safety);
    };
  }, []);

  if (phase === "done") return null;

  const captionIndex =
    pct < 26 ? 0 : pct < 54 ? 1 : pct < 82 ? 2 : 3;

  // Sun rises along a gentle arc from left-low to zenith-right
  const t = pct / 100;
  const sunX = 48 + t * 264;
  const sunY = 92 - Math.sin(t * Math.PI) * 56;
  const boatX = 34 + t * 284;

  function triggerGust(e) {
    if (phase !== "loading" || finishedRef.current) return;
    if (e.target.closest("button")) return;
    boostRef.current += 18;
    setGust((g) => g + 1);
    const id = Date.now() + Math.random();
    const x = e.clientX || window.innerWidth / 2;
    const y = e.clientY || window.innerHeight / 2;
    setPuffs((prev) => [...prev.slice(-4), { id, x, y }]);
    setTimeout(() => {
      setPuffs((prev) => prev.filter((p) => p.id !== id));
    }, 700);
  }

  function skip(e) {
    e.stopPropagation();
    if (finishedRef.current) return;
    finishedRef.current = true;
    setPct(100);
    setPhase("opening");
    setTimeout(() => setPhase("done"), 900);
  }

  return (
    <div
      className={"mv-loader " + (phase === "opening" ? "mv-opening" : "")}
      role="status"
      aria-live="polite"
      aria-label="Loading HAMMER"
      onClick={triggerGust}
    >
      {/* Left & Right Ligurian louvered shutters that swing apart on reveal */}
      <div className="mv-shutter mv-shutter-left" aria-hidden="true" />
      <div className="mv-shutter mv-shutter-right" aria-hidden="true" />

      {/* Playful click-to-breeze wind puffs */}
      {puffs.map((p) => (
        <span
          key={p.id}
          className="mv-puff"
          style={{ left: p.x, top: p.y }}
          aria-hidden="true"
        />
      ))}

      {/* Center sunlit Riviera vignette */}
      <div className="mv-loader-stage">
        <div className="mv-loader-brand">
          <Logo />
        </div>

        <div className="mv-scene" aria-hidden="true">
          <svg viewBox="0 0 360 148" fill="none">
            {/* Dotted solar arc */}
            <path
              d="M48 92 Q180 -14 312 92"
              stroke="#273d36"
              strokeOpacity="0.22"
              strokeWidth="1.2"
              strokeDasharray="3 6"
              strokeLinecap="round"
            />

            {/* Rising vermilion sun with softly spinning rays */}
            <g transform={`translate(${sunX}, ${sunY})`}>
              <g className="mv-sun-rays">
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                  <line
                    key={deg}
                    x1="0"
                    y1="-17"
                    x2="0"
                    y2="-23"
                    stroke="#c83728"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    transform={`rotate(${deg})`}
                  />
                ))}
              </g>
              <circle r="11.5" fill="#c83728" />
            </g>

            {/* Two tiny Mediterranean gulls gliding */}
            <g className="mv-gulls" stroke="#273d36" strokeWidth="1.35" strokeLinecap="round">
              <path d="M98 34 q6 -6 12 0 q6 -6 12 0" />
              <path d="M232 24 q4.5 -4.5 9 0 q4.5 -4.5 9 0" strokeOpacity="0.7" />
            </g>

            {/* Horizon hairline */}
            <line
              x1="20"
              y1="108"
              x2="340"
              y2="108"
              stroke="#273d36"
              strokeOpacity="0.16"
              strokeWidth="1"
            />

            {/* Sailing wake trail up to the boat */}
            <path
              d={`M 24 114 Q ${(24 + boatX) / 2} 109 ${boatX - 10} 114`}
              stroke="#c83728"
              strokeOpacity="0.55"
              strokeWidth="1.6"
              strokeDasharray="4 5"
              strokeLinecap="round"
            />

            {/* Playful bobbing Ligurian gozzo boat */}
            <g transform={`translate(${boatX}, 106)`}>
              <g
                key={gust}
                className={"mv-boat " + (gust > 0 ? "mv-boat-hop" : "")}
              >
                {/* Mast */}
                <line
                  x1="0"
                  y1="-2"
                  x2="0"
                  y2="-30"
                  stroke="#273d36"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                {/* Main vermilion sail */}
                <path
                  d="M2 -29 Q17 -16 14 -3 L2 -3 Z"
                  fill="#c83728"
                />
                {/* Cream jib sail */}
                <path
                  d="M-2 -25 Q-12 -14 -11 -4 L-2 -4 Z"
                  fill="#efe5cf"
                  stroke="#273d36"
                  strokeWidth="1.1"
                />
                {/* Hull */}
                <path
                  d="M-16 -2 L17 -2 L12 6 L-12 6 Z"
                  fill="#273d36"
                />
                {/* Hull stripe */}
                <line
                  x1="-13"
                  y1="1.5"
                  x2="13.5"
                  y2="1.5"
                  stroke="#faf7ef"
                  strokeWidth="1.1"
                />
              </g>
            </g>

            {/* Rolling sea wave */}
            <path
              className="mv-wave"
              d="M12 117 q14 -5 28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0"
              stroke="#173c4a"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              className="mv-wave-slow"
              d="M28 127 q16 -4 32 0 t32 0 t32 0 t32 0 t32 0 t32 0 t32 0 t32 0 t32 0 t32 0"
              stroke="#273d36"
              strokeOpacity="0.35"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <div className="mv-loader-meta">
          <p className="mv-loader-caption" key={captionIndex}>
            {captions[captionIndex]}
          </p>
          <span className="mv-loader-num">
            {String(pct).padStart(2, "0")}
          </span>
        </div>

        <div className="mv-loader-foot">
          <span className="mv-loader-hint">
            Tap anywhere for a sea breeze
          </span>
          <button type="button" className="mv-loader-skip" onClick={skip}>
            Enter now
          </button>
        </div>
      </div>
    </div>
  );
}
