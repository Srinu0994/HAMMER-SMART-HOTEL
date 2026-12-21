import { Save } from "./Itinerary";
import { Estate } from "./Estate";
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Photo, Action, Viewer, num, src } from "./ui";
import { rooms, extras, articles, guides, offers, euro, routes } from "./data";

export function Story() {
  return (
    <div className="ed-page">
      {/* Spread 1: Monograph Opener + Triptych */}
      <section className="ed-band">
        <div className="ed-s1-head">
          <div className="ed-folio">
            The House
            <br />
            Since 1926
          </div>
          <h1 className="ed-display">Built for the coast</h1>
        </div>

        <div className="ed-meta">
          <span>
            Location<strong>Santa Margherita Ligure</strong>
          </span>
          <span>
            Founders<strong>Clara & Matteo Ferri</strong>
          </span>
          <span>
            Scale<strong>Eight brass keys</strong>
          </span>
          <span>
            Tradition<strong>Unlatched at four</strong>
          </span>
        </div>

        <div className="ed-s1-grid">
          <div className="ed-copy">
            <p>
              In 1926, Clara and Matteo Ferri raised a summer house high on the
              headland beyond Santa Margherita. Matteo, a boatwright from
              Chiavari, swore he could read tomorrow’s swell from the grey of
              the gulf. Clara asked only for a kitchen table wide enough for
              twelve.
            </p>
            <p>
              They called the villa HAMMER for the afternoon sea breeze that
              drifts uphill through the olives. Each day at four, both ends of
              the central hall stood unlatched so the salt air could pass
              straight through.
            </p>
          </div>
          <div className="ed-triptych">
            <Photo
              id="house-0"
              alt="The Ferri family gathered on the upper loggia in summer"
              eager
            />
            <Photo id="house-1" alt="West limewash façade of HAMMER" eager />
            <Photo id="house-3" alt="The central hall of Villa HAMMER" eager />
          </div>
        </div>
      </section>

      {/* Spread 3: Two-Tier Alternating Magazine Spread */}
      <section className="ed-band">
        <div className="ed-s3-head">
          <div className="ed-folio-sm">1958 · The ledger</div>
          <h2 className="ed-h2">Shutters left wide</h2>
          <div className="ed-folio-sm">HAMMER today</div>
        </div>

        <div className="ed-s3-top">
          <div className="ed-s3-wide">
            <Photo id="house-3" alt="The linen-bound ledger inside the hall" />
          </div>
          <div className="ed-s3-col1 ed-copy">
            <p>
              The earliest paying travellers arrived entirely by chance. A
              couple from Milan had missed the coastal turning above the
              harbour; they lingered a week and returned the next June with
              friends in tow.
            </p>
            <p>
              Before September closed, the Ferris had ordered eight numbered
              brass keys and a linen-bound ledger. Both still rest beside the
              doorway.
            </p>
          </div>
          <div className="ed-s3-col2 ed-copy">
            <p>
              Clara’s granddaughter Sofia runs the villa today. Throughout the
              house repairs she kept every shutter hinge, catalogued the painted
              floor tiles and cleared the old orchard stairs back to sunlight.
            </p>
            <p>
              She still trims rosemary and jasmine for the entrance hall at
              dawn. Ask her which side of the cape stays calm when the wind
              turns.
            </p>
          </div>
        </div>

        <div className="ed-s3-bottom">
          <div className="ed-s3-statement">
            <p className="ed-lead">
              At four we still unlatch the hall, rain or shine.
            </p>
            <p className="script">Warmly, Sofia Ferri</p>
            <div className="ed-actions">
              <Action to="/map">Walk the estate</Action>
              <Action to="/rooms">Explore the rooms</Action>
            </div>
          </div>
          <div className="ed-s3-square">
            <Photo id="house-2" alt="Sunlit terraced steps at HAMMER" />
          </div>
        </div>
      </section>
    </div>
  );
}

