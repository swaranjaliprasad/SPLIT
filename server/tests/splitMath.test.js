const test = require("node:test");
const assert = require("node:assert");
const {
  splitEqual,
  splitItemized,
  computeBalances,
  minimizeTransfers,
} = require("../utils/splitMath");

const AARAV = 1, BHAVYA = 2, CHARAN = 3, DIYA = 4;
const everyone = [AARAV, BHAVYA, CHARAN, DIYA];

const sumShares = (shares) => shares.reduce((s, x) => s + x.sharePaise, 0);

test("Rs 100 split among 3 loses and creates no paise", () => {
  const shares = splitEqual(10000, [1, 2, 3]);
  assert.deepStrictEqual(shares.map((s) => s.sharePaise), [3334, 3333, 3333]);
  assert.strictEqual(sumShares(shares), 10000);
});

test("Rs 400 split among 4 is Rs 100 each", () => {
  const shares = splitEqual(40000, everyone);
  assert.deepStrictEqual(shares.map((s) => s.sharePaise), [10000, 10000, 10000, 10000]);
});

test("Itemized bill with GST matches the PDF", () => {
  const { shares, billTotalPaise } = splitItemized([
    { name: "Thukpa", pricePaise: 60000, gstPercent: 5, eaterIds: [AARAV, BHAVYA, CHARAN] },
    { name: "Special Platter", pricePaise: 40000, gstPercent: 18, eaterIds: [DIYA] },
    { name: "Bottled Water", pricePaise: 800, gstPercent: 0, eaterIds: everyone },
  ]);
  const byPerson = Object.fromEntries(shares.map((s) => [s.participantId, s.sharePaise]));
  assert.strictEqual(billTotalPaise, 111000);
  assert.strictEqual(byPerson[AARAV], 21200);
  assert.strictEqual(byPerson[BHAVYA], 21200);
  assert.strictEqual(byPerson[CHARAN], 21200);
  assert.strictEqual(byPerson[DIYA], 47400);
});

function buildPdfTrip() {
  const restaurant = splitItemized([
    { name: "Thukpa", pricePaise: 60000, gstPercent: 5, eaterIds: [AARAV, BHAVYA, CHARAN] },
    { name: "Special Platter", pricePaise: 40000, gstPercent: 18, eaterIds: [DIYA] },
    { name: "Bottled Water", pricePaise: 800, gstPercent: 0, eaterIds: everyone },
  ]);

  return [
    { paidBy: AARAV, amountPaise: 40000, shares: splitEqual(40000, everyone) },
    { paidBy: BHAVYA, amountPaise: 90000, shares: splitEqual(90000, [BHAVYA, CHARAN, DIYA]) },
    { paidBy: CHARAN, amountPaise: restaurant.billTotalPaise, shares: restaurant.shares },
  ];
}

test("Net balances match the PDF and add up to zero", () => {
  const balances = computeBalances(everyone, buildPdfTrip());
  const net = Object.fromEntries(balances.map((b) => [b.participantId, b.netPaise]));
  assert.strictEqual(net[AARAV], 8800);
  assert.strictEqual(net[BHAVYA], 28800);
  assert.strictEqual(net[CHARAN], 49800);
  assert.strictEqual(net[DIYA], -87400);
  assert.strictEqual(balances.reduce((s, b) => s + b.netPaise, 0), 0);
});

test("Minimum transfers match the PDF: Diya pays 3 people", () => {
  const balances = computeBalances(everyone, buildPdfTrip());
  const transfers = minimizeTransfers(balances);
  assert.deepStrictEqual(transfers, [
    { from: DIYA, to: CHARAN, amountPaise: 49800 },
    { from: DIYA, to: BHAVYA, amountPaise: 28800 },
    { from: DIYA, to: AARAV, amountPaise: 8800 },
  ]);
});

test("A+500, B+100, C-300, D-300 settles everyone to zero", () => {
  const balances = [
    { participantId: "A", netPaise: 500 },
    { participantId: "B", netPaise: 100 },
    { participantId: "C", netPaise: -300 },
    { participantId: "D", netPaise: -300 },
  ];
  const transfers = minimizeTransfers(balances);
  assert.ok(transfers.length <= 3);

  const left = Object.fromEntries(balances.map((b) => [b.participantId, b.netPaise]));
  for (const t of transfers) {
    left[t.from] += t.amountPaise;
    left[t.to] -= t.amountPaise;
  }
  assert.deepStrictEqual(Object.values(left), [0, 0, 0, 0]);
});

test("A repayment reduces what is owed", () => {
  const settlements = [{ from: DIYA, to: CHARAN, amountPaise: 10000 }];
  const balances = computeBalances(everyone, buildPdfTrip(), settlements);
  const net = Object.fromEntries(balances.map((b) => [b.participantId, b.netPaise]));
  assert.strictEqual(net[DIYA], -77400);
  assert.strictEqual(net[CHARAN], 39800);
});