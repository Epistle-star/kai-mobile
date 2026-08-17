/**
 * src/services/api.js
 * All API calls to the KAI backend.
 *
 * To change the server URL:
 * 1. Update "kaiServerUrl" in app.json
 * 2. Run: eas build -p android --profile preview
 *
 * OR for quick testing just change the fallback URL below.
 */

import axios from "axios";
import Constants from "expo-constants";

// Read `extra` from multiple Expo runtime shapes (dev, preview, production).
const EXTRA =
  Constants.expoConfig?.extra ||
  Constants.manifest2?.extra ||
  Constants.manifest?.extra ||
  {};

const SERVER_URL =
  EXTRA.kaiServerUrl ||
  process.env.EXPO_PUBLIC_KAI_SERVER_URL ||
  "https://kai-backend.fly.dev";

export const KAI_BASE_URL = SERVER_URL;
const KAI_API_KEY = EXTRA.kaiApiKey || "";
const API_TIMEOUT_MS = Number(EXTRA.apiTimeoutMs) || 12000;

const api = axios.create({
  baseURL: KAI_BASE_URL,
  timeout: API_TIMEOUT_MS,
});

if (KAI_API_KEY) {
  api.defaults.headers.common["X-API-Key"] = KAI_API_KEY;
}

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

export const getHealth = async () => {
  const res = await api.get("/health");
  return res.data;
};

export const getControls = async () => {
  const res = await api.get("/controls");
  return res.data;
};

export const setApprovalsEnabled = async (enabled) => {
  const res = await api.post("/controls/approvals", { enabled });
  return res.data;
};

export const getMetrics = async () => {
  const res = await api.get("/metrics");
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

export const getTradeInsights = async () => {
  const res = await api.get("/kai/performance/insights");
  return res.data;
};

export const getWeeklyCheckpoint = async (refresh = false) => {
  const res = await api.get(
    `/kai/performance/weekly-checkpoint?refresh=${refresh ? "true" : "false"}`,
  );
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
    console.log("Push token registered on backend:", res.data);
    return res.data;
  } catch (e) {
    // Log more details for debugging (network errors, server response body, etc.)
    console.log(
      "Push token registration failed:",
      e?.response?.data || e.message || e,
    );
    throw e;
  }
};
