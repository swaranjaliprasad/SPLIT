const express = require("express");
const pool = require("../db");
const { splitEqual, splitItemized } = require("../utils/splitMath");

const router = express.Router();

// Used to send a 400 (bad input) from deep inside our code
class InputError extends Error {}

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function cleanText(value, maxLength) {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text.length > 0 && text.length <= maxLength ? text : null;
}

function hasDuplicates(ids) {
  return new Set(ids).size !== ids.length;
}

// Checks a list of friend ids: non-empty, no repeats, all on this trip
function checkIdList(ids, memberIds, label) {
  if (!Array.isArray(ids) || ids.length === 0) {
    throw new InputError(`${label} must be a non-empty list of friend ids`);
  }
  if (hasDuplicates(ids)) {
    throw new InputError(`${label} must not contain the same friend twice`);
  }
  if (!ids.every((id) => memberIds.has(id))) {
    throw new InputError(`${label} contains someone who is not on this trip`);
  }
}

// Validates the request and works out every person's share.
// Returns everything we need to save. Throws InputError if the input is bad.
function buildExpense(body, memberIds) {
  const description = cleanText(body.description, 100);
  if (!description) {
    throw new InputError("Description is required (1 to 100 characters)");
  }
  if (!memberIds.has(body.paidBy)) {
    throw new InputError("paidBy must be the id of a friend on this trip");
  }

  const { splitType } = body;

  if (splitType === "equal" || splitType === "subset") {
    if (!Number.isInteger(body.amountPaise) || body.amountPaise <= 0) {
      throw new InputError("amountPaise must be a whole number of paise, greater than 0");
    }

    let participantIds = [...memberIds]; // equal: everyone on the trip
    if (splitType === "subset") {
      checkIdList(body.participantIds, memberIds, "participantIds");
      participantIds = body.participantIds;
    }

    return {
      description,
      paidBy: body.paidBy,
      splitType,
      amountPaise: body.amountPaise,
      shares: splitEqual(body.amountPaise, participantIds),
      items: [],
    };
  }

  if (splitType === "itemized") {
    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 50) {
      throw new InputError("items must be a list of 1 to 50 items");
    }

    const items = body.items.map((item, index) => {
      const label = `Item ${index + 1}`;
      const name = cleanText(item.name, 50);
      const gst = item.gstPercent === undefined ? 0 : item.gstPercent;

      if (!name) throw new InputError(`${label}: name is required`);
      if (!Number.isInteger(item.pricePaise) || item.pricePaise < 0) {
        throw new InputError(`${label}: pricePaise must be a whole number, 0 or more`);
      }
      if (typeof gst !== "number" || gst < 0 || gst > 100) {
        throw new InputError(`${label}: gstPercent must be between 0 and 100`);
      }
      checkIdList(item.eaterIds, memberIds, `${label}: eaterIds`);

      return {
        name,
        pricePaise: item.pricePaise,
        gstPercent: Math.round(gst * 100) / 100,
        eaterIds: item.eaterIds,
      };
    });

    // The bill total is calculated by the server, never trusted from the client
    const { shares, billTotalPaise } = splitItemized(items);
    if (billTotalPaise <= 0) {
      throw new InputError("The bill total must be greater than 0");
    }

    return {
      description,
      paidBy: body.paidBy,
      splitType,
      amountPaise: billTotalPaise,
      shares,
      items,
    };
  }

  throw new InputError('splitType must be "equal", "subset" or "itemized"');
}

