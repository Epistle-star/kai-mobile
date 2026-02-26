/**
 * src/screens/DashboardScreen.js
 * KAI dashboard — account balance, pair status, quick stats.
 */

import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  getAccount,
  getSuggestions,
  getStatus,
  triggerScan,
} from "../services/api";
import { THEME, SIGNAL_COLOR, SIGNAL_BG } from "../theme";

export default function DashboardScreen() {
  const [account, setAccount] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [acc, sugg, stat] = await Promise.all([
        getAccount(),
        getSuggestions(),
        getStatus(),
      ]);
      setAccount(acc);
      setSuggestions(sugg.suggestions || []);
      setStatus(stat);
    } catch (e) {
      console.log("Dashboard load error:", e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleScan = async () => {
    setScanning(true);
    try {
      await triggerScan();
    } catch (e) {}
    setTimeout(() => {
      setScanning(false);
      loadData();
    }, 3000);
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={THEME.gold} />
          <Text style={styles.loadingText}>Connecting to KAI...</Text>
        </View>
      </View>
    );
  }

  const equity = account?.equity || 0;
  const balance = account?.balance || 0;
  const profit = account?.profit || 0;
  const profitPositive = profit >= 0;

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={THEME.gold}
          />
        }>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerSub}>Good day 👋</Text>
            <Text style={styles.headerTitle}>KAI Dashboard</Text>
          </View>
          <TouchableOpacity
            style={[styles.scanBtn, scanning && styles.scanBtnActive]}
            onPress={handleScan}
            disabled={scanning}>
            {scanning ? (
              <ActivityIndicator size="small" color={THEME.gold} />
            ) : (
              <Ionicons name="scan-outline" size={20} color={THEME.gold} />
            )}
          </TouchableOpacity>
        </View>

        {/* Account Card */}
        {account ? (
          <View style={styles.accountCard}>
            <View style={styles.accountCardTop}>
              <Text style={styles.accountLabel}>Account Balance</Text>
              <View style={styles.accountBadge}>
                <Text style={styles.accountBadgeText}>DEMO</Text>
              </View>
            </View>
            <Text style={styles.balanceAmount}>
              {account.currency}{" "}
              {balance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </Text>
            <View style={styles.accountRow}>
              <View style={styles.accountStat}>
                <Text style={styles.accountStatLabel}>Equity</Text>
                <Text style={styles.accountStatValue}>
                  {account.currency} {equity.toFixed(2)}
                </Text>
              </View>
              <View style={styles.accountDivider} />
              <View style={styles.accountStat}>
                <Text style={styles.accountStatLabel}>Open P&L</Text>
                <Text
                  style={[
                    styles.accountStatValue,
                    { color: profitPositive ? THEME.green : THEME.red },
                  ]}>
                  {profitPositive ? "+" : ""}
                  {profit.toFixed(2)}
                </Text>
              </View>
              <View style={styles.accountDivider} />
              <View style={styles.accountStat}>
                <Text style={styles.accountStatLabel}>Free Margin</Text>
                <Text style={styles.accountStatValue}>
                  {account.free_margin?.toFixed(2)}
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.errorCard}>
            <Ionicons name="warning-outline" size={24} color={THEME.yellow} />
            <Text style={styles.errorText}>
              Can't reach MT5. Is the agent running?
            </Text>
          </View>
        )}

        {/* Agent Status */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Agent Status</Text>
          <View style={styles.statusCard}>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>KAI Status</Text>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor:
                      status?.agent_status === "idle"
                        ? THEME.greenDim
                        : THEME.yellowDim,
                  },
                ]}>
                <Text
                  style={[
                    styles.statusBadgeText,
                    {
                      color:
                        status?.agent_status === "idle"
                          ? THEME.green
                          : THEME.yellow,
                    },
                  ]}>
                  {status?.agent_status?.toUpperCase() || "UNKNOWN"}
                </Text>
              </View>
            </View>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Last Scan</Text>
              <Text style={styles.statusValue}>
                {status?.last_checked
                  ? new Date(status.last_checked).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "Not yet"}
              </Text>
            </View>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Pending Alerts</Text>
              <Text
                style={[
                  styles.statusValue,
                  status?.pending_approvals > 0 && { color: THEME.gold },
                ]}>
                {status?.pending_approvals || 0}
              </Text>
            </View>
          </View>
        </View>

        {/* Pair Cards */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Watched Pairs</Text>
          {suggestions.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                No analysis yet — tap scan to check now
              </Text>
            </View>
          ) : (
            suggestions.map((s, i) => (
              <View key={i} style={styles.pairCard}>
                <View style={styles.pairCardLeft}>
                  <Text style={styles.pairSymbol}>{s.symbol}</Text>
                  <Text style={styles.pairTimeframe}>
                    {s.timeframe} •{" "}
                    {s.checked_at
                      ? new Date(s.checked_at).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "--"}
                  </Text>
                </View>
                <View style={styles.pairCardRight}>
                  <View
                    style={[
                      styles.signalPill,
                      { backgroundColor: SIGNAL_BG(s.signal) },
                    ]}>
                    <Text
                      style={[
                        styles.signalPillText,
                        { color: SIGNAL_COLOR(s.signal) },
                      ]}>
                      {s.signal || "WAIT"}
                    </Text>
                  </View>
                  <Text style={styles.pairConfidence}>
                    {s.confidence || 0}/10
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Leverage info */}
        {account && (
          <View style={styles.infoRow}>
            <Ionicons
              name="information-circle-outline"
              size={14}
              color={THEME.textDim}
            />
            <Text style={styles.infoText}>
              Leverage 1:{account.leverage} • {account.currency} account
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg },
  scroll: { padding: 16, paddingBottom: 32 },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  loadingText: { color: THEME.textMuted, fontSize: 15 },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  headerSub: { fontSize: 13, color: THEME.textMuted, marginBottom: 2 },
  headerTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: THEME.text,
    letterSpacing: -0.5,
  },
  scanBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: THEME.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: THEME.border,
  },
  scanBtnActive: { borderColor: THEME.gold },

  // Account card
  accountCard: {
    backgroundColor: THEME.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 24,
    shadowColor: THEME.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 5,
  },
  accountCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  accountLabel: { fontSize: 13, color: THEME.textMuted, letterSpacing: 0.5 },
  accountBadge: {
    backgroundColor: THEME.goldGlow,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.goldDim,
  },
  accountBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: THEME.gold,
    letterSpacing: 1,
  },
  balanceAmount: {
    fontSize: 34,
    fontWeight: "800",
    color: THEME.text,
    letterSpacing: -1,
    marginBottom: 16,
  },
  accountRow: { flexDirection: "row", alignItems: "center" },
  accountStat: { flex: 1, alignItems: "center" },
  accountStatLabel: { fontSize: 11, color: THEME.textMuted, marginBottom: 4 },
  accountStatValue: { fontSize: 14, fontWeight: "700", color: THEME.text },
  accountDivider: { width: 1, height: 32, backgroundColor: THEME.border },

  errorCard: {
    backgroundColor: THEME.card,
    borderRadius: 16,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: THEME.yellow,
    marginBottom: 24,
  },
  errorText: { color: THEME.yellow, fontSize: 14, flex: 1 },

  // Sections
  section: { marginBottom: 24 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: THEME.textMuted,
    letterSpacing: 1,
    marginBottom: 10,
    textTransform: "uppercase",
  },

  // Status card
  statusCard: {
    backgroundColor: THEME.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    gap: 12,
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statusLabel: { fontSize: 14, color: THEME.textMuted },
  statusValue: { fontSize: 14, fontWeight: "600", color: THEME.text },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusBadgeText: { fontSize: 11, fontWeight: "700", letterSpacing: 1 },

  // Pair cards
  pairCard: {
    backgroundColor: THEME.surface,
    borderRadius: 14,
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 8,
  },
  pairCardLeft: { gap: 4 },
  pairSymbol: { fontSize: 16, fontWeight: "700", color: THEME.text },
  pairTimeframe: { fontSize: 12, color: THEME.textMuted },
  pairCardRight: { alignItems: "flex-end", gap: 6 },
  signalPill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 10 },
  signalPillText: { fontSize: 12, fontWeight: "800", letterSpacing: 1 },
  pairConfidence: { fontSize: 12, color: THEME.textMuted },

  emptyCard: {
    backgroundColor: THEME.surface,
    borderRadius: 14,
    padding: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: THEME.border,
  },
  emptyText: { color: THEME.textMuted, fontSize: 14 },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    justifyContent: "center",
  },
  infoText: { fontSize: 12, color: THEME.textDim },
});
