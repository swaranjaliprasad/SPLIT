import { useEffect, useState } from "react";
import { api } from "../api.js";
import Doodle from "./Doodle.jsx";
import IconButton from "./IconButton.jsx";
import PencilCheck from "./PencilCheck.jsx";
import {
  formatRupees,
  paiseToRupeesText,
  rupeesToPaise,
} from "../utils/money.js";
import { formatDate } from "../utils/dates.js";
import "./TripViews.css";

// One payment that still has to happen, with a box to change the amount (for part payments)
function TransferRow({ tripId, transfer, onChanged, onRecorded }) {
  const [amountText, setAmountText] = useState(
    paiseToRupeesText(transfer.amount_paise)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handlePaid() {
    if (saving) return;
    setError("");

    let paise;
    try {
      paise = rupeesToPaise(amountText);
      if (paise <= 0) throw new Error("Amount must be above ₹0");
      if (paise > transfer.amount_paise) {
        throw new Error(`That is more than the ${formatRupees(transfer.amount_paise)} owed`);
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
      onRecorded(); // the pencil check appears next to the heading
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <li className="txn pending">
      <div>
        <div className="txn-names">
          <strong>{transfer.from_name}</strong>
          <span className="sr-only"> pays </span>
          <span className="arrow" aria-hidden="true">→</span>
          <strong>{transfer.to_name}</strong>
        </div>
        <span className="label">
          Due <span className="num">{formatRupees(transfer.amount_paise)}</span>
        </span>
      </div>

      <div className="txn-controls">
        <div className="money">
          <span>₹</span>
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={amountText}
            onChange={(event) => setAmountText(event.target.value)}
            aria-label={`Amount ${transfer.from_name} is paying ${transfer.to_name}, in rupees`}
          />
        </div>
        <IconButton
          variant="stamp"
          icon="seal"
          label="Mark as paid"
          caption={saving ? "Saving..." : "Paid"}
          loading={saving}
          onClick={handlePaid}
        />
      </div>

      {error && <div className="error txn-error">{error}</div>}
    </li>
  );
}

function SettlementPlan({ tripId, plan, settlements, hasExpenses, onChanged }) {
  const [error, setError] = useState("");
  const [undoingId, setUndoingId] = useState(null);
  const [flash, setFlash] = useState(""); // the pencil check after a repayment is recorded

  // The pencil check fades away by itself a moment after a real success
  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(""), 2500);
    return () => clearTimeout(timer);
  }, [flash]);

  async function handleUndo(settlement) {
    if (undoingId !== null) return;
    setError("");
    setUndoingId(settlement.id);
    try {
      await api.deleteSettlement(tripId, settlement.id);
      await onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setUndoingId(null);
    }
  }

  return (
    <section className="ticket drop-in">
      <div className="ticket-head">
        <h2 className="section-title squiggle">Settle up</h2>
        {flash && <PencilCheck>{flash}</PencilCheck>}
      </div>

      {/* only this part scrolls, and only when the list is taller than the limit */}
      <div className="ticket-scroll" tabIndex={0} role="region" aria-label="Payments">
        {plan.transfers.length === 0 && (
          <p className="muted empty-note">
            {hasExpenses ? (
              <>
                <Doodle name="star" />
                Everyone is settled.
              </>
            ) : (
              "Nothing to settle yet."
            )}
          </p>
        )}

        {plan.transfers.length > 0 && (
          <ul className="txn-list">
            {plan.transfers.map((transfer) => (
              // The amount is part of the key, so the box resets after a part payment
              <TransferRow
                key={`${transfer.from_participant}-${transfer.to_participant}-${transfer.amount_paise}`}
                tripId={tripId}
                transfer={transfer}
                onChanged={onChanged}
                onRecorded={() => setFlash("Recorded")}
              />
            ))}
          </ul>
        )}

        {error && <div className="error">{error}</div>}

        {settlements.length > 0 && (
          <>
            <h3 className="sub-title">Paid</h3>
            <ul className="txn-list">
              {settlements.map((settlement) => (
                <li className="txn done" key={settlement.id}>
                  <div>
                    <div className="txn-names">
                      <strong>{settlement.from_name}</strong>
                      <span className="sr-only"> paid </span>
                      <span className="arrow" aria-hidden="true">→</span>
                      <strong>{settlement.to_name}</strong>
                    </div>
                    <span className="label">{formatDate(settlement.created_at)}</span>
                  </div>
                  <div className="txn-controls">
                    <span className="num txn-amount">
                      {formatRupees(settlement.amount_paise)}
                    </span>
                    <span className="paid-label">Paid</span>
                    <IconButton
                      icon="undo"
                      label="Undo repayment"
                      variant="quiet"
                      loading={undoingId === settlement.id}
                      disabled={undoingId !== null}
                      onClick={() => handleUndo(settlement)}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

export default SettlementPlan;