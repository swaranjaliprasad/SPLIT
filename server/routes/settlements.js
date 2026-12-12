const express = require("express");
const pool = require("../db");
const { computeBalances, minimizeTransfers } = require("../utils/splitMath");
const { formatRupees } = require("../utils/money");

const router = express.Router();

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Loads everything for a trip and works out the balances using our tested math.
// Returns null if the trip doesn't exist.
async function loadTripState(tripId) {
  const trip = await pool.query("SELECT id FROM trips WHERE id = $1", [tripId]);
  if (trip.rows.length === 0) return null;

  const participants = await pool.query(
    "SELECT id, name FROM participants WHERE trip_id = $1 ORDER BY id",
    [tripId]
  );
  const expenses = await pool.query(
    "SELECT id, paid_by, amount_paise FROM expenses WHERE trip_id = $1 ORDER BY id",
    [tripId]
  );
  const shares = await pool.query(
    `SELECT es.expense_id, es.participant_id, es.share_paise
     FROM expense_shares es
     JOIN expenses e ON e.id = es.expense_id
     WHERE e.trip_id = $1`,
    [tripId]
  );
  const settlements = await pool.query(
    `SELECT from_participant, to_participant, amount_paise
     FROM settlements WHERE trip_id = $1`,
    [tripId]
  );

  // Reshape the database rows into the format computeBalances expects
  const expenseList = expenses.rows.map((expense) => ({
    paidBy: expense.paid_by,
    amountPaise: expense.amount_paise,
    shares: shares.rows
      .filter((s) => s.expense_id === expense.id)
      .map((s) => ({ participantId: s.participant_id, sharePaise: s.share_paise })),
  }));

  const settlementList = settlements.rows.map((s) => ({
    from: s.from_participant,
    to: s.to_participant,
    amountPaise: s.amount_paise,
  }));

  const balances = computeBalances(
    participants.rows.map((p) => p.id),
    expenseList,
    settlementList
  );

  const names = new Map(participants.rows.map((p) => [p.id, p.name]));
  const totalPaise = expenses.rows.reduce((sum, e) => sum + e.amount_paise, 0);

  return { balances, names, totalPaise };
}

// GET /trips/:tripId/balances  -> the dashboard data
router.get("/:tripId/balances", async (req, res) => {
  try {
    const tripId = parseId(req.params.tripId);
    if (!tripId) return res.status(400).json({ error: "Invalid trip id" });

    const state = await loadTripState(tripId);
    if (!state) return res.status(404).json({ error: "Trip not found" });

    res.json({
      trip_id: tripId,
      total_paise: state.totalPaise,
      balances: state.balances.map((b) => ({
        participant_id: b.participantId,
        name: state.names.get(b.participantId),
        paid_paise: b.paidPaise,
        share_paise: b.sharePaise,
        net_paise: b.netPaise, // positive: gets money back, negative: owes money
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong on the server" });
  }
});

// GET /trips/:tripId/settlements/plan  -> fewest transfers to settle up
router.get("/:tripId/settlements/plan", async (req, res) => {
  try {
    const tripId = parseId(req.params.tripId);
    if (!tripId) return res.status(400).json({ error: "Invalid trip id" });

    const state = await loadTripState(tripId);
    if (!state) return res.status(404).json({ error: "Trip not found" });

    const transfers = minimizeTransfers(state.balances).map((t) => ({
      from_participant: t.from,
      from_name: state.names.get(t.from),
      to_participant: t.to,
      to_name: state.names.get(t.to),
      amount_paise: t.amountPaise,
    }));

    res.json({ trip_id: tripId, transfers });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong on the server" });
  }
});

// POST /trips/:tripId/settlements
// body: { "fromParticipant": 8, "toParticipant": 7, "amountPaise": 30000 }
router.post("/:tripId/settlements", async (req, res) => {
  try {
    const tripId = parseId(req.params.tripId);
    if (!tripId) return res.status(400).json({ error: "Invalid trip id" });

    const { fromParticipant, toParticipant, amountPaise } = req.body;

    if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
      return res.status(400).json({ error: "amountPaise must be a whole number of paise, greater than 0" });
    }
    if (fromParticipant === toParticipant) {
      return res.status(400).json({ error: "Someone cannot pay themselves" });
    }

    const state = await loadTripState(tripId);
    if (!state) return res.status(404).json({ error: "Trip not found" });

    const from = state.balances.find((b) => b.participantId === fromParticipant);
    const to = state.balances.find((b) => b.participantId === toParticipant);
    if (!from || !to) {
      return res.status(400).json({ error: "Both people must be friends on this trip" });
    }

    const fromName = state.names.get(from.participantId);
    const toName = state.names.get(to.participantId);

    if (from.netPaise >= 0) {
      return res.status(400).json({ error: `${fromName} does not owe anything right now` });
    }
    if (to.netPaise <= 0) {
      return res.status(400).json({ error: `${toName} is not owed anything right now` });
    }
    if (amountPaise > -from.netPaise) {
      return res.status(400).json({
        error: `${fromName} only owes ${formatRupees(-from.netPaise)} right now`,
      });
    }
    if (amountPaise > to.netPaise) {
      return res.status(400).json({
        error: `${toName} is only owed ${formatRupees(to.netPaise)} right now`,
      });
    }

    const result = await pool.query(
      `INSERT INTO settlements (trip_id, from_participant, to_participant, amount_paise)
       VALUES ($1, $2, $3, $4)
       RETURNING id, trip_id, from_participant, to_participant, amount_paise, created_at`,
      [tripId, fromParticipant, toParticipant, amountPaise]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong on the server" });
  }
});

// GET /trips/:tripId/settlements  -> recorded repayments, newest first
router.get("/:tripId/settlements", async (req, res) => {
  try {
    const tripId = parseId(req.params.tripId);
    if (!tripId) return res.status(400).json({ error: "Invalid trip id" });

    const trip = await pool.query("SELECT id FROM trips WHERE id = $1", [tripId]);
    if (trip.rows.length === 0) {
      return res.status(404).json({ error: "Trip not found" });
    }

    const result = await pool.query(
      `SELECT s.id, s.from_participant, f.name AS from_name,
              s.to_participant, t.name AS to_name,
              s.amount_paise, s.created_at
       FROM settlements s
       JOIN participants f ON f.id = s.from_participant
       JOIN participants t ON t.id = s.to_participant
       WHERE s.trip_id = $1
       ORDER BY s.created_at DESC, s.id DESC`,
      [tripId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong on the server" });
  }
});

// DELETE /trips/:tripId/settlements/:settlementId  -> undo a repayment
router.delete("/:tripId/settlements/:settlementId", async (req, res) => {
  try {
    const tripId = parseId(req.params.tripId);
    const settlementId = parseId(req.params.settlementId);
    if (!tripId || !settlementId) {
      return res.status(400).json({ error: "Invalid id" });
    }

    const result = await pool.query(
      "DELETE FROM settlements WHERE id = $1 AND trip_id = $2 RETURNING id",
      [settlementId, tripId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Repayment not found on this trip" });
    }

    res.json({ deleted: true, id: settlementId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong on the server" });
  }
});

module.exports = router;