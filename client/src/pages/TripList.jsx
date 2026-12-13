import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import ExpenseHistory from "../components/ExpenseHistory.jsx";
import { formatDate } from "../utils/dates.js";
import "./TripList.css";

function TripList() {
  const [trips, setTrips] = useState([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  // Expense history, loaded only when a trip's history is opened
  const [openTripId, setOpenTripId] = useState(null);
  const [histories, setHistories] = useState({}); // tripId -> list of expenses
  const [historyError, setHistoryError] = useState("");

  // Runs once when the page opens: fetch all trips from the backend
  useEffect(() => {
    api
      .getTrips()
      .then(setTrips)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function loadHistory(tripId) {
    try {
      const expenses = await api.getExpenses(tripId);
      setHistories((current) => ({ ...current, [tripId]: expenses }));
      setHistoryError("");
    } catch (err) {
      setHistoryError(err.message);
    }
  }

  async function toggleHistory(tripId) {
    if (openTripId === tripId) {
      setOpenTripId(null); // close it
      return;
    }
    setOpenTripId(tripId);
    await loadHistory(tripId);
  }

  async function handleCreate(event) {
    event.preventDefault(); // stop the browser from reloading the page
    setError("");
    setSaving(true);
    try {
      const trip = await api.createTrip(name);
      navigate(`/trips/${trip.id}`); // go straight to the new trip
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <>
      <div className="card">
        <h1>Start a new trip</h1>
        <form className="form-row" onSubmit={handleCreate}>
          <input
            type="text"
            placeholder="e.g. Arunachal Trip"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={50}
          />
          <button type="submit" disabled={saving || name.trim() === ""}>
            {saving ? "Creating..." : "Create trip"}
          </button>
        </form>
        {error && <div className="error">{error}</div>}
      </div>

      <div className="card">
        <h2>Your trips</h2>
        {loading && <p className="muted">Loading trips...</p>}
        {!loading && trips.length === 0 && (
          <p className="muted">No trips yet. Create your first one above.</p>
        )}

        <ul className="trip-list">
          {trips.map((trip) => {
            const isOpen = openTripId === trip.id;
            return (
              <li className="trip-item" key={trip.id}>
                <Link className="trip-link" to={`/trips/${trip.id}`}>
                  <strong>{trip.name}</strong>
                  <div className="muted">
                    {trip.participant_count} friends · {formatDate(trip.created_at)}
                  </div>
                </Link>

                <button
                  type="button"
                  className="link-button history-toggle"
                  aria-expanded={isOpen}
                  onClick={() => toggleHistory(trip.id)}
                >
                  {isOpen ? "Hide expense history" : "Show expense history"}
                </button>

                {isOpen && (
                  <div className="history-box">
                    {historyError && <div className="error">{historyError}</div>}
                    {histories[trip.id] === undefined ? (
                      <p className="muted">Loading history...</p>
                    ) : (
                      <ExpenseHistory
                        tripId={trip.id}
                        expenses={histories[trip.id]}
                        onChanged={() => loadHistory(trip.id)}
                      />
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}

export default TripList;