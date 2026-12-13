import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";
import ParticipantList from "../components/ParticipantList.jsx";
import ExpenseForm from "../components/ExpenseForm.jsx";
import BalanceDashboard from "../components/BalanceDashboard.jsx";
import SettlementPlan from "../components/SettlementPlan.jsx";

function TripPage() {
  const { tripId } = useParams(); // the number from the URL /trips/:tripId
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Loads everything about the trip at once. Children call this after they change something.
  const load = useCallback(async () => {
    try {
      const [trip, expenses, balances, plan, settlements] = await Promise.all([
        api.getTrip(tripId),
        api.getExpenses(tripId),
        api.getBalances(tripId),
        api.getSettlementPlan(tripId),
        api.getSettlements(tripId),
      ]);
      setData({ trip, expenses, balances, plan, settlements });
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <p className="muted">Loading trip...</p>;
  if (error) {
    return (
      <>
        <div className="error">{error}</div>
        <Link to="/">Back to all trips</Link>
      </>
    );
  }

  const { trip, expenses, balances, plan, settlements } = data;

  return (
    <>
      <p>
        <Link to="/">← All trips</Link>
      </p>
      <h1>{trip.name}</h1>

      <ParticipantList
        tripId={trip.id}
        participants={trip.participants}
        onAdded={load}
      />

      {trip.participants.length >= 2 ? (
        <ExpenseForm
          tripId={trip.id}
          participants={trip.participants}
          onAdded={load}
        />
      ) : (
        <div className="card">
          <h2>Add an expense</h2>
          <p className="muted">Add at least two friends to start logging expenses.</p>
        </div>
      )}

      <BalanceDashboard balances={balances} />

      <SettlementPlan
        tripId={trip.id}
        plan={plan}
        settlements={settlements}
        hasExpenses={expenses.length > 0}
        onChanged={load}
      />
    </>
  );
}

export default TripPage;