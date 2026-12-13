import { useState } from "react";
import { api } from "../api.js";
import {
  formatRupees,
  paiseToRupeesText,
  rupeesToPaise,
} from "../utils/money.js";
import { formatDate } from "../utils/dates.js";
import "./TripViews.css";

// One suggested payment, with a box to change the amount (for part payments)
function TransferRow({ tripId, transfer, onChanged }) {
  const [amountText, setAmountText] = useState(
    paiseToRupeesText(transfer.amount_paise)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handlePaid() {
    setError("");

    let paise;
    try {
      paise = rupeesToPaise(amountText);
      if (paise <= 0) throw new Error("Amount must be more than ₹0");
      if (paise > transfer.amount_paise) {
        throw new Error(
          `That is more than the ${formatRupees(transfer.amount_paise)} owed`
        );
      }
    } catch (err) {
      setError(err.message);
      return;
    }

    setSaving(true);
    try {
      await api.addSettlement(tripId, {
        fromParticipant: transfer.from_participant,
        toParticipant: transfer.to_participant,
        amountPaise: paise,
      });
      await onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="transfer-row">
      <div className="transfer-text">
        <strong>{transfer.from_name}</strong> pays{" "}
        <strong>{transfer.to_name}</strong>{" "}
        <strong>{formatRupees(transfer.amount_paise)}</strong>
      </div>

      <div className="transfer-controls">
        <div className="money">
          <span>₹</span>
          <input
            type="text"
            inputMode="decimal"
            value={amountText}
            onChange={(event) => setAmountText(event.target.value)}
            aria-label={`Amount ${transfer.from_name} is paying ${transfer.to_name}`}
          />
        </div>
        <button type="button" onClick={handlePaid} disabled={saving}>
          {saving ? "Saving..." : "Mark as paid"}
        </button>
      </div>

      {error && <div className="error">{error}</div>}
    </div>
  );
}

function SettlementPlan({ tripId, plan, settlements, hasExpenses, onChanged }) {
  const [error, setError] = useState("");

  async function handleUndo(settlement) {
    setError("");
    try {
      await api.deleteSettlement(tripId, settlement.id);
      await onChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="card">
      <h2>Settle up</h2>
      <p className="muted hint">
        These are the fewest payments that settle everyone. Paid back only part
        of it? Change the amount and mark it as paid.
      </p>

      {plan.transfers.length === 0 && (
        <p>
          {hasExpenses
            ? "Everyone is settled up."
            : "Add some expenses to see who owes whom."}
        </p>
      )}

      {plan.transfers.map((transfer) => (
        // The amount is part of the key, so the box resets after a part payment
        <TransferRow
          key={`${transfer.from_participant}-${transfer.to_participant}-${transfer.amount_paise}`}
          tripId={tripId}
          transfer={transfer}
          onChanged={onChanged}
        />
      ))}

      {error && <div className="error">{error}</div>}

      {settlements.length > 0 && (
        <>
          <h3>Repayments so far</h3>
          <ul className="repayment-list">
            {settlements.map((settlement) => (
              <li key={settlement.id}>
                <span>
                  {settlement.from_name} paid {settlement.to_name}{" "}
                  {formatRupees(settlement.amount_paise)}{" "}
                  <span className="muted">
                    · {formatDate(settlement.created_at)}
                  </span>
                </span>
                <button
                  type="button"
                  className="link-button"
                  onClick={() => handleUndo(settlement)}
                >
                  Undo
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export default SettlementPlan;