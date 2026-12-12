// All money in this file is in PAISE (whole numbers). Never rupees, never decimals.

// 1. Split an amount equally among some people.
// Leftover paise (the remainder) go one each to the first few people,
// so the shares always add up to exactly the amount.
function splitEqual(amountPaise, participantIds) {
  const n = participantIds.length;
  if (n === 0) throw new Error("At least one participant is required");
  if (!Number.isInteger(amountPaise) || amountPaise < 0) {
    throw new Error("Amount must be a whole number of paise, zero or more");
  }

  const base = Math.floor(amountPaise / n);
  const remainder = amountPaise - base * n;

  return participantIds.map((participantId, index) => ({
    participantId,
    sharePaise: base + (index < remainder ? 1 : 0),
  }));
}

// 2. Split an itemized bill. Each item has its own GST and its own eaters,
// so tax is charged only on what each person actually ate.
// item = { name, pricePaise, gstPercent, eaterIds }
function splitItemized(items) {
  const totals = new Map(); // participantId -> paise
  let billTotalPaise = 0;

  for (const item of items) {
    const gstPaise = Math.round((item.pricePaise * item.gstPercent) / 100);
    const itemTotalPaise = item.pricePaise + gstPaise;
    billTotalPaise += itemTotalPaise;

    for (const share of splitEqual(itemTotalPaise, item.eaterIds)) {
      totals.set(
        share.participantId,
        (totals.get(share.participantId) || 0) + share.sharePaise
      );
    }
  }

  const shares = [...totals].map(([participantId, sharePaise]) => ({
    participantId,
    sharePaise,
  }));
  return { shares, billTotalPaise };
}

// 3. Work out what each person paid, their share, and their net.
// expense    = { paidBy, amountPaise, shares: [{ participantId, sharePaise }] }
// settlement = { from, to, amountPaise }  (a repayment already made)
// net = paid - share  (positive: gets money back, negative: owes money)
function computeBalances(participantIds, expenses, settlements = []) {
  const balances = new Map();
  for (const id of participantIds) {
    balances.set(id, { participantId: id, paidPaise: 0, sharePaise: 0, netPaise: 0 });
  }

  for (const expense of expenses) {
    balances.get(expense.paidBy).paidPaise += expense.amountPaise;
    for (const share of expense.shares) {
      balances.get(share.participantId).sharePaise += share.sharePaise;
    }
  }

  for (const b of balances.values()) {
    b.netPaise = b.paidPaise - b.sharePaise;
  }

  // A repayment moves money from one person to another:
  // the payer owes less, and the receiver is owed less.
  for (const s of settlements) {
    balances.get(s.from).netPaise += s.amountPaise;
    balances.get(s.to).netPaise -= s.amountPaise;
  }

  return [...balances.values()];
}

// 4. Fewest transfers (greedy): repeatedly match the person who owes the most
// with the person who is owed the most.
function minimizeTransfers(balances) {
  const total = balances.reduce((sum, b) => sum + b.netPaise, 0);
  if (total !== 0) throw new Error("Balances must add up to zero, got " + total);

  const creditors = balances
    .filter((b) => b.netPaise > 0)
    .map((b) => ({ id: b.participantId, amount: b.netPaise }));
  const debtors = balances
    .filter((b) => b.netPaise < 0)
    .map((b) => ({ id: b.participantId, amount: -b.netPaise }));

  const transfers = [];

  while (creditors.length > 0 && debtors.length > 0) {
    creditors.sort((a, b) => b.amount - a.amount);
    debtors.sort((a, b) => b.amount - a.amount);

    const creditor = creditors[0];
    const debtor = debtors[0];
    const amount = Math.min(creditor.amount, debtor.amount);

    transfers.push({ from: debtor.id, to: creditor.id, amountPaise: amount });

    creditor.amount -= amount;
    debtor.amount -= amount;

    if (creditor.amount === 0) creditors.shift();
    if (debtor.amount === 0) debtors.shift();
  }

  return transfers;
}

module.exports = { splitEqual, splitItemized, computeBalances, minimizeTransfers };