const venues = [
  [
    "La Pergola",
    "07:30 – 11:00 · 12:30 – 15:00",
    "food-0",
    "Morning coffee and long lunches beneath tangled wisteria, looking straight out across the headland. Breakfast comes included for staying guests.",
    [
      "Crisp sea-salt focaccia, curds and orchard honey · Included",
      "Hand-rolled trofie with basil and tender beans · ₹2,340",
      "Line-caught bream, taggiasca olives and lemon · ₹3,420",
    ],
    "breakfast",
    "Terrace & Wisteria",
    "Included breakfast",
    "dawn-1",
  ],
  [
    "Bar Libeccio",
    "17:00 – Midnight",
    "food-1",
    "A narrow brass counter worn bright by decades of elbows. Settle indoors over chilled vermouth or carry a spritz out to the parapet at dusk.",
    [
      "Pressed white peach and garden sage tonic · ₹1,080",
      "Villa Americano with bitter orange peel · ₹1,620",
      "Headland spritz with Ligurian vermouth · ₹1,800",
    ],
    "bar",
    "West Parapet",
    "À la carte aperitivo",
    "dusk-1",
  ],
  [
    "Alla Pineta",
    "19:30 – 22:00",
    "food-3",
    "Five daily plates shaped by the morning trawlers and upper kitchen beds. On clear nights tables move outside beneath the tall umbrella pines.",
    [
      "Cured gulf anchovies with wild fennel · ₹1,980",
      "Herb pansoti dressed in pounded walnut · ₹2,700",
      "Five-course supper with wine for two · ₹21,600",
    ],
    "dinner",
    "Umbrella Pines",
    "Evening tasting table",
    "food-2",
  ],
];

export function Dining() {
  return (
    <div className="ed-page">
      {/* Spread 1: Opener + 3-Venue Triptych */}
      <section className="ed-band">
        <div className="ed-s1-head">
          <div className="ed-folio">
            Kitchen
            <br />
            & Bars
          </div>
          <h1 className="ed-display">At the villa table</h1>
        </div>

        <div className="ed-meta">
          <span>
            Morning<strong>La Pergola · 07:30</strong>
          </span>
          <span>
            Aperitivo<strong>Bar Libeccio · 17:00</strong>
          </span>
          <span>
            Supper<strong>Alla Pineta · 19:30</strong>
          </span>
          <span>
            Larder<strong>Grove & gulf catch</strong>
          </span>
        </div>

        <div className="ed-s1-grid">
          <div className="ed-copy">
            <p>
              Meals at HAMMER move with the sun: warm focaccia under wisteria
              at dawn, bitter vermouth along the west parapet as the last boat
              rounds the cape, and lantern-lit plates beneath the umbrella
              pines.
            </p>
          </div>
          <div className="ed-triptych">
            <Photo id="food-0" alt="La Pergola morning table" eager />
            <Photo id="food-1" alt="Bar Libeccio brass counter" eager />
            <Photo id="food-2" alt="Rolling fresh pasta by hand" eager />
          </div>
        </div>
      </section>

      {/* Spread 2: Numbered Reference Features for Each Venue */}
      {venues.map(
        ([title, time, pic, copy, menu, id, setting, note, insetPic], idx) => (
          <section id={id} key={id} className="ed-band">
            <div className="ed-s2-head">
              <div className="ed-folio-sm">
                Kitchen & Bars
                <br />
                {setting}
              </div>
              <div className="ed-s2-title">
                <h2 className="ed-h2">{title}</h2>
              </div>
              <div className="ed-num">{num(idx + 1)}</div>
            </div>

            <div className="ed-meta">
              <span>
                Hours<strong>{time}</strong>
              </span>
              <span>
                Setting<strong>{setting}</strong>
              </span>
              <span>
                Service<strong>{note}</strong>
              </span>
              <span>
                Reference<strong>Table {num(idx + 1)}</strong>
              </span>
            </div>

            <div className="ed-s2-stage">
              <div className="ed-s2-inset">
                <Photo id={insetPic} alt={title + " detail"} />
              </div>
              <div className="ed-s2-copy ed-copy">
                <p>{copy}</p>
                <div className="ed-open-block">
                  <div className="ed-open-title">Sample plates</div>
                  {menu.map((v) => (
                    <p key={v}>{v}</p>
                  ))}
                </div>
                <div className="ed-actions">
                  <Action
                    to={
                      id === "dinner"
                        ? "/reservations?add=supper"
                        : "/contact?subject=" + title
                    }
                  >
                    {id === "dinner"
                      ? "Add supper to a stay"
                      : "Ask about a table"}
                  </Action>
                  <Save
                    id={
                      id === "dinner"
                        ? "supper"
                        : id === "bar"
                          ? "bar"
                          : "terrace"
                    }
                  />
                </div>
              </div>
              <div className="ed-s2-hero">
                <Photo id={pic} alt={title} />
              </div>
            </div>
          </section>
        ),
      )}
    </div>
  );
}

