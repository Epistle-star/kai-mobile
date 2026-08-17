/**
 * src/screens/ActivityScreen.js
 * Trade history and agent activity logs — fixed log object handling.
 */

import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getHistory, getLogs } from "../services/api";

const T = {
  bg: "#0A0A0A",
  surface: "#141414",
  card: "#1C1C1C",
  gold: "#D4AF37",
  goldDim: "rgba(212,175,55,0.12)",
  text: "#FFFFFF",
  muted: "#888888",
  dim: "#444444",
  green: "#00C851",
  greenDim: "rgba(0,200,81,0.12)",
  red: "#FF4444",
  redDim: "rgba(255,68,68,0.12)",
  yellow: "#FFB300",
  border: "#2A2A2A",
};

// Safely convert a log entry (string or object) to display text
const logToText = (line) => {
  if (!line) return "";
  if (typeof line === "string") return line;
  if (typeof line === "object") {
    const time = line.time
      ? new Date(line.time).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      : "";
    const level = line.level || "INFO";
    const msg = line.message || JSON.stringify(line);
    return `${time} [${level}] ${msg}`;
  }
  return String(line);
};

const getLogColor = (text) => {
  if (text.includes("ERROR")) return T.red;
  if (text.includes("WARNING") || text.includes("WARN")) return T.yellow;
  if (text.includes("KAI:")) return T.gold;
  if (
    text.includes("connected") ||
    text.includes("Signal") ||
    text.includes("cycle complete")
  )
    return T.green;
  return T.muted;
};

const getLogBorderColor = (text) => {
  if (text.includes("ERROR")) return T.red;
  if (text.includes("WARNING")) return T.yellow;
  if (text.includes("KAI:")) return T.gold;
  return T.border;
};

