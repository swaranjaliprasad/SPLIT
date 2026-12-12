import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";

function TripList() {
  const [trips, setTrips] = useState([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  // Runs once when the page opens: fetch all trips from the backend
  useEffect(() => {
    api
      .getTrips()
      .then(setTrips)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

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
          {trips.map((trip) => (
            <li key={trip.id}>
              <Link className="trip-link" to={`/trips/${trip.id}`}>
                <strong>{trip.name}</strong>
                <div className="muted">
                  {trip.participant_count} friends ·{" "}
                  {new Date(trip.created_at).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

export default TripList;