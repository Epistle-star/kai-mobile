/**
 * src/services/api.js
 * All API calls to the KAI backend.
 * Change KAI_BASE_URL to your PC's local IP address.
 */

import axios from "axios";

// ⚠️ CHANGE THIS to your PC's IP address
// Run 'ipconfig' in Command Prompt to find it
// Example: 'http://192.168.1.105:8000'
export const KAI_BASE_URL = "http://10.234.62.153:8000";

const api = axios.create({
  baseURL: KAI_BASE_URL,
  timeout: 30000,
});

// ─── KAI Chat ────────────────────────────────────────────────────────────────

export const sendMessage = async (message) => {
  const res = await api.post("/chat", { message });
  return res.data;
};

// ─── Status & Suggestions ────────────────────────────────────────────────────

export const getStatus = async () => {
  const res = await api.get("/status");
  return res.data;
};

export const getSuggestions = async () => {
  const res = await api.get("/suggestions");
  return res.data;
};

export const approveTrade = async (symbol, notes = "") => {
  const res = await api.post(`/approve/${symbol}`, { notes });
  return res.data;
};

export const rejectTrade = async (symbol) => {
  const res = await api.post(`/reject/${symbol}`);
  return res.data;
};

export const triggerScan = async () => {
  const res = await api.post("/scan");
  return res.data;
};

// ─── Account & Positions ─────────────────────────────────────────────────────

export const getAccount = async () => {
  const res = await api.get("/account");
  return res.data;
};

export const getPositions = async () => {
  const res = await api.get("/positions");
  return res.data;
};

export const closePosition = async (ticket) => {
  const res = await api.post(`/close/${ticket}`);
  return res.data;
};

// ─── History & Logs ──────────────────────────────────────────────────────────

export const getHistory = async () => {
  const res = await api.get("/history");
  return res.data;
};

export const getLogs = async (lines = 50) => {
  const res = await api.get(`/logs?lines=${lines}`);
  return res.data;
};

// ─── Push Notifications ──────────────────────────────────────────────────────

export const registerPushToken = async (token) => {
  try {
    const res = await api.post("/notify/token", { token });
    return res.data;
  } catch (e) {
    console.log("Push token registration failed:", e.message);
  }
};
