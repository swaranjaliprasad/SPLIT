import { useState } from "react";
import { api } from "../api.js";
import Collapse from "./Collapse.jsx";
import IconButton from "./IconButton.jsx";
import { formatRupees } from "../utils/money.js";
import { formatDate } from "../utils/dates.js";
import "./TripViews.css";

const TYPE_LABELS = {
  equal: "Equal split",
  subset: "Some friends",
  itemized: "Itemized",
};

// onEdit(expense) is called when the Edit link is pressed
function ExpenseHistory({ tripId, expenses, onChanged, onEdit }) {
  const [openId, setOpenId] = useState(null); // which expense is expanded
  const [confirmId, setConfirmId] = useState(null); // which expense is asking "Delete?"
  const [deletingId, setDeletingId] = useState(null); // which expense is being deleted right now
  const [error, setError] = useState("");

  async function handleDelete(expense) {
    setError("");
    setDeletingId(expense.id);
    try {
      await api.deleteExpense(tripId, expense.id);
      setConfirmId(null);
      await onChanged(); // balances and the settle-up plan are recalculated from what remains
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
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
          const isConfirming = confirmId === expense.id;
          const isDeleting = deletingId === expense.id;

          return (
            <li className="expense-item" key={expense.id}>
              <button
                type="button"
                className="expense-head"
                aria-expanded={isOpen}
                onClick={() => {
                  setOpenId(isOpen ? null : expense.id);
                  setConfirmId(null);
                }}
              >
                <span>
                  <span className="expense-title">{expense.description}</span>
                  <span className="muted block">
                    {expense.paid_by_name} paid · {TYPE_LABELS[expense.split_type]} ·{" "}
                    {formatDate(expense.created_at)}
                  </span>
                </span>
                <span className="expense-amount num">
                  {formatRupees(expense.amount_paise)}
                </span>
              </button>

              <Collapse open={isOpen}>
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
                            <span className="num">{formatRupees(item.price_paise)}</span>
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
                        <span className="num">{formatRupees(share.share_paise)}</span>
                      </li>
                    ))}
                  </ul>

                  {isConfirming ? (
                    <div className="expense-confirm">
                      <span>Delete this expense? Balances will change.</span>
                      <div className="notice-actions">
                        <button
                          type="button"
                          className="btn danger"
                          disabled={isDeleting}
                          onClick={() => handleDelete(expense)}
                        >
                          {isDeleting ? "Deleting..." : "Delete"}
                        </button>
                        <button
                          type="button"
                          className="btn ghost"
                          disabled={isDeleting}
                          onClick={() => setConfirmId(null)}
                        >
                          Keep
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="expense-actions">
                      {onEdit && (
                        <IconButton
                          icon="pencil"
                          label="Edit expense"
                          caption="Edit"
                          variant="link"
                          onClick={() => onEdit(expense)}
                        />
                      )}
                      <IconButton
                        icon="trash"
                        label="Delete expense"
                        variant="quiet"
                        danger
                        onClick={() => setConfirmId(expense.id)}
                      />
                    </div>
                  )}
                </div>
              </Collapse>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default ExpenseHistory;