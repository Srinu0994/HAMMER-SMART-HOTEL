import React, { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { Photo, Action, num, src } from "./ui";
import { routes, rooms } from "./data";

export function Estate({ stops }) {
  const [n, set] = useState(0),
    [night, light] = useState(false),
    [zoom, scale] = useState(1);
  const [pos, pan] = useState([0, 0]);
  const drag = useRef(null);
  const [title, x, y, pic, copy, url] = stops[n];
  function clamp(offset, z) {
    return offset.map((v) =>
      Math.max(-50 * (z - 1), Math.min(50 * (z - 1), v)),
    );
  }
  function focus(z, index = n) {
    const [_, tx, ty] = stops[index];
    scale(z);
    pan(clamp([(50 - tx) * z, (50 - ty) * z], z));
  }
  function pick(i) {
    set(i);
    focus(zoom, i);
  }
  function begin(e) {
    if (zoom === 1 || e.target.closest("button")) return;
    const { width, height } = e.currentTarget.getBoundingClientRect();
    drag.current = { x: e.clientX, y: e.clientY, width, height, pos };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.classList.add("dragging");
  }
  function move(e) {
    const d = drag.current;
    if (!d) return;
    pan(
      clamp(
        [
          d.pos[0] + (100 * (e.clientX - d.x)) / d.width,
          d.pos[1] + (100 * (e.clientY - d.y)) / d.height,
        ],
        zoom,
      ),
    );
  }
  function finish(e) {
    drag.current = null;
    e.currentTarget.classList.remove("dragging");
  }
  return (
    <section className={"map " + (night ? "afterDark" : "")}>
      <section className="ed-s2-head">
        <div className="ed-folio-sm">
          Estate Atlas
          <br />
          Six Stops
        </div>
        <div className="ed-s2-title">
          <h1 className="ed-display">Walk HAMMER</h1>
        </div>
        <div className="ed-num">{num(n + 1)}</div>
      </section>
      <section className="ed-meta">
        <span>
          Current stop<strong>{title}</strong>
        </span>
        <span>
          Atmosphere<strong>{night ? "After dark" : "Daylight"}</strong>
        </span>
        <span>
          Zoom<strong>{100 * zoom}%</strong>
        </span>
        <span>
          Index<strong>{num(n + 1)} of 06</strong>
        </span>
      </section>
      <div>
        <div className="mapSide">
          <div className="row maptools">
            <button className="label" onClick={() => light(!night)}>
              {night ? "☼  Daylight" : "☾  After dark"}
            </button>
            <span>
              <button
                onClick={() => focus(zoom - 0.5)}
                disabled={zoom === 1}
                aria-label="Zoom out map"
              >
                −
              </button>
              <button onClick={() => focus(1)} aria-label="Reset zoom">
                {100 * zoom}%
              </button>
              <button
                onClick={() => focus(zoom + 0.5)}
                disabled={zoom >= 3}
                aria-label="Zoom in map"
              >
                +
              </button>
            </span>
          </div>
          <div
            className={"viewport " + (zoom > 1 ? "zoomed" : "")}
            onPointerDown={begin}
            onPointerMove={move}
            onLostPointerCapture={finish}
            onPointerCancel={finish}
            onPointerUp={finish}
          >
            <div
              className="drawing"
              style={{
                transform:
                  "translate(" +
                  pos[0] +
                  "%," +
                  pos[1] +
                  "%) scale(" +
                  zoom +
                  ")",
                "--inverse": 1 / zoom,
              }}
            >
              <img
                crossOrigin="anonymous"
                draggable="false"
                src={src("map")}
                alt="Illustrated map of Hotel HAMMER, its terraced gardens and the sea deck below"
              />
              <img
                crossOrigin="anonymous"
                draggable="false"
                className="nocturne"
                src={src("moonmap")}
                alt=""
              />
              <svg
                className="lights"
                viewBox="0 0 1536 1024"
                aria-hidden="true"
              >
                <g className="lanterns">
                  {[662, 750, 850, 953].map((xx) => (
                    <circle key={xx} cx={xx} cy="201" r="15" fill="#ffd88a" />
                  ))}
                </g>
                <g
                  className="ripples"
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                >
                  {Array.from({ length: 19 }, (_, i) => (
                    <path
                      d={
                        "M" +
                        (32 + ((i * 199) % 946)) +
                        " " +
                        (842 + ((i * 26) % 177)) +
                        "q15 5 30 0t30 0"
                      }
                      key={i}
                    />
                  ))}
                </g>
                {!night && (
                  <g
                    className="littleboat"
                    stroke="#674f34"
                    strokeWidth="1.5"
                    fill="#fdf3d7"
                  >
                    <path
                      d="M410 910Q450 914 498 904L483 919L427 922Z"
                      fill="#cf9868"
                    />
                    <path d="M460 910V821M455 827Q426 862 420 903L455 899ZM464 836L465 902L492 899Q471 878 464 836Z" />
                    <path d="M345 925L440 920M399 926L488 920" stroke="#fff" />
                  </g>
                )}
                {n !== 0 && (
                  <path
                    key={n}
                    className="footpath"
                    d={
                      [
                        "",
                        "M855 315Q480 378 410 291T235 207",
                        "M855 315Q1030 360 1255 326",
                        "M855 315Q1150 420 847 535T200 575",
                        "M855 315Q1090 427 867 440T679 480",
                        "M855 315Q1045 315 1020 440Q1250 510 1052 630T1244 755",
                      ][n]
                    }
                  />
                )}
              </svg>
              {stops.map(([name, px, py], i) => (
                <button
                  style={{ left: px + "%", top: py + "%" }}
                  key={name}
                  aria-label={name}
                  aria-pressed={n === i}
                  onClick={() => pick(i)}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="stop" aria-live="polite">
          <Photo id={pic} key={pic} eager />
          <span className="label">{num(n + 1)} / 06</span>
          <h3>{title}</h3>
          <p>{copy}</p>
          {n === 0 && (
            <div className="ed-open-block">
              <div className="ed-open-title">All eight rooms</div>
              <div className="roomList">
                {rooms.map((r) => (
                  <Link key={r.slug} to={r.url}>
                    {r.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
          <Action to={url}>{routes[url]}</Action>
        </div>
      </div>
      <div className="filters">
        {stops.map(([name], i) => (
          <button key={name} aria-pressed={n === i} onClick={() => pick(i)}>
            {i + 1}. {name}
          </button>
        ))}
      </div>
    </section>
  );
}
