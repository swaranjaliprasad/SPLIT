import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";
import ParticipantList from "../components/ParticipantList.jsx";

function TripPage() {
  const { tripId } = useParams(); // the number from the URL /trips/:tripId
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadTrip = useCallback(async () => {
    try {
      setTrip(await api.getTrip(tripId));
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useEffect(() => {
    loadTrip();
  }, [loadTrip]);

  if (loading) return <p className="muted">Loading trip...</p>;
  if (error) {
    return (
      <>
        <div className="error">{error}</div>
        <Link to="/">Back to all trips</Link>
      </>
    );
  }

  return (
    <>
      <p>
        <Link to="/">← All trips</Link>
      </p>
      <h1>{trip.name}</h1>

      <ParticipantList
        tripId={trip.id}
        participants={trip.participants}
        onAdded={loadTrip}
      />
    </>
  );
}

export default TripPage;