export function Wellness() {
  const treatments = [
    [
      "Warm grove oil massage · 60 min · ₹13,050",
      extras[3].copy,
      "/reservations?add=spa",
      "Add to your stay",
      true,
    ],
    [
      "Sea-salt & rosemary scrub · 45 min · ₹9,450",
      "Coarse Ligurian salt blended with warm rosemary oil, finished with a heated linen wrap and quiet rest.",
      "/contact?subject=Wellness",
      "Ask to book",
      false,
    ],
    [
      "Private terrace yoga · 50 min · ₹7,650",
      "An unhurried morning session for one or two, paced by our teacher under the trees. Mats and linen towels provided.",
      "/contact?subject=Wellness",
      "Ask to book",
      false,
    ],
  ];

  return (
    <div className="ed-page">
      {/* Spread 2: Numbered Reference Feature */}
      <section className="ed-band">
        <div className="ed-s2-head">
          <div className="ed-folio-sm">
            Baths
            <br />
            & Wellness
          </div>
          <div className="ed-s2-title">
            <h1 className="ed-display">The stone baths</h1>
          </div>
          <div className="ed-num">01</div>
        </div>

        <div className="ed-meta">
          <span>
            Hours<strong>Daily · 08:00 – 20:00</strong>
          </span>
          <span>
            Architecture<strong>Vaulted oil store</strong>
          </span>
          <span>
            Admission<strong>Guests 16+ · Included</strong>
          </span>
          <span>
            Botanicals<strong>Olive leaf & rosemary</strong>
          </span>
        </div>

        <div className="ed-s2-stage">
          <div className="ed-s2-inset">
            <Photo id="spa-2" alt="Warm limestone and rising steam" eager />
          </div>
          <div className="ed-s2-copy ed-copy">
            <p>
              Warm limestone, rising steam and crushed orchard leaves. Tucked
              beneath the olive terrace, an old oil store now shelters a heated
              pool and two quiet treatment rooms.
            </p>
            <p>
              Start upstairs with a quiet stretch beneath the pines. Follow the
              stone steps down into the steam room, rinse beneath the cool rain
              shower and drift in the heated basin.
            </p>
            <div className="ed-actions">
              <Save id="baths" />
            </div>
          </div>
          <div className="ed-s2-hero">
            <Photo id="spa-0" alt="Inside the vaulted stone bathhouse" eager />
          </div>
        </div>
      </section>

      {/* Spread 3: Treatments Two-Tier Band */}
      <section className="ed-band">
        <div className="ed-s3-head">
          <div className="ed-folio-sm">Treatment rooms</div>
          <h2 className="ed-h2">Oil & rosemary</h2>
          <div className="ed-folio-sm">By appointment</div>
        </div>

        <div className="ed-s3-top">
          <div className="ed-s3-wide">
            <Photo id="spa-1" alt="Pressed grove oil and linen wraps" />
          </div>
          <div className="ed-s3-cols-wide ed-copy">
            {treatments.map(([title, copy, to, label, hasSave]) => (
              <div className="ed-open-block" key={title}>
                <div className="ed-open-title">{title}</div>
                <p>{copy}</p>
                <div className="ed-actions">
                  <Action to={to}>{label}</Action>
                  {hasSave && <Save id="spa" />}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export function Beach() {
  return (
    <div className="ed-page">
      {/* Spread 1: Opener + Coastal Triptych */}
      <section className="ed-band">
        <div className="ed-s1-head">
          <div className="ed-folio">
            HAMMER
            <br />
            sul mare
          </div>
          <h1 className="ed-display">Sea Deck & Club</h1>
        </div>

        <div className="ed-meta">
          <span>
            Season<strong>May – October · 09:00 – 19:00</strong>
          </span>
          <span>
            Access<strong>Terraced stone stair</strong>
          </span>
          <span>
            Garden pool<strong>Heated year-round</strong>
          </span>
          <span>
            Guests<strong>Overnight exclusive</strong>
          </span>
        </div>

        <div className="ed-s1-grid">
          <div className="ed-copy">
            <p>
              A terraced stone stair winds through rosemary and pines down to a
              sunlit rock deck above the water. Step straight down the steel
              ladder into clear deep blue, or linger at the garden pool halfway
              down.
            </p>
            <p>
              The sea deck opens whenever the bay lies calm. Our heated garden
              pool welcomes swimmers year-round from eight until dusk.
            </p>
          </div>
          <div className="ed-triptych">
            <Photo id="shore-0" alt="Sea deck above the sheltered cove" eager />
            <Photo id="shore-1" alt="Steel ladder down to deep blue water" eager />
            <Photo id="shore-2" alt="Striped parasols along the rock deck" eager />
          </div>
        </div>
      </section>

      {/* Spread 3: Beneath the canvas & Off the jetty */}
      <section className="ed-band">
        <div className="ed-s3-head">
          <div className="ed-folio-sm">Private rock deck</div>
          <h2 className="ed-h2">Beneath the canvas</h2>
          <div className="ed-folio-sm">Wooden launch</div>
        </div>

        <div className="ed-s3-top">
          <div className="ed-s3-wide">
            <Photo id="shore-2" alt="Canvas parasols and chilled Vermentino" />
          </div>
          <div className="ed-s3-col1 ed-copy">
            <p>
              Every room claims its own yellow parasol, thick striped towels,
              chilled spring water and timber changing huts nearby. Call for
              sliced garden tomatoes and crisp Vermentino from the lower kitchen
              between noon and four.
            </p>
            <p>
              Reserved exclusively for overnight guests, with access included.
              Note that the sea deck is reached by stone steps only.
            </p>
            <div className="ed-actions">
              <Action to="/rooms">Browse rooms</Action>
              <Save id="beach" />
            </div>
          </div>
          <div className="ed-s3-col2 ed-copy">
            <p>
              Meet our boatman along the bottom steps to see the headland from
              offshore. Two unhurried hours, a packed wicker hamper and a quiet
              stretch of coast.
            </p>
            <div className="ed-actions">
              <Action to="/experiences">See sea outings</Action>
            </div>
          </div>
        </div>

        <div className="ed-s3-bottom">
          <div className="ed-s3-statement">
            <p className="ed-lead">
              Two unhurried hours offshore with a packed wicker hamper and a
              quiet stretch of coast.
            </p>
          </div>
          <div className="ed-s3-square">
            <Photo id="shore-3" alt="Wooden launch moored off the jetty" />
          </div>
        </div>
      </section>
    </div>
  );
}

export function Collection({ kind }) {
  const isOffer = kind === "offers",
    items = isOffer ? offers : extras.slice(0, 3);
  return (
    <div className="ed-page">
      <section className="ed-band">
        <div className="ed-s1-head">
          <div className="ed-folio">
            {isOffer ? "Seasonal invitations" : "With our neighbours"}
          </div>
          <h1 className="ed-display">
            {isOffer ? "House offers" : "Private excursions"}
          </h1>
        </div>

        <div className="ed-meta">
          <span>
            Entries<strong>{num(items.length)} available</strong>
          </span>
          <span>
            Booking<strong>{isOffer ? "One per stay" : "Whole room party"}</strong>
          </span>
          <span>
            Included<strong>Pergola breakfast & club</strong>
          </span>
          <span>
            Scheduling<strong>Flexible on arrival</strong>
          </span>
        </div>

        <div className="ed-copy" style={{ maxWidth: "62ch" }}>
          <p>
            {isOffer
              ? "Select one invitation per stay in any room or suite. Every rate includes daily pergola breakfast and full beach club access."
              : "Three unhurried private outings led by locals who know this cape intimately. Rates cover your whole room party; arrange day and hour on arrival."}
          </p>
        </div>
      </section>

      {items.map((item, i) => (
        <section key={item.id} className="ed-band">
          <div className="ed-s2-head">
            <div className="ed-folio-sm">
              {isOffer ? "House Offer" : "Private Outing"}
            </div>
            <div className="ed-s2-title">
              <h2 className="ed-h2">{item.name || item.title}</h2>
            </div>
            <div className="ed-num">{num(i + 1)}</div>
          </div>

          <div className="ed-meta">
            <span>
              {isOffer ? "Stay length" : "Duration"}
              <strong>
                {isOffer ? "Minimum " + item.min + " nights" : item.time}
              </strong>
            </span>
            <span>
              {isOffer ? "Privilege" : "Rate"}
              <strong>{isOffer ? "Included in reservation" : euro(item.price)}</strong>
            </span>
            <span>
              Availability<strong>All rooms & suites</strong>
            </span>
            <span>
              Reference<strong>{num(i + 1)} / {num(items.length)}</strong>
            </span>
          </div>

          <div className="ed-s2-stage ed-s2-two">
            <div className="ed-s2-copy ed-copy">
              <p>{item.copy}</p>
              <div className="ed-actions">
                <Action
                  to={
                    "/reservations?" + (isOffer ? "offer" : "add") + "=" + item.id
                  }
                >
                  {isOffer ? "Choose this offer" : "Include in stay"}
                </Action>
                {!isOffer && <Save id={item.id} />}
              </div>
            </div>
            <div className="ed-s2-hero">
              <Photo id={item.pic} eager={i === 0} />
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}

export function Index({ journal = false }) {
  const items = journal ? articles : guides;
  const [hovered, setHovered] = useState(items[0].url);
  const preview = items.find((a) => a.url === hovered) || items[0];

  return (
    <div className="ed-page">
      {/* Spread 4: Monumental Numbered Index Directory */}
      <div className="ed-dir">
        <aside className="ed-dir-rail">
          <div>
            <div className="ed-folio">HAMMER</div>
            <div className="ed-folio">
              {journal ? "The Notebooks" : "Around the bay"}
            </div>
          </div>
          <div className="ed-copy">
            <p>
              {journal
                ? "Seasonal dispatches, kitchen ledger notes and quiet observations gathered across the headland and orchards."
                : "Four coastal routes from our stone gate: cliff paths, morning harbours, an abbey cove and a market promenade."}
            </p>
          </div>
          {preview && (
            <Link to={preview.url} className="ed-dir-preview">
              <Photo key={preview.url} id={preview.pic} alt={preview.title} eager />
              <figcaption>
                {preview.line} — {preview.title}
              </figcaption>
            </Link>
          )}
        </aside>

        <section
          className="ed-dir-list"
          aria-label={journal ? "Notebook entries" : "Coastal guides"}
        >
          {items.map((a, i) => (
            <Link
              to={a.url}
              key={a.url}
              className="ed-dir-row"
              onMouseEnter={() => setHovered(a.url)}
              onFocus={() => setHovered(a.url)}
            >
              <div>
                <span className="ed-dir-name">{a.title}</span>
                <span className="ed-dir-sub">{a.line}</span>
              </div>
              <span className="ed-dir-index">{num(i + 1)}</span>
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}

export function Article({ a, items }) {
  const index = items.indexOf(a);
  if (items === articles) return <Letter a={a} index={index} />;
  const next = items[(index + 1) % items.length],
    path = "/destination";

  return (
    <div className="ed-page">
      <section className="ed-band">
        <div className="ed-s2-head">
          <div className="ed-folio-sm">
            <Link to={path}>{routes[path]}</Link>
          </div>
          <div className="ed-s2-title">
            <h1 className="ed-display">{a.title}</h1>
          </div>
          <div className="ed-num">{num(index + 1)}</div>
        </div>

        <div className="ed-meta">
          <span>
            Route<strong>{a.line}</strong>
          </span>
          <span>
            Region<strong>Gulf of Tigullio</strong>
          </span>
          <span>
            Departure<strong>From Villa HAMMER</strong>
          </span>
          <span>
            Guide<strong>{num(index + 1)} / {num(items.length)}</strong>
          </span>
        </div>

        <div className="ed-s2-stage ed-s2-two">
          <div className="ed-s2-copy ed-copy">
            {a.body.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <div className="ed-actions">
              <Save id={a.slug} />
              <Action to={next.url}>Next · {next.title}</Action>
            </div>
          </div>
          <div className="ed-s2-hero">
            <Photo id={a.pic} alt={a.title} eager />
          </div>
        </div>
      </section>
    </div>
  );
}

const stops = [
  [
    "The villa",
    53,
    21,
    "house-3",
    "Eight sunlit rooms and suites inside the 1926 summer house. Step in via the cool marble hall.",
    "/rooms",
  ],
  [
    "Citrus terraces",
    15,
    20,
    "letters-0",
    "Take the upper gravel path for a slow morning walk among lemons and herbs with our gardener.",
    "/experiences",
  ],
  [
    "La Pergola",
    82,
    31,
    "food-0",
    "Espresso, warm focaccia and long lunches under wisteria just beyond the salon doors.",
    "/dining",
  ],
  [
    "The stone baths",
    13,
    52,
    "spa-0",
    "Tucked a flight below the olive trees, our heated stone basin opens daily at eight.",
    "/wellness",
  ],
  [
    "Garden pool",
    44,
    47,
    "cover",
    "A sheltered limestone terrace overlooking the bay. Heated for year-round swims from eight to dusk.",
    "/beach",
  ],
  [
    "Sea deck & club",
    81,
    71,
    "shore-0",
    "Descend the zigzagging stone stair to the yellow parasols, sea ladder and wooden jetty.",
    "/beach",
  ],
];

export function MapPage() {
  return <Estate stops={stops} />;
}

const groups = {
  "The villa": [
    ["house-1", "West limewash façade"],
    ["extra-0", "Painted village doorway"],
    ["house-3", "The entrance hall"],
    ["letters-3", "Silver olive boughs"],
    ["dawn-3", "Path toward the port"],
  ],
  Rooms: rooms.map((r) => [r.photos[0], r.name]),
  "Sea & stone": [
    ["shore-1", "Down the sea ladder"],
    ["swim", "Midday in the cove"],
    ["shore-3", "The wooden launch"],
    ["spa-0", "Inside the bathhouse"],
    ["spa-2", "Warm stone and steam"],
  ],
  "At table": [
    ["dawn-1", "Morning espresso"],
    ["food-0", "Noon under the pergola"],
    ["dusk-1", "Sunset aperitivo"],
    ["food-2", "Rolling pasta by hand"],
    ["food-3", "Alla Pineta"],
    ["sunset", "Dusk over the bay"],
  ],
};

export function Gallery() {
  const [filter, set] = useState("All"),
    [index, show] = useState(null);
  const list = groups[filter] || Object.values(groups).flat();
  return (
    <div className="ed-page">
      <section className="ed-band">
        <div className="ed-s1-head">
          <div className="ed-folio">
            Villa
            <br />
            Archive
          </div>
          <h1 className="ed-display">Days at HAMMER</h1>
        </div>

        <div className="ed-meta">
          <span>
            Plates<strong>{num(list.length)} selected</strong>
          </span>
          <span>
            Collection<strong>{filter}</strong>
          </span>
          <span>
            Medium<strong>Dry-brush & ink studies</strong>
          </span>
          <span>
            Viewing<strong>Select any plate</strong>
          </span>
        </div>

        <div
          className="filters"
          style={{ justifyContent: "flex-start", marginBottom: 32 }}
        >
          {["All", ...Object.keys(groups)].map((g) => (
            <button key={g} aria-pressed={filter === g} onClick={() => set(g)}>
              {g}
            </button>
          ))}
        </div>

        <div className="ed-contact-sheet">
          {list.map(([pic, title], i) => (
            <button
              key={pic}
              className="ed-sheet-item"
              onClick={() => show(i)}
            >
              <Photo id={pic} alt={title} />
              <div className="ed-sheet-cap">
                <span>{title}</span>
                <span>{num(i + 1)}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {index !== null && (
        <Viewer
          photos={list.map((v) => v[0])}
          captions={list.map((v) => v[1])}
          index={index}
          close={() => show(null)}
        />
      )}
    </div>
  );
}

export function Contact() {
  const [draft, set] = useState("");
  return (
    <div className="ed-page">
      <section className="ed-band">
        <div className="ed-s2-head">
          <div className="ed-folio-sm">
            Enquiries
            <br />
            & Arrival
          </div>
          <div className="ed-s2-title">
            <h1 className="ed-display">Drop us a note</h1>
          </div>
          <div className="ed-num">01</div>
        </div>

        <div className="ed-meta">
          <span>
            Address<strong>Salita del Capo 12</strong>
          </span>
          <span>
            Town<strong>16038 Santa Margherita Ligure</strong>
          </span>
          <span>
            House<strong>ciao@hammer-hotel.example</strong>
          </span>
          <span>
            Stays<strong>stays@hammer-hotel.example</strong>
          </span>
        </div>

        <div className="contact">
          <div className="ed-contact-info ed-copy">
            <div>
              <p>
                Coming by rail, step off at Santa Margherita Ligure–Portofino.
                Let us know your train and our driver will meet the platform.
                Arriving by road, turn through the upper orchard gate where
                private parking waits.
              </p>
            </div>
            <div>
              <p>
                Check-in opens from 3 pm; keys return by 11 am. Leave your bags
                in the hall if you would like one last morning swim.
              </p>
              <div className="ed-actions">
                <Action to="/map">Estate map</Action>
              </div>
            </div>
            <Photo id="trip-3" alt="Coastal road to Villa HAMMER" />
          </div>

          <form
            onChange={() => set("")}
            onSubmit={(e) => {
              e.preventDefault();
              set(
                Array.from(new FormData(e.currentTarget))
                  .map(([key, v]) => key + " — " + v)
                  .join("\n\n"),
              );
            }}
          >
            <h3>Begin your enquiry</h3>
            <p>
              HAMMER is a fictional coastal villa. Draft a local note to
              download on your device; nothing is transmitted.
            </p>
            <label>
              Name
              <input name="From" required pattern=".*\S.*" />
            </label>
            <label>
              Email
              <input name="Email" type="email" required />
            </label>
            <label>
              Topic
              <input
                name="Subject"
                defaultValue={
                  new URLSearchParams(location.search).get("subject") ||
                  "Staying at HAMMER"
                }
                required
              />
            </label>
            <label>
              Note
              <textarea required name="Message" rows="4" />
            </label>
            {draft ? (
              <a
                className="label solid"
                download="HAMMER-enquiry.txt"
                href={
                  "data:text/plain;charset=utf-8," + encodeURIComponent(draft)
                }
              >
                Download your note
              </a>
            ) : (
              <Action solid type="submit">
                Draft enquiry
              </Action>
            )}
          </form>
        </div>
      </section>
    </div>
  );
}

function Letter({ a, index }) {
  const [b, c, d, e] = a.body,
    next = articles[(index + 1) % articles.length];
  const photos = [
    "journey-1",
    "salon",
    "dispatch-3",
    "extra-2",
    "food-2",
    "shore-3",
    "shore-1",
    "notes-0",
    "notes-1",
    "notes-2",
  ];
  return (
    <article className="ed-page">
      {/* Spread 2: Numbered Journal Feature */}
      <section className="ed-band">
        <div className="ed-s2-head">
          <div className="ed-folio-sm">
            <Link to="/journal">The Notebooks</Link>
            <br />
            {a.line}
          </div>
          <div className="ed-s2-title">
            <h1 className="ed-display">{a.title}</h1>
          </div>
          <div className="ed-num">{num(index + 1)}</div>
        </div>

        <div className="ed-meta">
          <span>
            Section<strong>{a.line}</strong>
          </span>
          <span>
            Entry<strong>{num(index + 1)} of {num(articles.length)}</strong>
          </span>
          <span>
            Setting<strong>Villa HAMMER</strong>
          </span>
          <span>
            Archive<strong>Santa Margherita Ligure</strong>
          </span>
        </div>

        <div className="ed-s2-stage">
          <div className="ed-s2-inset">
            <img
              crossOrigin="anonymous"
              src={src("ink-" + [6, 5, 2, 1, 0, 6, 1, 0, 6, 4][index])}
              alt=""
              className="engraving"
            />
          </div>
          <div className="ed-s2-copy ed-copy">
            <p>{b}</p>
          </div>
          <div className="ed-s2-hero">
            <Photo id={a.pic} alt={a.title} eager />
          </div>
        </div>
      </section>

      {/* Spread 3: Alternating Prose & Pull-Quote */}
      <section className="ed-band">
        <div className="ed-s3-top">
          <div className="ed-s3-wide">
            <Photo id={photos[index]} alt={a.title} />
          </div>
          <div className="ed-s3-col1 ed-copy">
            <p>{c}</p>
          </div>
          <div className="ed-s3-col2 ed-copy">
            <p>{e}</p>
            <p className="script" style={{ marginTop: 18 }}>
              {index === 0 ? "Yours, Chiara" : "Santa Margherita Ligure"}
            </p>
          </div>
        </div>

        <div className="ed-s3-bottom">
          <div className="ed-s3-statement">
            <p className="ed-lead">{d}</p>
          </div>
          <div className="ed-s3-square">
            <Link to={next.url} className="ed-dir-preview">
              <Photo id={next.pic} alt={next.title} />
              <figcaption>
                Next · {num(((index + 1) % articles.length) + 1)} {next.title}
              </figcaption>
            </Link>
          </div>
        </div>
      </section>
    </article>
  );
}
