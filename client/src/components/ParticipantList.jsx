import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import Doodle from "./Doodle.jsx";
import IconButton from "./IconButton.jsx";
import PencilCheck from "./PencilCheck.jsx";
import "./ParticipantList.css";

function plural(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function ParticipantList({ tripId, participants, expenses, settlements, onChanged }) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState(""); // the pencil check after a friend is added

  const [pendingId, setPendingId] = useState(null); // the selected label we are asking about
  const [removing, setRemoving] = useState(false);
  const inputRef = useRef(null);

  // The pencil check fades away by itself a moment after a real success
  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(""), 2500);
    return () => clearTimeout(timer);
  }, [flash]);

  async function handleAdd(event) {
    event.preventDefault();
    if (saving) return;
    setError("");
    setFlash("");

    if (name.trim() === "") {
      setError("Enter a name");
      inputRef.current?.focus();
      return;
    }

    setSaving(true);
    try {
      await api.addParticipant(tripId, name);
      setName("");
      await onChanged(); // tell the trip page to reload the friends
      setFlash("Added");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // How many expenses and repayments involve this friend?
  function usageOf(id) {
    return {
      expenseCount: expenses.filter(
        (expense) =>
          expense.paid_by === id ||
          expense.shares.some((share) => share.participant_id === id)
      ).length,
      repaymentCount: settlements.filter(
        (s) => s.from_participant === id || s.to_participant === id
      ).length,
    };
  }

  async function handleRemove(person) {
    setError("");
    setRemoving(true);
    try {
      await api.deleteParticipant(tripId, person.id);
      setPendingId(null);
      await onChanged();
    } catch (err) {
      setError(err.message); // the server explains why, if it refused
    } finally {
      setRemoving(false);
    }
  }

  const pending = participants.find((person) => person.id === pendingId);
  const usage = pending ? usageOf(pending.id) : null;
  const inUse = usage && (usage.expenseCount > 0 || usage.repaymentCount > 0);

  const usageParts = [];
  if (usage && usage.expenseCount > 0) usageParts.push(plural(usage.expenseCount, "expense"));
  if (usage && usage.repaymentCount > 0) usageParts.push(plural(usage.repaymentCount, "repayment"));

  return (
    <section className="scrap taped drop-in">
      <h2 className="section-title">
        Friends
        <Doodle name="heart" className="doodle-title" />
      </h2>

      <form className="add-friend" onSubmit={handleAdd} autoComplete="off">
        <input
          ref={inputRef}
          type="text"
          placeholder="Enter friend's name"
          aria-label="Friend name"
          autoComplete="off"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={50}
        />
        <IconButton
          type="submit"
          icon="addFriend"
          label="Add friend"
          caption={saving ? "Adding..." : "Add"}
          size="sm"
          loading={saving}
        />
      </form>

      {flash && (
        <div className="friend-flash">
          <PencilCheck>{flash}</PencilCheck>
        </div>
      )}
      {error && <div className="error">{error}</div>}

      <ul className="labels">
        {participants.map((person, index) => (
          <li key={person.id} style={{ "--i": index }}>
            <button
              type="button"
              className={pendingId === person.id ? "paper-label pressed" : "paper-label"}
              aria-pressed={pendingId === person.id}
              onClick={() => setPendingId(pendingId === person.id ? null : person.id)}
            >
              {person.name}
            </button>
          </li>
        ))}
      </ul>

      {participants.length > 0 && !pending && (
        <p className="muted labels-hint">Tap a name to remove a friend.</p>
      )}

      {pending && (
        <div className="notice" role="alert">
          {inUse ? (
            <>
              <p>
                <strong>{pending.name}</strong> is part of {usageParts.join(" and ")}.
                Edit or delete those first, so no money records are lost.
              </p>
              <div className="notice-actions">
                <button type="button" className="btn ghost" onClick={() => setPendingId(null)}>
                  Close
                </button>
              </div>
            </>
          ) : (
            <>
              <p>
                Remove <strong>{pending.name}</strong> from this trip?
              </p>
              <div className="notice-actions">
                <button
                  type="button"
                  className="btn danger"
                  disabled={removing}
                  onClick={() => handleRemove(pending)}
                >
                  {removing ? "Removing..." : "Remove"}
                </button>
                <button
                  type="button"
                  className="btn ghost"
                  disabled={removing}
                  onClick={() => setPendingId(null)}
                >
                  Keep
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}

export default ParticipantList;