export default function ActivityScreen({ onOpenTradeInsights }) {
  const [history, setHistory] = useState([]);
  const [logs, setLogs] = useState([]);
  const [tab, setTab] = useState("trades");
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [hist, logData] = await Promise.all([getHistory(), getLogs(50)]);
      setHistory(hist.trades || []);
      setLogs(logData.logs || []);
    } catch (e) {
      console.log("Activity load error:", e.message);
    } finally {
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Activity</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={onOpenTradeInsights}
            style={styles.insightsBtn}
            disabled={!onOpenTradeInsights}>
            <Ionicons name="stats-chart-outline" size={18} color={T.gold} />
            <Text style={styles.insightsBtnText}>Insights</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onRefresh} style={styles.refreshBtn}>
            <Ionicons name="refresh-outline" size={22} color={T.gold} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, tab === "trades" && styles.tabActive]}
          onPress={() => setTab("trades")}>
          <Ionicons
            name={tab === "trades" ? "receipt" : "receipt-outline"}
            size={15}
            color={tab === "trades" ? T.gold : T.muted}
          />
          <Text
            style={[styles.tabText, tab === "trades" && styles.tabTextActive]}>
            Trade History
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === "logs" && styles.tabActive]}
          onPress={() => setTab("logs")}>
          <Ionicons
            name={tab === "logs" ? "terminal" : "terminal-outline"}
            size={15}
            color={tab === "logs" ? T.gold : T.muted}
          />
          <Text
            style={[styles.tabText, tab === "logs" && styles.tabTextActive]}>
            Agent Logs
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={T.gold}
          />
        }>
        {tab === "trades" ? (
          history.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="receipt-outline" size={48} color={T.dim} />
              <Text style={styles.emptyTitle}>No Trade History Yet</Text>
              <Text style={styles.emptySub}>
                Executed trades will appear here
              </Text>
            </View>
          ) : (
            history.map((trade, i) => {
              const isBuy = trade.direction === "BUY" || trade.signal === "BUY";
              const profit = trade.profit_loss ?? trade.profit;
              return (
                <View key={i} style={styles.tradeCard}>
                  <View style={styles.tradeHeader}>
                    <View style={styles.tradeLeft}>
                      <View
                        style={[
                          styles.badge,
                          { backgroundColor: isBuy ? T.greenDim : T.redDim },
                        ]}>
                        <Text
                          style={[
                            styles.badgeText,
                            { color: isBuy ? T.green : T.red },
                          ]}>
                          {isBuy ? "BUY" : "SELL"}
                        </Text>
                      </View>
                      <View>
                        <Text style={styles.tradeSymbol}>{trade.symbol}</Text>
                        <Text style={styles.tradeTime}>
                          {trade.closed_at || trade.recorded_at || trade.time
                            ? new Date(
                                trade.closed_at ||
                                  trade.recorded_at ||
                                  trade.time,
                              ).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : "--"}
                        </Text>
                      </View>
                    </View>
                    {profit != null && (
                      <Text
                        style={[
                          styles.profit,
                          { color: profit >= 0 ? T.green : T.red },
                        ]}>
                        {profit >= 0 ? "+" : ""}
                        {Number(profit).toFixed(2)}
                      </Text>
                    )}
                  </View>
                  <View style={styles.tradeDetails}>
                    {trade.lot && (
                      <Text style={styles.detailText}>Lot: {trade.lot}</Text>
                    )}
                    {trade.ticket && (
                      <Text style={styles.detailText}>
                        Ticket #{trade.ticket}
                      </Text>
                    )}
                    {trade.outcome && (
                      <View
                        style={[
                          styles.outcomeBadge,
                          {
                            backgroundColor:
                              trade.outcome === "WIN"
                                ? T.greenDim
                                : trade.outcome === "LOSS"
                                  ? T.redDim
                                  : T.goldDim,
                          },
                        ]}>
                        <Text
                          style={[
                            styles.outcomeText,
                            {
                              color:
                                trade.outcome === "WIN"
                                  ? T.green
                                  : trade.outcome === "LOSS"
                                    ? T.red
                                    : T.gold,
                            },
                          ]}>
                          {trade.outcome}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            })
          )
        ) : logs.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="terminal-outline" size={48} color={T.dim} />
            <Text style={styles.emptyTitle}>No Logs Yet</Text>
            <Text style={styles.emptySub}>Agent activity will appear here</Text>
          </View>
        ) : (
          <View style={styles.logsContainer}>
            {[...logs].reverse().map((line, i) => {
              const text = logToText(line);
              return (
                <View
                  key={i}
                  style={[
                    styles.logLine,
                    { borderLeftColor: getLogBorderColor(text) },
                  ]}>
                  <Text style={[styles.logText, { color: getLogColor(text) }]}>
                    {text}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  scroll: { padding: 16, paddingBottom: 32 },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: T.surface,
    borderBottomWidth: 1,
    borderBottomColor: T.border,
  },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 10 },
  headerTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: T.text,
    letterSpacing: -0.5,
  },
  refreshBtn: { padding: 6 },
  insightsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: T.border,
    borderRadius: 9,
    backgroundColor: T.card,
  },
  insightsBtnText: { color: T.gold, fontSize: 12, fontWeight: "700" },

  tabs: {
    flexDirection: "row",
    margin: 16,
    marginBottom: 8,
    backgroundColor: T.surface,
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: T.border,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  tabActive: { backgroundColor: T.card },
  tabText: { fontSize: 13, fontWeight: "600", color: T.muted },
  tabTextActive: { color: T.gold },

  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
    gap: 12,
  },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: T.text },
  emptySub: { fontSize: 14, color: T.muted, textAlign: "center" },

  tradeCard: {
    backgroundColor: T.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: T.border,
    marginBottom: 10,
  },
  tradeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  tradeLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 12, fontWeight: "800", letterSpacing: 0.5 },
  tradeSymbol: { fontSize: 15, fontWeight: "700", color: T.text },
  tradeTime: { fontSize: 11, color: T.muted, marginTop: 2 },
  profit: { fontSize: 18, fontWeight: "800" },
  tradeDetails: {
    marginTop: 10,
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    flexWrap: "wrap",
  },
  detailText: { fontSize: 12, color: T.muted },
  outcomeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  outcomeText: { fontSize: 11, fontWeight: "700" },

  logsContainer: { gap: 3 },
  logLine: {
    backgroundColor: T.surface,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderLeftWidth: 3,
    borderLeftColor: T.border,
  },
  logText: { fontSize: 11, fontFamily: "monospace", lineHeight: 17 },
});
