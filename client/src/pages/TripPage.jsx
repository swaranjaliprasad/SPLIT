import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import Loader from "../components/Loader.jsx";
import ParticipantList from "../components/ParticipantList.jsx";
import ExpenseForm from "../components/ExpenseForm.jsx";
import BalanceDashboard from "../components/BalanceDashboard.jsx";
import SettlementPlan from "../components/SettlementPlan.jsx";
import "./TripPage.css";

function TripPage() {
  const { tripId } = useParams(); // the number from the URL /trips/:tripId
  const [searchParams, setSearchParams] = useSearchParams(); // ?edit=12 means "edit expense 12"
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(""); // shown by the form after an edit is saved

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

  if (loading) return <Loader />;
  if (error) {
    return (
      <>
        <div className="error">{error}</div>
        <Link to="/">Back to trips</Link>
      </>
    );
  }

  const { trip, expenses, balances, plan, settlements } = data;

  // Which expense, if any, is being edited
  const editId = Number(searchParams.get("edit")) || null;
  const editing = editId
    ? expenses.find((expense) => expense.id === editId) || null
    : null;

  function finishEdit(message) {
    setNotice(message);
    setSearchParams({});
  }

  function cancelEdit() {
    setNotice("");
    setSearchParams({});
  }

  return (
    <>
      <header className="page-head">
        <Link className="back-circle" to="/" aria-label="Back to trips" title="Back to trips">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M20 12H5M11 5l-7 7 7 7" />
          </svg>
        </Link>
        <h1 className="page-title">{trip.name}</h1>
      </header>

      <div className="trip-grid">
        {/* left: who is on the trip and what they spent */}
        <div className="trip-col">
          <ParticipantList
            tripId={trip.id}
            participants={trip.participants}
            expenses={expenses}
            settlements={settlements}
            onChanged={load}
          />

          {trip.participants.length >= 2 ? (
            // the key rebuilds the form when editing starts or ends, so it never shows stale values
            <ExpenseForm
              key={editing ? `edit-${editing.id}` : "new"}
              tripId={trip.id}
              participants={trip.participants}
              editing={editing}
              notice={notice}
              onChanged={load}
              onFinishEdit={finishEdit}
              onCancelEdit={cancelEdit}
            />
          ) : (
            <section className="card drop-in">
              <h2 className="section-title">Expense</h2>
              <p className="muted">Add two friends first.</p>
            </section>
          )}
        </div>

        {/* right: where things stand */}
        <div className="trip-col">
          <BalanceDashboard balances={balances} />

          <SettlementPlan
            tripId={trip.id}
            plan={plan}
            settlements={settlements}
            hasExpenses={expenses.length > 0}
            onChanged={load}
          />
        </div>
      </div>
    </>
  );
}

export default TripPage;