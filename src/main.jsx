import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  Routes,
  Route,
  useLocation,
  useNavigationType,
} from "react-router-dom";
import { Logo, Menu, Footer, Action, Arrow } from "./ui";
import { Home } from "./Home";
import { Concierge } from "./Concierge";
import { Operations } from "./Operations";
import { GuestLogin } from "./GuestLogin";
import { AdminLogin } from "./AdminLogin";
import { AuthProvider, useAuth } from "./AuthContext";
import { rooms, articles, guides, pages } from "./data";
import { Room, Rooms } from "./Rooms";
import { Booking } from "./Booking";
import {
  Story,
  Dining,
  Wellness,
  Beach,
  Collection,
  Index,
  Article,
  MapPage,
  Gallery,
  Contact,
} from "./Pages";
import "@fontsource-variable/syne";
import "@fontsource-variable/dm-sans";
import "@fontsource/allura/latin-400.css";
import "./style.css";
import "./rivieraday.css";
import "./illustrated.css";
import "./horizontal.css";
import "./editorial.css";
import "./loader.css";
import "./hammer.css";
import { Loader } from "./Loader";
import { Planner, PlannerLink, Itinerary } from "./Itinerary";
import { Effects } from "./Effects";
import {
  useHorizontalEngine,
  scrollElementIntoStage,
  scrollStageBy,
  scrollStageTo,
} from "./scroll";

const positions = new Map();
history.scrollRestoration = "manual";

