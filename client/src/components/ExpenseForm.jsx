import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import Icon from "./Icons.jsx";
import IconButton from "./IconButton.jsx";
import PencilCheck from "./PencilCheck.jsx";
import {
  formatRupees,
  paiseToRupeesText,
  rupeesToPaise,
} from "../utils/money.js";
import "./ExpenseForm.css";

const TABS = [
  ["equal", "Equal", "group"],
  ["subset", "Some friends", "person"],
  ["itemized", "Itemized", "receipt"],
];

// Gives every bill item its own number, so React can tell the items apart
let nextItemKey = 1;
function newItem() {
  return { key: nextItemKey++, name: "", price: "", gst: "", eaterIds: [] };
}

// What the form starts with: empty for a new expense, or the saved values when editing
function startingFields(expense) {
  if (!expense) {
    return {
      description: "",
      paidBy: "",
      splitType: "equal",
      amount: "",
      selectedIds: [],
      items: [newItem()],
    };
  }

  const itemized = expense.split_type === "itemized";
  return {
    description: expense.description,
    paidBy: String(expense.paid_by),
    splitType: expense.split_type,
    amount: itemized ? "" : paiseToRupeesText(expense.amount_paise),
    selectedIds:
      expense.split_type === "subset"
        ? expense.shares.map((share) => share.participant_id)
        : [],
    items:
      itemized && expense.items.length > 0
        ? expense.items.map((item) => ({
            key: nextItemKey++,
            name: item.name,
            price: paiseToRupeesText(item.price_paise),
            gst: item.gst_percent === 0 ? "" : String(item.gst_percent),
            eaterIds: item.eater_ids,
          }))
        : [newItem()],
  };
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

// editing:      the saved expense being edited, or null for a new one
// notice:       a message to show when the form opens (used after an edit is saved)
// onChanged:    reloads the trip's data after anything is saved
// onFinishEdit: called after an edit is saved. onCancelEdit: called when the user gives up.
function ExpenseForm({
  tripId,
  participants,
  editing,
  notice,
  onChanged,
  onFinishEdit,
  onCancelEdit,
}) {
  // The page remounts this form whenever editing starts or ends (see the key in TripPage),
  // so these initial values are always right for the current mode.
  const [start] = useState(() => startingFields(editing));

  const [description, setDescription] = useState(start.description);
  const [paidBy, setPaidBy] = useState(start.paidBy);
  const [splitType, setSplitType] = useState(start.splitType);
  const [amount, setAmount] = useState(start.amount);
  const [selectedIds, setSelectedIds] = useState(start.selectedIds);
  const [items, setItems] = useState(start.items);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(editing ? "" : notice || "");

  // A lock that works instantly, even before React redraws.
  // It stops a quick double-click from saving the same expense twice.
  const submitting = useRef(false);
  const sheetRef = useRef(null);

  // When editing starts, bring the form into view
  useEffect(() => {
    if (editing && sheetRef.current) {
      sheetRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    // only when the form first appears
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switching tabs: old messages disappear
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
      // Nothing is cleared until the server confirms. If this throws, the form keeps
      // everything the user typed, so they can fix it or press Save again.
      if (editing) {
        await api.updateExpense(tripId, editing.id, expense);
        await onChanged();
        onFinishEdit("Expense updated");
        return;
      }

      const result = await api.addExpense(tripId, expense);
      setSaved(`Saved ${formatRupees(result.amount_paise)}`);

      // Saved. Start the next one completely empty, including who paid.
      setDescription("");
      setPaidBy("");
      setAmount("");
      setSelectedIds([]);
      setItems([newItem()]);

      await onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  const saveCaption = saving ? "Saving..." : editing ? "Save changes" : "Save";

  return (
    <section className="sheet drop-in" ref={sheetRef}>
      <div className="sheet-top">
        <div className="sheet-title-row">
          <h2 className="section-title">{editing ? "Edit expense" : "Expense"}</h2>
          {editing && (
            <button
              type="button"
              className="btn ghost"
              disabled={saving}
              onClick={onCancelEdit}
            >
              Cancel
            </button>
          )}
        </div>

        <div className="tabs" role="tablist" aria-label="How to split">
          {TABS.map(([value, label, icon]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={splitType === value}
              className={splitType === value ? "tab active" : "tab"}
              onClick={() => changeSplitType(value)}
            >
              <Icon name={icon} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* autoComplete="off" stops the browser from suggesting what was typed last time */}
      <form className="sheet-body" onSubmit={handleSubmit} autoComplete="off">
        {/* the key makes this block slide in again when the tab changes */}
        <div className="tab-body" key={splitType}>
          <div className="field">
            <label className="label" htmlFor="expense-description">
              Description
            </label>
            <input
              id="expense-description"
              type="text"
              autoComplete="off"
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                setSaved(""); // starting a new expense hides the last "Saved" message
              }}
              maxLength={100}
            />
          </div>

          <div className={splitType === "itemized" ? "field-row single" : "field-row"}>
            <div className="field">
              <label className="label" htmlFor="expense-paid">
                Paid by
              </label>
              <select
                id="expense-paid"
                autoComplete="off"
                value={paidBy}
                onChange={(event) => setPaidBy(event.target.value)}
              >
                <option value="">Choose</option>
                {participants.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
            </div>

            {splitType !== "itemized" && (
              <div className="field">
                <label className="label" htmlFor="expense-amount">
                  Amount
                </label>
                <div className="money">
                  <span>₹</span>
                  <input
                    id="expense-amount"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="0.00"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                  />
                </div>
              </div>
            )}
          </div>

          {splitType === "subset" && (
            <div className="field">
              <span className="label">Split between</span>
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
                      autoComplete="off"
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
                        autoComplete="off"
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
                      autoComplete="off"
                      value={item.gst}
                      onChange={(event) =>
                        updateItem(item.key, { gst: event.target.value })
                      }
                    />
                  </div>

                  <span className="label">Shared by</span>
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
                        variant="quiet"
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
                caption="Add item"
                variant="link"
                onClick={() => setItems([...items, newItem()])}
              />
            </>
          )}
        </div>

        {error && <div className="error">{error}</div>}

        <div className="form-footer">
          <div aria-live="polite">
            {saved && <PencilCheck>{saved}</PencilCheck>}
          </div>
          <IconButton
            type="submit"
            icon="stamp"
            label={editing ? "Save changes" : "Save expense"}
            caption={saveCaption}
            loading={saving}
          />
        </div>
      </form>
    </section>
  );
}

export default ExpenseForm;