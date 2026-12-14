import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import ExpenseHistory from "../components/ExpenseHistory.jsx";
import IconButton from "../components/IconButton.jsx";
import Loader from "../components/Loader.jsx";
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
        <h2>New trip</h2>
        <form className="form-row" onSubmit={handleCreate}>
          <input
            type="text"
            placeholder="Trip name"
            aria-label="Trip name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={50}
          />
          <IconButton
            type="submit"
            icon="newPage"
            label="Start trip"
            caption="Start"
            disabled={saving || name.trim() === ""}
          />
        </form>
        {error && <div className="error">{error}</div>}
      </div>

      <div className="card">
        <h2>Trips</h2>

        {loading && <Loader />}
        {!loading && trips.length === 0 && (
          <p className="muted">Nothing here yet.</p>
        )}

        <ul className="trip-list">
          {trips.map((trip) => {
            const isOpen = openTripId === trip.id;
            return (
              <li className="trip-item" key={trip.id}>
                <div className="trip-row">
                  <Link className="trip-link" to={`/trips/${trip.id}`}>
                    <strong>{trip.name}</strong>
                    <span className="muted block">
                      {trip.participant_count}{" "}
                      {trip.participant_count === 1 ? "friend" : "friends"} ·{" "}
                      {formatDate(trip.created_at)}
                    </span>
                  </Link>
                  <IconButton
                    icon="chevron"
                    label={isOpen ? "Hide expenses" : "Show expenses"}
                    variant="ghost"
                    size="sm"
                    expanded={isOpen}
                    onClick={() => toggleHistory(trip.id)}
                  />
                </div>

                {isOpen && (
                  <div className="history-box">
                    {historyError && <div className="error">{historyError}</div>}
                    {histories[trip.id] === undefined ? (
                      <Loader />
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