// POST /trips/:tripId/expenses
router.post("/:tripId/expenses", async (req, res) => {
  const tripId = parseId(req.params.tripId);
  if (!tripId) return res.status(400).json({ error: "Invalid trip id" });

  let client;
  try {
    const trip = await pool.query("SELECT id FROM trips WHERE id = $1", [tripId]);
    if (trip.rows.length === 0) {
      return res.status(404).json({ error: "Trip not found" });
    }

    const members = await pool.query(
      "SELECT id FROM participants WHERE trip_id = $1",
      [tripId]
    );
    const memberIds = new Set(members.rows.map((row) => row.id));

    // Validates and calculates the shares (may throw InputError)
    const expense = buildExpense(req.body, memberIds);

    // Save everything as one all-or-nothing transaction
    client = await pool.connect();
    await client.query("BEGIN");

    const inserted = await client.query(
      `INSERT INTO expenses (trip_id, description, paid_by, amount_paise, split_type)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, created_at`,
      [tripId, expense.description, expense.paidBy, expense.amountPaise, expense.splitType]
    );
    const expenseId = inserted.rows[0].id;

    for (const share of expense.shares) {
      await client.query(
        "INSERT INTO expense_shares (expense_id, participant_id, share_paise) VALUES ($1, $2, $3)",
        [expenseId, share.participantId, share.sharePaise]
      );
    }

    for (const item of expense.items) {
      const savedItem = await client.query(
        `INSERT INTO expense_items (expense_id, name, price_paise, gst_percent)
         VALUES ($1, $2, $3, $4) RETURNING id`,
        [expenseId, item.name, item.pricePaise, item.gstPercent]
      );
      for (const eaterId of item.eaterIds) {
        await client.query(
          "INSERT INTO item_eaters (item_id, participant_id) VALUES ($1, $2)",
          [savedItem.rows[0].id, eaterId]
        );
      }
    }

    await client.query("COMMIT");

    res.status(201).json({
      id: expenseId,
      trip_id: tripId,
      description: expense.description,
      paid_by: expense.paidBy,
      amount_paise: expense.amountPaise,
      split_type: expense.splitType,
      created_at: inserted.rows[0].created_at,
      shares: expense.shares.map((s) => ({
        participant_id: s.participantId,
        share_paise: s.sharePaise,
      })),
    });
  } catch (err) {
    if (client) await client.query("ROLLBACK");
    if (err instanceof InputError) {
      return res.status(400).json({ error: err.message });
    }
    console.error(err);
    res.status(500).json({ error: "Something went wrong on the server" });
  } finally {
    if (client) client.release();
  }
});

// GET /trips/:tripId/expenses  -> full history, newest first
router.get("/:tripId/expenses", async (req, res) => {
  try {
    const tripId = parseId(req.params.tripId);
    if (!tripId) return res.status(400).json({ error: "Invalid trip id" });

    const trip = await pool.query("SELECT id FROM trips WHERE id = $1", [tripId]);
    if (trip.rows.length === 0) {
      return res.status(404).json({ error: "Trip not found" });
    }

    const expenses = await pool.query(
      `SELECT e.id, e.description, e.amount_paise, e.split_type, e.created_at,
              e.paid_by, p.name AS paid_by_name
       FROM expenses e
       JOIN participants p ON p.id = e.paid_by
       WHERE e.trip_id = $1
       ORDER BY e.created_at DESC, e.id DESC`,
      [tripId]
    );

    if (expenses.rows.length === 0) return res.json([]);
    const expenseIds = expenses.rows.map((e) => e.id);

    const shares = await pool.query(
      `SELECT es.expense_id, es.participant_id, p.name, es.share_paise
       FROM expense_shares es
       JOIN participants p ON p.id = es.participant_id
       WHERE es.expense_id = ANY($1)
       ORDER BY es.participant_id`,
      [expenseIds]
    );

    const items = await pool.query(
      `SELECT id, expense_id, name, price_paise, gst_percent
       FROM expense_items
       WHERE expense_id = ANY($1)
       ORDER BY id`,
      [expenseIds]
    );

    // Attach each expense's shares and items to it
    const result = expenses.rows.map((expense) => ({
      ...expense,
      shares: shares.rows
        .filter((s) => s.expense_id === expense.id)
        .map(({ participant_id, name, share_paise }) => ({ participant_id, name, share_paise })),
      items: items.rows
        .filter((i) => i.expense_id === expense.id)
        .map(({ name, price_paise, gst_percent }) => ({ name, price_paise, gst_percent })),
    }));

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong on the server" });
  }
});

// DELETE /trips/:tripId/expenses/:expenseId
router.delete("/:tripId/expenses/:expenseId", async (req, res) => {
  try {
    const tripId = parseId(req.params.tripId);
    const expenseId = parseId(req.params.expenseId);
    if (!tripId || !expenseId) {
      return res.status(400).json({ error: "Invalid id" });
    }

    // Shares and items are removed automatically (ON DELETE CASCADE)
    const result = await pool.query(
      "DELETE FROM expenses WHERE id = $1 AND trip_id = $2 RETURNING id",
      [expenseId, tripId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Expense not found on this trip" });
    }

    res.json({ deleted: true, id: expenseId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong on the server" });
  }
});

module.exports = router;