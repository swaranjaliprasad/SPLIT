import { useRef, useState } from "react";
import { api } from "../api.js";
import IconButton from "./IconButton.jsx";
import { formatRupees, rupeesToPaise } from "../utils/money.js";
import "./ExpenseForm.css";

const TABS = [
  ["equal", "Equal"],
  ["subset", "Some friends"],
  ["itemized", "Itemized"],
];

// Gives every bill item its own number, so React can tell the items apart
let nextItemKey = 1;
function newItem() {
  return { key: nextItemKey++, name: "", price: "", gst: "", eaterIds: [] };
}

// Rupees typed by the user -> paise, and it must be more than zero
function positivePaise(text) {
  const paise = rupeesToPaise(text);
  if (paise <= 0) throw new Error("Amount must be above ₹0");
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
        aria-label={allSelected ? "Clear selection" : "Select all friends"}
        onClick={() =>
          onChange(allSelected ? [] : participants.map((person) => person.id))
        }
      >
        {allSelected ? "none" : "all"}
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

  // A lock that works instantly, even before React redraws.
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
  // Throws an Error with a short message if something is wrong.
  function buildExpense() {
    if (description.trim() === "") throw new Error("Add a description");
    if (paidBy === "") throw new Error("Choose who paid");

    const expense = {
      description: description.trim(),
      paidBy: Number(paidBy),
      splitType,
    };

    if (splitType === "itemized") {
      if (items.length === 0) throw new Error("Add at least one item");

      expense.items = items.map((item, index) => {
        try {
          if (item.name.trim() === "") throw new Error("add a name");

          const gst = item.gst.trim() === "" ? 0 : Number(item.gst);
          if (Number.isNaN(gst) || gst < 0 || gst > 100) {
            throw new Error("GST must be 0 to 100");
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
      if (selectedIds.length === 0) throw new Error("Pick at least one friend");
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
      setSaved(`Saved ${formatRupees(result.amount_paise)}`);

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
      <h2>Expense</h2>

      <div className="tabs" role="tablist">
        {TABS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={splitType === value}
            className={splitType === value ? "tab active" : "tab"}
            onClick={() => changeSplitType(value)}
          >
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit}>
        {/* the key makes this block slide in again when the tab changes */}
        <div className="tab-body" key={splitType}>
          <div className="field">
            <input
              type="text"
              placeholder="What for"
              aria-label="Description"
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                setSaved(""); // starting a new expense hides the last "Saved" message
              }}
              maxLength={100}
            />
          </div>

          <div className="field">
            <select
              aria-label="Paid by"
              value={paidBy}
              onChange={(event) => setPaidBy(event.target.value)}
            >
              <option value="">Paid by</option>
              {participants.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </select>
          </div>

          {splitType !== "itemized" && (
            <div className="field">
              <div className="money">
                <span>₹</span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  aria-label="Total amount in rupees"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                />
              </div>
            </div>
          )}

          {splitType === "subset" && (
            <div className="field">
              <PeoplePicker
                participants={participants}
                selectedIds={selectedIds}
                onChange={setSelectedIds}
              />
            </div>
          )}

          {splitType === "itemized" && (
            <>
              {items.map((item) => (
                <div className="item-card" key={item.key}>
                  <div className="item-grid">
                    <input
                      type="text"
                      placeholder="Item"
                      aria-label="Item name"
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
                        aria-label="Item price before GST, in rupees"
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
                      aria-label="GST percent"
                      value={item.gst}
                      onChange={(event) =>
                        updateItem(item.key, { gst: event.target.value })
                      }
                    />
                  </div>

                  <PeoplePicker
                    participants={participants}
                    selectedIds={item.eaterIds}
                    onChange={(ids) => updateItem(item.key, { eaterIds: ids })}
                  />

                  {items.length > 1 && (
                    <div className="item-remove">
                      <IconButton
                        icon="close"
                        label="Remove item"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeItem(item.key)}
                      />
                    </div>
                  )}
                </div>
              ))}

              <IconButton
                icon="plus"
                label="Add another item"
                caption="Item"
                variant="ghost"
                size="sm"
                onClick={() => setItems([...items, newItem()])}
              />
            </>
          )}
        </div>

        {error && <div className="error">{error}</div>}

        <div className="actions">
          {saved && <span className="success">{saved}</span>}
          <IconButton
            type="submit"
            icon="stamp"
            label="Save expense"
            caption="Save"
            disabled={saving}
          />
        </div>
      </form>
    </div>
  );
}

export default ExpenseForm;