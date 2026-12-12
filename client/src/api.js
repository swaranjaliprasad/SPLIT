const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Sends a request and returns the JSON. Throws an Error with the server's message if it fails.
async function request(path, options = {}) {
  const response = await fetch(BASE_URL + path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error((data && data.error) || "Something went wrong");
  }
  return data;
}

function post(path, body) {
  return request(path, { method: "POST", body: JSON.stringify(body) });
}

export const api = {
  // trips and friends
  getTrips: () => request("/trips"),
  createTrip: (name) => post("/trips", { name }),
  getTrip: (tripId) => request(`/trips/${tripId}`),
  addParticipant: (tripId, name) => post(`/trips/${tripId}/participants`, { name }),

  // expenses
  getExpenses: (tripId) => request(`/trips/${tripId}/expenses`),
  addExpense: (tripId, expense) => post(`/trips/${tripId}/expenses`, expense),
  deleteExpense: (tripId, expenseId) =>
    request(`/trips/${tripId}/expenses/${expenseId}`, { method: "DELETE" }),

  // balances and settlements
  getBalances: (tripId) => request(`/trips/${tripId}/balances`),
  getSettlementPlan: (tripId) => request(`/trips/${tripId}/settlements/plan`),
  getSettlements: (tripId) => request(`/trips/${tripId}/settlements`),
  addSettlement: (tripId, settlement) => post(`/trips/${tripId}/settlements`, settlement),
  deleteSettlement: (tripId, settlementId) =>
    request(`/trips/${tripId}/settlements/${settlementId}`, { method: "DELETE" }),
};