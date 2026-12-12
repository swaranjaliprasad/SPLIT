import { useState } from "react";
import { api } from "../api.js";

function ParticipantList({ tripId, participants, onAdded }) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleAdd(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.addParticipant(tripId, name);
      setName("");
      await onAdded(); // tell the trip page to reload the friends
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card">
      <h2>Friends on this trip</h2>

      {participants.length === 0 && (
        <p className="muted">Add everyone who is on the trip.</p>
      )}
      <ul className="chips">
        {participants.map((person) => (
          <li className="chip" key={person.id}>
            {person.name}
          </li>
        ))}
      </ul>

      <form className="form-row" onSubmit={handleAdd}>
        <input
          type="text"
          placeholder="Friend's name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={50}
        />
        <button type="submit" disabled={saving || name.trim() === ""}>
          {saving ? "Adding..." : "Add friend"}
        </button>
      </form>
      {error && <div className="error">{error}</div>}
    </div>
  );
}

export default ParticipantList;