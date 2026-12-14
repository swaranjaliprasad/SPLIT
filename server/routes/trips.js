const express = require("express");
const pool = require("../db");

const router = express.Router();

// Turns "5" into 5. Returns null if it's not a positive whole number.
function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Trims a name. Returns null if it's empty, too long, or not text.
function cleanName(value) {
  if (typeof value !== "string") return null;
  const name = value.trim();
  return name.length > 0 && name.length <= 50 ? name : null;
}

function plural(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

// POST /trips  body: { "name": "Arunachal Trip" }
router.post("/", async (req, res) => {
  try {
    const name = cleanName(req.body.name);
    if (!name) {
      return res.status(400).json({ error: "Trip name is required (1 to 50 characters)" });
    }

    const result = await pool.query(
      `INSERT INTO trips (name, owner_token)
       VALUES ($1, $2)
       RETURNING id, name, created_at`,
      [name, req.ownerToken]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong on the server" });
  }
});

// GET /trips  -> only this browser's trips, newest first, with a friend count
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT t.id, t.name, t.created_at, COUNT(p.id)::int AS participant_count
       FROM trips t
       LEFT JOIN participants p ON p.trip_id = t.id
       WHERE t.owner_token = $1
       GROUP BY t.id
       ORDER BY t.created_at DESC`,
      [req.ownerToken]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong on the server" });
  }
});

// GET /trips/:id  -> one trip with its friends
router.get("/:id", async (req, res) => {
  try {
    const tripId = parseId(req.params.id);
    if (!tripId) return res.status(400).json({ error: "Invalid trip id" });

    const trip = await pool.query(
      "SELECT id, name, created_at FROM trips WHERE id = $1",
      [tripId]
    );
    if (trip.rows.length === 0) {
      return res.status(404).json({ error: "Trip not found" });
    }

    const participants = await pool.query(
      "SELECT id, name FROM participants WHERE trip_id = $1 ORDER BY id",
      [tripId]
    );

    res.json({ ...trip.rows[0], participants: participants.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong on the server" });
  }
});

// DELETE /trips/:id  -> deletes the trip with its friends, expenses and repayments
// (the database removes the dependent rows automatically: ON DELETE CASCADE)
router.delete("/:id", async (req, res) => {
  try {
    const tripId = parseId(req.params.id);
    if (!tripId) return res.status(400).json({ error: "Invalid trip id" });

    const result = await pool.query(
      "DELETE FROM trips WHERE id = $1 AND owner_token = $2 RETURNING id",
      [tripId, req.ownerToken]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Trip not found" });
    }

    res.json({ deleted: true, id: tripId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong on the server" });
  }
});

// POST /trips/:id/participants  body: { "name": "Aarav" }
router.post("/:id/participants", async (req, res) => {
  try {
    const tripId = parseId(req.params.id);
    if (!tripId) return res.status(400).json({ error: "Invalid trip id" });

    const name = cleanName(req.body.name);
    if (!name) {
      return res.status(400).json({ error: "Friend name is required (1 to 50 characters)" });
    }

    const trip = await pool.query("SELECT id FROM trips WHERE id = $1", [tripId]);
    if (trip.rows.length === 0) {
      return res.status(404).json({ error: "Trip not found" });
    }

    const result = await pool.query(
      "INSERT INTO participants (trip_id, name) VALUES ($1, $2) RETURNING id, trip_id, name",
      [tripId, name]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    // 23505 = our UNIQUE (trip_id, name) rule was broken
    if (err.code === "23505") {
      return res.status(409).json({ error: "A friend with this name is already on the trip" });
    }
    console.error(err);
    res.status(500).json({ error: "Something went wrong on the server" });
  }
});

// DELETE /trips/:id/participants/:participantId
// A friend who appears in any expense or repayment is never removed. The database would
// cascade and silently delete those records, so we refuse and explain instead.
router.delete("/:id/participants/:participantId", async (req, res) => {
  try {
    const tripId = parseId(req.params.id);
    const participantId = parseId(req.params.participantId);
    if (!tripId || !participantId) return res.status(400).json({ error: "Invalid id" });

    const person = await pool.query(
      "SELECT id, name FROM participants WHERE id = $1 AND trip_id = $2",
      [participantId, tripId]
    );
    if (person.rows.length === 0) {
      return res.status(404).json({ error: "Friend not found on this trip" });
    }
    const { name } = person.rows[0];

    // How many expenses and repayments involve this friend?
    const usage = await pool.query(
      `SELECT
         (SELECT COUNT(*) FROM expenses
            WHERE paid_by = $1
               OR id IN (SELECT expense_id FROM expense_shares WHERE participant_id = $1))::int AS expenses,
         (SELECT COUNT(*) FROM settlements
            WHERE from_participant = $1 OR to_participant = $1)::int AS repayments`,
      [participantId]
    );
    const { expenses, repayments } = usage.rows[0];

    if (expenses > 0 || repayments > 0) {
      const parts = [];
      if (expenses > 0) parts.push(plural(expenses, "expense"));
      if (repayments > 0) parts.push(plural(repayments, "repayment"));
      return res.status(409).json({
        error: `${name} is part of ${parts.join(" and ")}. Edit or delete those first, so no money records are lost.`,
      });
    }

    // The conditions are repeated in the delete itself, so even if an expense was added
    // a moment ago, a friend with records can never be removed by mistake.
    const removed = await pool.query(
      `DELETE FROM participants p
       WHERE p.id = $1 AND p.trip_id = $2
         AND NOT EXISTS (SELECT 1 FROM expenses WHERE paid_by = p.id)
         AND NOT EXISTS (SELECT 1 FROM expense_shares WHERE participant_id = p.id)
         AND NOT EXISTS (SELECT 1 FROM settlements
                         WHERE from_participant = p.id OR to_participant = p.id)
       RETURNING p.id`,
      [participantId, tripId]
    );
    if (removed.rows.length === 0) {
      return res.status(409).json({ error: `${name} was just added to an expense, so they were not removed.` });
    }

    res.json({ deleted: true, id: participantId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong on the server" });
  }
});

module.exports = router;