import { Routes, Route, Link } from "react-router-dom";
import TripList from "./pages/TripList.jsx";
import TripPage from "./pages/TripPage.jsx";

function App() {
  return (
    <div className="app">
      <header className="app-header">
        <Link to="/" className="brand">
          Arunachal Trip Splitter
        </Link>
      </header>

      <main className="container">
        <Routes>
          <Route path="/" element={<TripList />} />
          <Route path="/trips/:tripId" element={<TripPage />} />
          <Route
            path="*"
            element={
              <p>
                Page not found. <Link to="/">Go home</Link>
              </p>
            }
          />
        </Routes>
      </main>
    </div>
  );
}

export default App;