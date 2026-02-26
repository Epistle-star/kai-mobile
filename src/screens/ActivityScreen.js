/**
 * src/screens/ActivityScreen.js
 * Trade history and agent activity logs.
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
import { THEME } from "../theme";

export default function ActivityScreen() {
  const [history, setHistory] = useState([]);
  const [logs, setLogs] = useState([]);
  const [tab, setTab] = useState("trades"); // 'trades' | 'logs'
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [hist, logData] = await Promise.all([getHistory(), getLogs(30)]);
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

  const getLogColor = (line) => {
    if (line.includes("[ERROR]")) return THEME.red;
    if (line.includes("[WARNING]")) return THEME.yellow;
    if (line.includes("Signal:") || line.includes("connected"))
      return THEME.green;
    if (line.includes("KAI:")) return THEME.gold;
    return THEME.textMuted;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Activity</Text>
        <TouchableOpacity onPress={onRefresh}>
          <Ionicons name="refresh-outline" size={22} color={THEME.gold} />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, tab === "trades" && styles.tabActive]}
          onPress={() => setTab("trades")}>
          <Text
            style={[styles.tabText, tab === "trades" && styles.tabTextActive]}>
            Trade History
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === "logs" && styles.tabActive]}
          onPress={() => setTab("logs")}>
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
            tintColor={THEME.gold}
          />
        }>
        {tab === "trades" ? (
          <>
            {history.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons
                  name="receipt-outline"
                  size={48}
                  color={THEME.textDim}
                />
                <Text style={styles.emptyTitle}>No Trade History Yet</Text>
                <Text style={styles.emptySubtitle}>
                  Executed trades will appear here
                </Text>
              </View>
            ) : (
              history.map((trade, i) => {
                const isBuy =
                  trade.direction === "BUY" || trade.signal === "BUY";
                const profit = trade.profit;
                return (
                  <View key={i} style={styles.tradeCard}>
                    <View style={styles.tradeHeader}>
                      <View style={styles.tradeLeft}>
                        <View
                          style={[
                            styles.tradeBadge,
                            {
                              backgroundColor: isBuy
                                ? THEME.greenDim
                                : THEME.redDim,
                            },
                          ]}>
                          <Text
                            style={[
                              styles.tradeBadgeText,
                              {
                                color: isBuy ? THEME.green : THEME.red,
                              },
                            ]}>
                            {isBuy ? "BUY" : "SELL"}
                          </Text>
                        </View>
                        <View>
                          <Text style={styles.tradeSymbol}>{trade.symbol}</Text>
                          <Text style={styles.tradeTime}>
                            {trade.recorded_at
                              ? new Date(trade.recorded_at).toLocaleDateString(
                                  "en-US",
                                  {
                                    month: "short",
                                    day: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  },
                                )
                              : "--"}
                          </Text>
                        </View>
                      </View>
                      {profit != null && (
                        <Text
                          style={[
                            styles.tradeProfit,
                            {
                              color: profit >= 0 ? THEME.green : THEME.red,
                            },
                          ]}>
                          {profit >= 0 ? "+" : ""}
                          {profit?.toFixed(2)}
                        </Text>
                      )}
                    </View>
                    <View style={styles.tradeDetails}>
                      {trade.lot && (
                        <Text style={styles.tradeDetailText}>
                          {trade.lot} lots @ {trade.price}
                        </Text>
                      )}
                      {trade.ticket && (
                        <Text style={styles.tradeDetailText}>
                          Ticket #{trade.ticket}
                        </Text>
                      )}
                    </View>
                  </View>
                );
              })
            )}
          </>
        ) : (
          <View style={styles.logsContainer}>
            {logs.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons
                  name="terminal-outline"
                  size={48}
                  color={THEME.textDim}
                />
                <Text style={styles.emptyTitle}>No Logs Yet</Text>
              </View>
            ) : (
              [...logs].reverse().map((line, i) => (
                <View key={i} style={styles.logLine}>
                  <Text style={[styles.logText, { color: getLogColor(line) }]}>
                    {line}
                  </Text>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg },
  scroll: { padding: 16, paddingBottom: 32 },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    paddingBottom: 8,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: THEME.text,
    letterSpacing: -0.5,
  },

  tabs: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: THEME.surface,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: "center" },
  tabActive: { backgroundColor: THEME.card },
  tabText: { fontSize: 14, fontWeight: "600", color: THEME.textMuted },
  tabTextActive: { color: THEME.gold },

  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 60,
    gap: 12,
  },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: THEME.text },
  emptySubtitle: { fontSize: 14, color: THEME.textMuted, textAlign: "center" },

  tradeCard: {
    backgroundColor: THEME.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 10,
  },
  tradeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  tradeLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  tradeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  tradeBadgeText: { fontSize: 12, fontWeight: "800", letterSpacing: 0.5 },
  tradeSymbol: { fontSize: 15, fontWeight: "700", color: THEME.text },
  tradeTime: { fontSize: 11, color: THEME.textMuted, marginTop: 2 },
  tradeProfit: { fontSize: 18, fontWeight: "800" },
  tradeDetails: { marginTop: 8, flexDirection: "row", gap: 12 },
  tradeDetailText: { fontSize: 12, color: THEME.textMuted },

  logsContainer: { gap: 2 },
  logLine: {
    backgroundColor: THEME.surface,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderLeftWidth: 2,
    borderLeftColor: THEME.border,
  },
  logText: { fontSize: 11, fontFamily: "monospace", lineHeight: 16 },
});
