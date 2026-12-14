import { getOwnerToken } from "./utils/owner.js";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Sends a request and returns the JSON. Throws an Error with the server's message if it fails.
async function request(path, options = {}) {
  const response = await fetch(BASE_URL + path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "X-Owner-Token": getOwnerToken(),
    },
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

function put(path, body) {
  return request(path, { method: "PUT", body: JSON.stringify(body) });
}

export const api = {
  // trips and friends
  getTrips: () => request("/trips"),
  createTrip: (name) => post("/trips", { name }),
  deleteTrip: (tripId) => request(`/trips/${tripId}`, { method: "DELETE" }),
  getTrip: (tripId) => request(`/trips/${tripId}`),
  addParticipant: (tripId, name) => post(`/trips/${tripId}/participants`, { name }),
  deleteParticipant: (tripId, participantId) =>
    request(`/trips/${tripId}/participants/${participantId}`, { method: "DELETE" }),

  // expenses
  getExpenses: (tripId) => request(`/trips/${tripId}/expenses`),
  addExpense: (tripId, expense) => post(`/trips/${tripId}/expenses`, expense),
  updateExpense: (tripId, expenseId, expense) =>
    put(`/trips/${tripId}/expenses/${expenseId}`, expense),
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