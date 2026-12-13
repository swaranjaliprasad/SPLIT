import { useRef, useState } from "react";
import { api } from "../api.js";
import { formatRupees, rupeesToPaise } from "../utils/money.js";
import "./ExpenseForm.css";

// Gives every bill item its own number, so React can tell the items apart
let nextItemKey = 1;
function newItem() {
  return { key: nextItemKey++, name: "", price: "", gst: "", eaterIds: [] };
}

// Rupees typed by the user -> paise, and it must be more than zero
function positivePaise(text) {
  const paise = rupeesToPaise(text);
  if (paise <= 0) throw new Error("Amount must be more than ₹0");
  return paise;
}

// A row of tick-able friend names. Used for "some friends" and for each bill item.
function PeoplePicker({ participants, selectedIds, onChange }) {
  function toggle(id) {
    onChange(
      selectedIds.includes(id)
        ? selectedIds.filter((existing) => existing !== id)
        : [...selectedIds, id]
    );
  }

  const allSelected = selectedIds.length === participants.length;

  return (
    <div>
      <ul className="picker-list">
        {participants.map((person) => {
          const picked = selectedIds.includes(person.id);
          return (
            <li key={person.id}>
              <label className={picked ? "pick picked" : "pick"}>
                <input
                  type="checkbox"
                  checked={picked}
                  onChange={() => toggle(person.id)}
                />
                {person.name}
              </label>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        className="link-button"
        onClick={() =>
          onChange(allSelected ? [] : participants.map((person) => person.id))
        }
      >
        {allSelected ? "Clear all" : "Select everyone"}
      </button>
    </div>
  );
}

function ExpenseForm({ tripId, participants, onAdded }) {
  const [description, setDescription] = useState("");
  const [paidBy, setPaidBy] = useState("");
  const [splitType, setSplitType] = useState("equal");
  const [amount, setAmount] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [items, setItems] = useState([newItem()]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  // A lock that works instantly, even before React redraws the button.
  // It stops a quick double-click from saving the same expense twice.
  const submitting = useRef(false);

  // Switching tabs starts a fresh expense, so old messages should disappear
  function changeSplitType(value) {
    setSplitType(value);
    setError("");
    setSaved("");
  }

  function updateItem(key, changes) {
    setItems(
      items.map((item) => (item.key === key ? { ...item, ...changes } : item))
    );
  }

  function removeItem(key) {
    setItems(items.filter((item) => item.key !== key));
  }

  // Checks what the user typed and builds the object the API expects.
  // Throws an Error with a friendly message if something is wrong.
  function buildExpense() {
    if (description.trim() === "") {
      throw new Error("Give the expense a name, like “Tawang Momos”");
    }
    if (paidBy === "") {
      throw new Error("Choose who paid");
    }

    const expense = {
      description: description.trim(),
      paidBy: Number(paidBy),
      splitType,
    };

    if (splitType === "itemized") {
      if (items.length === 0) throw new Error("Add at least one item");

      expense.items = items.map((item, index) => {
        try {
          if (item.name.trim() === "") throw new Error("give it a name");

          const gst = item.gst.trim() === "" ? 0 : Number(item.gst);
          if (Number.isNaN(gst) || gst < 0 || gst > 100) {
            throw new Error("GST must be between 0 and 100");
          }
          if (item.eaterIds.length === 0) throw new Error("pick who had it");

          return {
            name: item.name.trim(),
            pricePaise: rupeesToPaise(item.price),
            gstPercent: gst,
            eaterIds: item.eaterIds,
          };
        } catch (err) {
          throw new Error(`Item ${index + 1}: ${err.message}`);
        }
      });
      return expense;
    }

    // equal and "some friends" both need an amount
    expense.amountPaise = positivePaise(amount);

    if (splitType === "subset") {
      if (selectedIds.length === 0) {
        throw new Error("Pick who shared this expense");
      }
      expense.participantIds = selectedIds;
    }
    return expense;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting.current) return; // already saving, ignore the extra click
    setError("");
    setSaved("");

    let expense;
    try {
      expense = buildExpense();
    } catch (err) {
      setError(err.message);
      return;
    }

    submitting.current = true;
    setSaving(true);
    try {
      const result = await api.addExpense(tripId, expense);
      setSaved(`Saved “${result.description}” · ${formatRupees(result.amount_paise)}`);

      // Clear everything, including who paid, so nothing carries over
      setDescription("");
      setPaidBy("");
      setAmount("");
      setSelectedIds([]);
      setItems([newItem()]);

      await onAdded();
    } catch (err) {
      setError(err.message);
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="card">
      <h2>Add an expense</h2>

      <div className="segmented">
        {[
          ["equal", "Equal split"],
          ["subset", "Some friends"],
          ["itemized", "Itemized bill"],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={splitType === value ? "segment active" : "segment"}
            onClick={() => changeSplitType(value)}
          >
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="description">What was it for?</label>
          <input
            id="description"
            type="text"
            placeholder="e.g. Tawang Momos"
            value={description}
            onChange={(event) => {
              setDescription(event.target.value);
              setSaved(""); // starting a new expense hides the last "Saved" message
            }}
            maxLength={100}
          />
        </div>

        <div className="field">
          <label htmlFor="paidBy">Who paid?</label>
          <select
            id="paidBy"
            value={paidBy}
            onChange={(event) => setPaidBy(event.target.value)}
          >
            <option value="">Choose a friend</option>
            {participants.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </select>
        </div>

        {splitType !== "itemized" && (
          <div className="field">
            <label htmlFor="amount">Total amount</label>
            <div className="money">
              <span>₹</span>
              <input
                id="amount"
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
            </div>
          </div>
        )}

        {splitType === "equal" && (
          <p className="muted hint">
            Shared equally between all {participants.length} friends.
          </p>
        )}

        {splitType === "subset" && (
          <div className="field">
            <span className="field-label">Who shared it?</span>
            <PeoplePicker
              participants={participants}
              selectedIds={selectedIds}
              onChange={setSelectedIds}
            />
          </div>
        )}

        {splitType === "itemized" && (
          <>
            <p className="muted hint">
              Add each item from the bill with its price (before GST), its GST
              %, and who had it. Tax is added to each item and shared only among
              the people who had it. The total is worked out for you.
            </p>

            {items.map((item, index) => (
              <div className="item-card" key={item.key}>
                <div className="item-head">
                  <strong>Item {index + 1}</strong>
                  {items.length > 1 && (
                    <button
                      type="button"
                      className="link-button"
                      onClick={() => removeItem(item.key)}
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="item-grid">
                  <input
                    type="text"
                    placeholder="Item name, e.g. Thukpa"
                    value={item.name}
                    onChange={(event) =>
                      updateItem(item.key, { name: event.target.value })
                    }
                    maxLength={50}
                  />
                  <div className="money">
                    <span>₹</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="Price"
                      value={item.price}
                      onChange={(event) =>
                        updateItem(item.key, { price: event.target.value })
                      }
                    />
                  </div>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="GST %"
                    value={item.gst}
                    onChange={(event) =>
                      updateItem(item.key, { gst: event.target.value })
                    }
                  />
                </div>

                <span className="field-label">Who had it?</span>
                <PeoplePicker
                  participants={participants}
                  selectedIds={item.eaterIds}
                  onChange={(ids) => updateItem(item.key, { eaterIds: ids })}
                />
              </div>
            ))}

            <button
              type="button"
              className="secondary"
              onClick={() => setItems([...items, newItem()])}
            >
              + Add another item
            </button>
          </>
        )}

        {error && <div className="error">{error}</div>}
        {saved && <div className="success">{saved}</div>}

        <p>
          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save expense"}
          </button>
        </p>
      </form>
    </div>
  );
}

export default ExpenseForm;