function App() {
  const { pathname, hash, key } = useLocation(),
    nav = useNavigationType();
  const path = pathname.replace(/\/+$/, "") || "/";
  const [menu, setMenu] = useState(false),
    [scroll, setScroll] = useState(false),
    [rail, setRail] = useState({ pct: 0, canPrev: false, canNext: false });
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const stageRef = useRef(null);
  const home = path === "/",
    book = path === "/reservations";
  const currentRoom = rooms.find((r) => r.url === path);
  const bookUrl = currentRoom
    ? "/reservations?room=" + currentRoom.slug
    : "/reservations";

  useHorizontalEngine(stageRef, home);

  useLayoutEffect(() => {
    document.title =
      (pages[path] || "Not found") + " — HAMMER · Smart Boutique Hotel";
    document.documentElement.classList.toggle("h-mode", home);
    setMenu(false);

    if (nav !== "POP" && !book && !hash)
      document.querySelector("main")?.focus({ preventScroll: true });

    if (home) {
      const stage = stageRef.current;
      if (!stage) return;

      let frame;
      function measure() {
        frame = null;
        const x = stage.scrollLeft;
        const max = Math.max(0, stage.scrollWidth - stage.clientWidth);
        setScroll(x > 55);
        positions.set(key, x);
        setRail({
          pct: max > 4 ? Math.min(100, Math.max(0, (x / max) * 100)) : 0,
          canPrev: x > 32,
          canNext: max > 32 && x < max - 32,
        });
      }
      const onScroll = () => {
        if (!frame) frame = requestAnimationFrame(measure);
      };

      const target = hash ? document.getElementById(hash.slice(1)) : null;
      if (target) {
        requestAnimationFrame(() => scrollElementIntoStage(target, 0, true));
      } else {
        scrollStageTo(nav === "POP" ? positions.get(key) || 0 : 0, true);
      }

      measure();
      stage.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      const ro = new ResizeObserver(onScroll);
      ro.observe(stage);
      if (stage.firstElementChild) ro.observe(stage.firstElementChild);

      return () => {
        stage.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        ro.disconnect();
        if (frame) cancelAnimationFrame(frame);
      };
    }

    // Vertical scroll mode for all internal pages
    setRail({ pct: 0, canPrev: false, canNext: false });
    function update() {
      setScroll(scrollY > 55);
      positions.set(key, scrollY);
    }
    if (!book || nav === "POP") {
      const target = hash ? document.getElementById(hash.slice(1)) : null;
      if (target) target.scrollIntoView();
      else window.scrollTo(0, nav === "POP" ? positions.get(key) || 0 : 0);
    }
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, [key, home]);

  useEffect(() => {
    const stage = home ? stageRef.current : null;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            e.target.classList.add("seen");
            obs.unobserve(e.target);
          }
      },
      home
        ? { root: stage, rootMargin: "0px 140px 0px 140px" }
        : { rootMargin: "100px" },
    );
    document.querySelectorAll("main .photo").forEach((el) => {
      const offscreen = home
        ? el.getBoundingClientRect().left > innerWidth
        : el.getBoundingClientRect().top > innerHeight;
      if (offscreen) {
        el.classList.add("reveal");
        obs.observe(el);
      }
    });
    return () => obs.disconnect();
  }, [path, home]);

  const showEdgeNav = home && scroll && (rail.canPrev || rail.canNext);

  return (
    <>
      <a className="skip" href="#main">
        Skip to main content
      </a>
      <header className={home && !scroll ? "clear" : ""}>
        <div className="hm-left">
          <button
            className="hamburger label"
            onClick={() => setMenu(true)}
            aria-expanded={menu}
            aria-label="Open site index"
          >
            <i />
            Index
          </button>
          <nav className="hm-nav-links" aria-label="Primary navigation">
            <Link
              to="/concierge"
              className={"hm-nav-link " + (path === "/concierge" ? "active" : "")}
            >
              Concierge
            </Link>
            <Link
              to="/operations"
              className={"hm-nav-link " + (path === "/operations" ? "active" : "")}
            >
              Operations
            </Link>
            <Link
              to="/rooms"
              className={"hm-nav-link " + (path.startsWith("/rooms") ? "active" : "")}
            >
              Suites
            </Link>
          </nav>
        </div>
        {(!home || scroll) && (
          <Link to="/" className="brand hm-header-brand" aria-label="HAMMER home page">
            <Logo />
          </Link>
        )}
        <div className="tools">
          {!isAuthenticated ? (
            <>
              <Link
                className={"hm-nav-link " + (path === "/login" ? "active" : "")}
                to="/login"
              >
                Guest<span className="hm-hide-xs"> Login</span>
              </Link>
              <Link
                className={"hm-nav-link " + (path === "/admin/login" ? "active" : "")}
                to="/admin/login"
              >
                Admin
              </Link>
            </>
          ) : (
            <span className="hm-auth-user">
              <Link to={isAdmin ? "/operations" : "/concierge"}>
                {isAdmin ? "Admin" : user?.name?.split(" ")[0] || "Account"}
              </Link>
              <button
                type="button"
                className="hm-auth-out"
                onClick={() => logout()}
              >
                Sign out
              </button>
            </span>
          )}
          {!book &&
            path !== "/itinerary" &&
            path !== "/concierge" &&
            path !== "/operations" &&
            path !== "/login" &&
            path !== "/admin/login" && <PlannerLink />}
          {book ? (
            <Link className="label leave" to="/">
              Leave
            </Link>
          ) : (
            path !== "/login" &&
            path !== "/admin/login" && (
              <Link className="label reserve" to={bookUrl}>
                Reserve now
              </Link>
            )
          )}
        </div>
      </header>
      <Effects path={path} />
      {menu && <Menu close={() => setMenu(false)} />}
      <div
        id="h-stage"
        className={home ? "h-stage" : "v-stage"}
        ref={stageRef}
      >
        <main
          id="main"
          key={path}
          tabIndex={-1}
          className={
            home
              ? "home"
              : ["/dining", "/beach"].includes(path)
                ? "full"
                : "inner"
          }
        >
          <Routes>
            {Object.entries({
              "/": <Home />,
              "/concierge": <Concierge />,
              "/operations": <Operations />,
              "/login": <GuestLogin />,
              "/admin/login": <AdminLogin />,
              "/itinerary": <Itinerary />,
              "/rooms": <Rooms />,
              "/story": <Story />,
              "/reservations": <Booking />,
              "/dining": <Dining />,
              "/wellness": <Wellness />,
              "/beach": <Beach />,
              "/map": <MapPage />,
              "/experiences": <Collection kind="experiences" />,
              "/offers": <Collection kind="offers" />,
              "/destination": <Index />,
              "/journal": <Index journal />,
              "/gallery": <Gallery />,
              "/contact": <Contact />,
            }).map(([url, element]) => (
              <Route key={url} path={url} element={element} />
            ))}
            {rooms.map((r) => (
              <Route key={r.slug} path={r.url} element={<Room r={r} />} />
            ))}
            {[articles, guides].map((items) =>
              items.map((a) => (
                <Route
                  key={a.url}
                  path={a.url}
                  element={<Article a={a} items={items} />}
                />
              )),
            )}
            <Route
              path="*"
              element={
                <div className="intro">
                  <h1>Beyond the wall</h1>
                  <Action to="/">Back to HAMMER</Action>
                </div>
              }
            />
          </Routes>
        </main>
        {!book && <Footer />}
      </div>
      {home && (rail.canPrev || rail.canNext) && (
        <div className="h-progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${rail.pct / 100})` }} />
        </div>
      )}
      {showEdgeNav && (
        <div className="h-nav" aria-label="Horizontal navigation">
          <button
            type="button"
            className="circle"
            aria-label="Scroll left"
            disabled={!rail.canPrev}
            onClick={() => scrollStageBy(-Math.min(760, innerWidth * 0.72))}
          >
            <Arrow deg={180} />
          </button>
          <button
            type="button"
            className="circle"
            aria-label="Scroll right"
            disabled={!rail.canNext}
            onClick={() => scrollStageBy(Math.min(760, innerWidth * 0.72))}
          >
            <Arrow />
          </button>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <AuthProvider>
      <Loader />
      <Planner>
        <App />
      </Planner>
    </AuthProvider>
  </BrowserRouter>,
);
