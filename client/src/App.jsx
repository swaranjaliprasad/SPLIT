import { useEffect, useState } from "react";
import { Routes, Route, Link, useLocation } from "react-router-dom";
import TripList from "./pages/TripList.jsx";
import TripPage from "./pages/TripPage.jsx";

// Opening animation timing. MOVE_MS should match the 0.9s transitions in index.css.
const HOLD_MS = 1300; // the name stays full screen
const MOVE_MS = 950; // the name shrinks into the header
const SEEN_KEY = "splitit-intro-seen";

// Should the opening animation play? Only once per browser tab session,
// and never for people who asked for reduced motion.
function canRunIntro() {
  try {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    return !sessionStorage.getItem(SEEN_KEY);
  } catch {
    return false; // storage blocked: skip it rather than replaying it every time
  }
}

function App() {
  const location = useLocation();

  // "hold" = the name fills the screen, "move" = it shrinks into the header, "done" = normal site
  const [phase, setPhase] = useState(() => (canRunIntro() ? "hold" : "done"));

  // Remember that this tab has seen the intro, so a refresh does not replay it
  useEffect(() => {
    if (phase === "hold") {
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {
        // nothing to do if storage is blocked
      }
    }
  }, [phase]);

  // Move from stage to stage on a timer
  useEffect(() => {
    if (phase === "hold") {
      const timer = setTimeout(() => setPhase("move"), HOLD_MS);
      return () => clearTimeout(timer);
    }
    if (phase === "move") {
      const timer = setTimeout(() => setPhase("done"), MOVE_MS);
      return () => clearTimeout(timer);
    }
  }, [phase]);

  // No page scrolling until the animation is over
  useEffect(() => {
    document.documentElement.classList.toggle("intro-lock", phase !== "done");
    return () => document.documentElement.classList.remove("intro-lock");
  }, [phase]);

  // Tapping anywhere on the full-screen intro skips the pause
  function skipPause() {
    if (phase === "hold") setPhase("move");
  }

  function handleLogoClick(event) {
    if (phase === "hold") {
      event.preventDefault(); // during the intro the logo just skips the pause
      setPhase("move");
      return;
    }
    // already on the home page: scroll to the top instead of doing nothing
    if (location.pathname === "/") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  return (
    <div className="app" data-phase={phase}>
      {/* one header for every page; it is the same element the intro animates */}
      <header className="app-header" onClick={skipPause}>
        <Link
          to="/"
          className="brand"
          aria-label="SplitIt home"
          onClick={handleLogoClick}
        >
          SplitIt
        </Link>
      </header>

      {/* the page content appears as the header shrinks. The key restarts
          the drop-in animation on every page change. */}
      {phase !== "hold" && (
        <main className="container" key={location.pathname}>
          <Routes>
            <Route path="/" element={<TripList />} />
            <Route path="/trips/:tripId" element={<TripPage />} />
            <Route
              path="*"
              element={
                <p>
                  Nothing here. <Link to="/">Home</Link>
                </p>
              }
            />
          </Routes>
        </main>
      )}
    </div>
  );
}

export default App;