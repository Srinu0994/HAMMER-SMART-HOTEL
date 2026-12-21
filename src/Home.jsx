import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Photo, Action, Logo, Sun, Controls, src } from "./ui";
import { articles } from "./data";
import { getStage, scrollElementIntoStage } from "./scroll";

import { Dial, useDay } from "./Day";
function Cover() {
  const [i, change] = useState(0);
  const slides = ["cover", "salon", "swim", "sunset"];
  const ref = useRef();
  useEffect(() => {
    const stage = getStage();
    if (!stage) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const pan = () => {
      if (!media.matches && stage.scrollLeft <= innerWidth && ref.current)
        ref.current.style.transform =
          "translateX(" + stage.scrollLeft * 0.16 + "px)";
    };
    stage.addEventListener("scroll", pan, { passive: true });
    return () => stage.removeEventListener("scroll", pan);
  }, []);
  return (
    <section
      className="cover"
      aria-label="Sunlight to starlight at HAMMER"
    >
      <h1>
        <Sun />
        <Logo />
        <span className="label">Smart Coastal Hotel</span>
      </h1>
      <div ref={ref} className="cinema">
        {slides.map((id, j) => (
          <img
            key={id}
            crossOrigin="anonymous"
            className={i === j ? "show" : ""}
            src={src(id)}
            alt={
              [
                "Illustrated panorama of Hotel HAMMER perched above the Bay of Tigullio",
                "Hand-drawn morning sunlight inside the hotel salon",
                "Striped parasols along the sea deck at the beach club",
                "Dusk aperitivo on the western terrace",
              ][j]
            }
            aria-hidden={i !== j}
            fetchPriority={j === 0 ? "high" : "low"}
          />
        ))}
      </div>
      <div className="edge">
        <div className="soundset" aria-hidden="true" />
        <a
          href="#day"
          aria-label="Scroll right to begin"
          className="discover label"
          onClick={(e) => {
            e.preventDefault();
            scrollElementIntoStage(document.getElementById("day"));
          }}
        >
          Scroll to begin
        </a>
        <Controls i={i} count={4} change={change} />
      </div>
    </section>
  );
}
function Sprig() {
  return (
    <svg
      className="sprig"
      aria-hidden="true"
      viewBox="0 0 160 90"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
    >
      <path d="M5 84Q50 60 76 45T147 7M33 68 46 43M78 44l7-21M60 54l22 3M100 30l20 3" />
      {[
        [43, 49, -63],
        [56, 55, -88],
        [80, 36, -65],
        [98, 29, -88],
        [109, 23, -23],
        [34, 69, 7],
        [66, 56, 11],
        [82, 57, -10],
        [113, 32, 17],
        [126, 15, -5],
      ].map(([x, y, a], i) => (
        <g
          key={i}
          transform={"translate(" + x + " " + y + ")rotate(" + a + ")"}
        >
          <path d="M0 0Q10-8 35-2Q14 6 0 0L29-2" />
        </g>
      ))}
      <ellipse cx="58" cy="40" rx="5" ry="9" transform="rotate(15 58 40)" />
      <ellipse cx="96" cy="43" rx="5" ry="9" transform="rotate(-35 96 43)" />
    </svg>
  );
}
export function Home() {
  const day = useDay();
  return (
    <>
      <Cover day={day} />
      <Dial day={day} />
      <section id="day" className="welcome wrap">
        <Sprig />
        <span className="label">Santa Margherita Ligure · Autonomous Hospitality</span>
        <h2>Sunlight at HAMMER</h2>
        <p>
          An eight-room coastal hotel coordinated by specialized multi-agent operations.
          Ask for late check-ins, airport pickups, dietary dining, maintenance, or billing
          reviews in natural language—every financial action is protected by human approval.
        </p>
        <div className="hm-quick-strip">
          <Action to="/login" solid>Guest Sign In</Action>
          <Action to="/admin/login">Admin Login</Action>
          <Action to="/story">The house</Action>
        </div>
      </section>
      <section className="morning wrap">
        <div className="shutters">
          <Photo id="dawn-0" alt="Salt breeze stirring white bedroom linen" />
        </div>
        <div>
          <span className="label">07:00 · Daybreak</span>
          <h2>
            Rise with
            <br /> the tide
          </h2>
          <p>
            Unlatch the wooden shutters. From Solare’s painted ceilings to
            Limone’s courtyard doors, early sun finds its own corner in every
            room.
          </p>
          <Action to="/rooms">Suites & rooms</Action>
        </div>
      </section>
      <section className="breakfast wrap">
        <div>
          <span className="label">09:00 · La Pergola</span>
          <h2>Another espresso</h2>
          <p>
            Sun-warmed figs from the wall, flaky sea salt on crisp focaccia and
            the clink of thick cups. Morning lingers slowly under the vines.
          </p>
          <Action to="/dining">Morning under the pergola</Action>
          <Photo id="dawn-1" />
        </div>
        <Photo id="dawn-2" />
      </section>
      <section className="grove">
        <Photo id="garden" alt="Ripe lemons hanging over the terraced path" />
        <div>
          <img className="engraving" crossOrigin="anonymous" src={src("ink-0")} alt="" />
          <span className="label">11:30 · The citrus terraces</span>
          <h2>Under the boughs</h2>
          <p>
            Follow the sharp scent of blossom past the stone wall. Our gardener
            carries a folding blade and always slices a green lemon for tasting.
          </p>
          <Action to="/experiences">Walk the terraces</Action>
        </div>
      </section>
      <section className="noon">
        <Photo id="swim" />
        <div>
          <span className="label">14:00 · The sheltered cove</span>
          <h2>Into the deep</h2>
          <Action to="/beach">Sea deck & club</Action>
        </div>
      </section>
      <section className="rest wrap">
        <Photo id="dusk-0" />
        <div>
          <span className="label">16:30 · The stone baths</span>
          <h2>A still hour</h2>
          <p>
            Beyond the orchard wall, warm steam and crushed rosemary drift
            between vaulted stone rooms. Surrender the late afternoon to slow
            pressed-oil warmth.
          </p>
          <Action to="/wellness">Baths & wellness</Action>
        </div>
        <Photo id="spa-3" />
      </section>
      <section className="evening">
        <div className="wrap">
          <span className="label">18:30 · Bar Libeccio</span>
          <h2>Time for aperitivo</h2>
          <Photo id="dusk-1" />
          <p>
            Cold glasses, a curl of bitter orange and an unobstructed perch as
            the last skiff rounds the cape.
          </p>
          <Action to="/dining#bar">Pull up at the bar</Action>
        </div>
      </section>
      <section className="supper wrap">
        <Photo id="dusk-2" />
        <div>
          <span className="label">20:30 · Alla Pineta</span>
          <h2>Under lanterns</h2>
          <p>
            First stars prick between the pine needles. Supper opens with cool
            fresh curds, green olive oil and a single silver morning anchovy.
          </p>
          <Action to="/dining#dinner">Kitchen & bars</Action>
        </div>
        <Photo id="dusk-3" />
      </section>
      <section className="beyond wrap">
        <div>
          <span className="label">Tomorrow · Around the bay</span>
          <h2>Along the headland</h2>
          <p>
            Follow the cliff walk into Santa Margherita, claim an early chair on
            Portofino’s quay or slip out by wooden launch to the abbey at San
            Fruttuoso.
          </p>
          <Action to="/destination">Coastal guides</Action>
          <br />
          <Action to="/experiences">Private outings</Action>
          <br />
          <Action to="/itinerary">Shape your days</Action>
        </div>
        <Photo id="dawn-3" />
      </section>
      <section className="atlas">
        <Link to="/map">
          <Photo id="map" alt="Painted estate map of Hotel HAMMER" />
          <span className="label solid">Walk the grounds</span>
        </Link>
      </section>
      <section className="journalTease wrap">
        <span className="label">Notes from the villa</span>
        <h2>The Notebooks</h2>
        <div className="trio">
          {articles.slice(0, 3).map((a) => (
            <Link key={a.slug} to={a.url}>
              <Photo id={a.pic} />
              <h3>{a.title}</h3>
            </Link>
          ))}
        </div>
        <Action to="/journal">Read the notebooks</Action>
      </section>
      <section className="closing">
        <Photo id="night" alt="Hotel HAMMER glowing above the moonlit cove" />
        <div className="goodnight">
          <span className="label">23:00 · Starlight</span>
          <div className="script">Sogni d’oro, dalla costa.</div>
        </div>
        <div className="lastcall">
          <Sun />
          <h2>Come stay</h2>
          <Action to="/reservations" solid>
            Reserve a room
          </Action>
          <Action to="/offers">House offers</Action>
        </div>
      </section>
    </>
  );
}
