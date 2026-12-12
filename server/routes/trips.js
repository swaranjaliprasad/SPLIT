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

// POST /trips  body: { "name": "Arunachal Trip" }
router.post("/", async (req, res) => {
  try {
    const name = cleanName(req.body.name);
    if (!name) {
      return res.status(400).json({ error: "Trip name is required (1 to 50 characters)" });
    }

    const result = await pool.query(
      "INSERT INTO trips (name) VALUES ($1) RETURNING id, name, created_at",
      [name]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong on the server" });
  }
});

// GET /trips  -> all trips, newest first, with a friend count
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT t.id, t.name, t.created_at, COUNT(p.id)::int AS participant_count
       FROM trips t
       LEFT JOIN participants p ON p.trip_id = t.id
       GROUP BY t.id
       ORDER BY t.created_at DESC`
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

module.exports = router;