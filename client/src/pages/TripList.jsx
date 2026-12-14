import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import Collapse from "../components/Collapse.jsx";
import Doodle from "../components/Doodle.jsx";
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

  // Expense history, loaded only when a trip is opened
  const [openTripId, setOpenTripId] = useState(null);
  const [histories, setHistories] = useState({}); // tripId -> list of expenses
  const [historyError, setHistoryError] = useState("");

  // Deleting a whole trip
  const [confirmTripId, setConfirmTripId] = useState(null);
  const [deletingTripId, setDeletingTripId] = useState(null);

  // Runs once when the page opens: fetch this browser's trips from the backend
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
    setConfirmTripId(null);
    if (openTripId === tripId) {
      setOpenTripId(null); // close it
      return;
    }
    setOpenTripId(tripId);
    await loadHistory(tripId);
  }

  async function handleCreate(event) {
    event.preventDefault(); // stop the browser from reloading the page
    if (saving) return;
    setError("");

    if (name.trim() === "") {
      setError("Enter a trip name");
      return;
    }

    setSaving(true);
    try {
      const trip = await api.createTrip(name);
      navigate(`/trips/${trip.id}`); // go straight to the new trip
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  async function handleDeleteTrip(trip) {
    setHistoryError("");
    setDeletingTripId(trip.id);
    try {
      await api.deleteTrip(trip.id);
      setTrips((current) => current.filter((item) => item.id !== trip.id));
      setOpenTripId(null);
      setConfirmTripId(null);
    } catch (err) {
      setHistoryError(err.message);
    } finally {
      setDeletingTripId(null);
    }
  }

  return (
    <>
      <header className="page-head">
        <h1 className="page-title">
          <span className="squiggle">Your trips</span>
          <Doodle name="star" className="doodle-title" />
        </h1>
        <p className="lede">Log what everyone paid and see who owes whom.</p>
      </header>

      <div className="home-grid">
        <section className="postcard drop-in">
          <h2 className="section-title">New trip</h2>
          <form className="form-row" onSubmit={handleCreate} autoComplete="off">
            <input
              type="text"
              placeholder="Trip name"
              aria-label="Trip name"
              autoComplete="off"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={50}
            />
            <IconButton
              type="submit"
              icon="newPage"
              label="Start trip"
              caption={saving ? "Starting..." : "Start"}
              loading={saving}
            />
          </form>
          {error && <div className="error">{error}</div>}
        </section>

        <section className="trips-panel drop-in">
          {loading && <Loader />}

          {!loading && trips.length === 0 && (
            <p className="muted empty-note">
              <Doodle name="flower" />
              No trips yet. Start one and add your friends.
            </p>
          )}

          {!loading && trips.length > 0 && (
            <span className="label">
              {trips.length} {trips.length === 1 ? "trip" : "trips"}
            </span>
          )}

          <ul className="trip-list">
            {trips.map((trip) => {
              const isOpen = openTripId === trip.id;
              const isConfirming = confirmTripId === trip.id;
              const isDeleting = deletingTripId === trip.id;

              return (
                <li className="trip-item" key={trip.id}>
                  <div className="trip-row">
                    <Link className="trip-link" to={`/trips/${trip.id}`}>
                      <strong>{trip.name}</strong>
                      <span className="meta">
                        <span className="meta-item">
                          {trip.participant_count}{" "}
                          {trip.participant_count === 1 ? "friend" : "friends"}
                        </span>
                        <span className="meta-item">{formatDate(trip.created_at)}</span>
                      </span>
                    </Link>
                    <IconButton
                      icon="chevron"
                      label={isOpen ? "Hide expenses" : "Show expenses"}
                      variant="bare"
                      expanded={isOpen}
                      onClick={() => toggleHistory(trip.id)}
                    />
                  </div>

                  <Collapse open={isOpen}>
                    <div className="history-box">
                      {historyError && isOpen && <div className="error">{historyError}</div>}

                      {histories[trip.id] === undefined ? (
                        isOpen && <Loader compact />
                      ) : (
                        <ExpenseHistory
                          tripId={trip.id}
                          expenses={histories[trip.id]}
                          onChanged={() => loadHistory(trip.id)}
                          onEdit={(expense) =>
                            navigate(`/trips/${trip.id}?edit=${expense.id}`)
                          }
                        />
                      )}

                      <div className="trip-delete">
                        {isConfirming ? (
                          <div className="expense-confirm">
                            <span>Delete this trip and everything in it?</span>
                            <div className="notice-actions">
                              <button
                                type="button"
                                className="btn danger"
                                disabled={isDeleting}
                                onClick={() => handleDeleteTrip(trip)}
                              >
                                {isDeleting ? "Deleting..." : "Delete trip"}
                              </button>
                              <button
                                type="button"
                                className="btn ghost"
                                disabled={isDeleting}
                                onClick={() => setConfirmTripId(null)}
                              >
                                Keep
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="link-button danger-link"
                            onClick={() => setConfirmTripId(trip.id)}
                          >
                            Delete trip
                          </button>
                        )}
                      </div>
                    </div>
                  </Collapse>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </>
  );
}

export default TripList;