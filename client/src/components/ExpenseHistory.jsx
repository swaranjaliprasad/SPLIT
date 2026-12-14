import { useEffect, useState } from "react";
import { api } from "../api.js";
import IconButton from "./IconButton.jsx";
import { formatRupees } from "../utils/money.js";
import { formatDate } from "../utils/dates.js";
import "./TripViews.css";

const TYPE_LABELS = {
  equal: "Equal split",
  subset: "Some friends",
  itemized: "Itemized",
};

function ExpenseHistory({ tripId, expenses, onChanged }) {
  const [openId, setOpenId] = useState(null); // which expense is expanded
  const [confirmId, setConfirmId] = useState(null); // which expense is waiting for a second press
  const [error, setError] = useState("");

  // If nobody presses the trash icon again, forget the first press after 3 seconds
  useEffect(() => {
    if (confirmId === null) return;
    const timer = setTimeout(() => setConfirmId(null), 3000);
    return () => clearTimeout(timer);
  }, [confirmId]);

  async function handleDelete(expense) {
    if (confirmId !== expense.id) {
      setConfirmId(expense.id); // first press: ask "Sure?"
      return;
    }

    setConfirmId(null);
    setError("");
    try {
      await api.deleteExpense(tripId, expense.id);
      await onChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      {error && <div className="error">{error}</div>}
      {expenses.length === 0 && (
        <p className="muted">No expenses on this trip yet.</p>
      )}

      <ul className="expense-list">
        {expenses.map((expense) => {
          const isOpen = openId === expense.id;
          return (
            <li className="expense-item" key={expense.id}>
              <button
                type="button"
                className="expense-head"
                aria-expanded={isOpen}
                onClick={() => setOpenId(isOpen ? null : expense.id)}
              >
                <span>
                  <span className="expense-title">{expense.description}</span>
                  <span className="muted block">
                    {expense.paid_by_name} paid · {TYPE_LABELS[expense.split_type]} ·{" "}
                    {formatDate(expense.created_at)}
                  </span>
                </span>
                <span className="expense-amount">
                  {formatRupees(expense.amount_paise)}
                </span>
              </button>

              {isOpen && (
                <div className="expense-body">
                  {expense.items.length > 0 && (
                    <>
                      <h3>Items</h3>
                      <ul className="item-list">
                        {expense.items.map((item, index) => (
                          <li key={index}>
                            <span>
                              {item.name} · {item.gst_percent}% GST
                            </span>
                            <span>{formatRupees(item.price_paise)}</span>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}

                  <h3>Shares</h3>
                  <ul className="share-list">
                    {expense.shares.map((share) => (
                      <li key={share.participant_id}>
                        <span>{share.name}</span>
                        <span>{formatRupees(share.share_paise)}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="expense-actions">
                    <IconButton
                      icon="trash"
                      label="Delete expense"
                      caption={confirmId === expense.id ? "Sure?" : undefined}
                      variant="danger"
                      size="sm"
                      onClick={() => handleDelete(expense)}
                    />
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default ExpenseHistory;