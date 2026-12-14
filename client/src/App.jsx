import { Routes, Route, Link, useLocation } from "react-router-dom";
import TripList from "./pages/TripList.jsx";
import TripPage from "./pages/TripPage.jsx";

function App() {
  const location = useLocation();

  // On other pages the link takes you home. If you are already home, scroll to the top.
  function handleLogoClick() {
    if (location.pathname === "/") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <Link
          to="/"
          className="brand"
          aria-label="SPLIT home"
          onClick={handleLogoClick}
        >
          SPLIT
        </Link>
      </header>

      {/* the key restarts the page-open animation on every page change */}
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
    </div>
  );
}

export default App;