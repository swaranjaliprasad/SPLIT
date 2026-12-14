import { useState } from "react";
import { api } from "../api.js";
import IconButton from "./IconButton.jsx";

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
      <h2>Friends</h2>

      <ul className="chips">
        {participants.map((person, index) => (
          <li className="chip" key={person.id} style={{ "--i": index }}>
            {person.name}
          </li>
        ))}
      </ul>

      <form className="form-row" onSubmit={handleAdd}>
        <input
          type="text"
          placeholder="Name"
          aria-label="Friend name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={50}
        />
        <IconButton
          type="submit"
          icon="addFriend"
          label="Add friend"
          caption="Add"
          disabled={saving || name.trim() === ""}
        />
      </form>

      {error && <div className="error">{error}</div>}
    </div>
  );
}

export default ParticipantList;