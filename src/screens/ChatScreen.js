/**
 * Signals Screen - Trade alerts from KAI with approve/reject
 * Shows live market signals, KAI's analysis, approve/reject buttons
 */
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Animated,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  getSuggestions,
  approveTrade,
  rejectTrade,
  triggerScan,
  getStatus,
} from "../services/api";

const T = {
  bg: "#0A0A0A",
  surface: "#141414",
  card: "#1C1C1C",
  gold: "#D4AF37",
  goldLight: "#F0D060",
  goldDim: "#8B7320",
  goldGlow: "rgba(212,175,55,0.12)",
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

const SignalCard = ({ item, onApprove, onReject, approvalsEnabled }) => {
  const isBuy = item.signal === "BUY";
  const isSell = item.signal === "SELL";
  const isWait = item.signal === "WAIT";
  const isPending = item.status === "PENDING_APPROVAL";
  const isExecuted = item.status === "EXECUTED";
  const isRejected = item.status === "REJECTED";
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  const signalColor = isBuy ? T.green : isSell ? T.red : T.muted;
  const signalBg = isBuy ? T.greenDim : isSell ? T.redDim : "transparent";
  const confidence = parseInt(item.confidence) || 0;

  return (
    <Animated.View
      style={[
        styles.signalCard,
        { opacity: fadeAnim },
        isPending && styles.signalCardPending,
      ]}>
      {/* Card Header */}
      <View style={styles.signalHeader}>
        <View style={styles.signalHeaderLeft}>
          <Text style={styles.signalSymbol}>{item.symbol}</Text>
          <Text style={styles.signalTimeframe}>{item.timeframe}</Text>
        </View>
        <View style={[styles.signalBadge, { backgroundColor: signalBg }]}>
          <Text style={[styles.signalBadgeText, { color: signalColor }]}>
            {item.signal}
          </Text>
        </View>
      </View>

      {/* Confidence Bar */}
      <View style={styles.confidenceRow}>
        <Text style={styles.confidenceLabel}>Confidence</Text>
        <View style={styles.confidenceBarBg}>
          <View
            style={[
              styles.confidenceBarFill,
              {
                width: `${confidence * 10}%`,
                backgroundColor:
                  confidence >= 7
                    ? T.green
                    : confidence >= 5
                      ? T.yellow
                      : T.red,
              },
            ]}
          />
        </View>
        <Text
          style={[
            styles.confidenceValue,
            {
              color:
                confidence >= 7 ? T.green : confidence >= 5 ? T.yellow : T.red,
            },
          ]}>
          {confidence}/10
        </Text>
      </View>

      {/* KAI's Message */}
      {item.kai_message && (
        <View style={styles.kaiMessageBox}>
          <View style={styles.kaiAvatar}>
            <Text style={styles.kaiAvatarText}>K</Text>
          </View>
          <Text style={styles.kaiMessage}>{item.kai_message}</Text>
        </View>
      )}

      {/* Trade Details - only show for actionable signals */}
      {(isBuy || isSell) && (
        <View style={styles.tradeGrid}>
          <View style={styles.tradeGridItem}>
            <Text style={styles.tradeGridLabel}>Entry</Text>
            <Text style={styles.tradeGridValue}>
              {item.entry_price || "--"}
            </Text>
          </View>
          <View style={styles.tradeGridItem}>
            <Text style={styles.tradeGridLabel}>Stop Loss</Text>
            <Text style={[styles.tradeGridValue, { color: T.red }]}>
              {item.stop_loss_pips} pips
            </Text>
          </View>
          <View style={styles.tradeGridItem}>
            <Text style={styles.tradeGridLabel}>Take Profit</Text>
            <Text style={[styles.tradeGridValue, { color: T.green }]}>
              {item.take_profit_pips} pips
            </Text>
          </View>
          <View style={styles.tradeGridItem}>
            <Text style={styles.tradeGridLabel}>R:R Ratio</Text>
            <Text style={[styles.tradeGridValue, { color: T.gold }]}>
              {item.risk_reward || "--"}
            </Text>
          </View>
          <View style={styles.tradeGridItem}>
            <Text style={styles.tradeGridLabel}>Lot Size</Text>
            <Text style={styles.tradeGridValue}>
              {item.calculated_lot || "--"}
            </Text>
          </View>
          <View style={styles.tradeGridItem}>
            <Text style={styles.tradeGridLabel}>Checked</Text>
            <Text style={styles.tradeGridValue}>
              {item.checked_at
                ? new Date(item.checked_at).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "--"}
            </Text>
          </View>
        </View>
      )}

      {/* Action Buttons - only when pending */}
      {isPending && (
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.rejectBtn}
            onPress={() => onReject(item.symbol)}>
            <Ionicons name="close" size={18} color={T.red} />
            <Text style={styles.rejectBtnText}>Skip</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.approveBtn,
              !approvalsEnabled && styles.approveBtnDisabled,
            ]}
            disabled={!approvalsEnabled}
            onPress={() => onApprove(item.symbol)}>
            <Ionicons name="checkmark" size={18} color="#000" />
            <Text style={styles.approveBtnText}>Place Trade</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Status badges */}
      {isExecuted && (
        <View
          style={[
            styles.statusBanner,
            { backgroundColor: T.greenDim, borderColor: T.green },
          ]}>
          <Ionicons name="checkmark-circle" size={16} color={T.green} />
          <Text style={[styles.statusBannerText, { color: T.green }]}>
            Trade Placed Successfully
          </Text>
        </View>
      )}
      {isRejected && (
        <View
          style={[
            styles.statusBanner,
            { backgroundColor: T.redDim, borderColor: T.red },
          ]}>
          <Ionicons name="close-circle" size={16} color={T.muted} />
          <Text style={[styles.statusBannerText, { color: T.muted }]}>
            Skipped
          </Text>
        </View>
      )}
    </Animated.View>
  );
};

export default function SignalsScreen() {
  const [suggestions, setSuggestions] = useState([]);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const [suggRes, statRes] = await Promise.allSettled([
        getSuggestions(),
        getStatus(),
      ]);
      if (suggRes.status === "fulfilled") {
        setSuggestions(suggRes.value?.suggestions || []);
      }
      if (statRes.status === "fulfilled") {
        setStatus(statRes.value || null);
      }
    } catch (e) {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleScan = async () => {
    setScanning(true);
    try {
      await triggerScan();
    } catch (e) {}
    setTimeout(() => {
      setScanning(false);
      loadData();
    }, 5000);
  };

  const handleApprove = async (symbol) => {
    setSuggestions((prev) =>
      prev.map((s) =>
        s.symbol === symbol ? { ...s, status: "EXECUTING" } : s,
      ),
    );
    try {
      await approveTrade(symbol);
      setSuggestions((prev) =>
        prev.map((s) =>
          s.symbol === symbol ? { ...s, status: "EXECUTED" } : s,
        ),
      );
    } catch (e) {
      Alert.alert("Error", "Could not place trade. Check MT5 is running.");
      setSuggestions((prev) =>
        prev.map((s) =>
          s.symbol === symbol ? { ...s, status: "PENDING_APPROVAL" } : s,
        ),
      );
    }
  };

  const handleReject = async (symbol) => {
    setSuggestions((prev) =>
      prev.map((s) => (s.symbol === symbol ? { ...s, status: "REJECTED" } : s)),
    );
    try {
      await rejectTrade(symbol);
    } catch (e) {}
  };

  const pendingCount = suggestions.filter(
    (s) => s.status === "PENDING_APPROVAL",
  ).length;
  const approvalsEnabled = status?.approvals_enabled !== false;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Signals</Text>
          <Text style={styles.headerSub}>
            {status?.agent_status === "analyzing"
              ? "🔍 Scanning markets..."
              : pendingCount > 0
                ? `⚡ ${pendingCount} trade${pendingCount > 1 ? "s" : ""} waiting`
                : "👀 KAI is watching"}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.scanFab, scanning && { borderColor: T.gold }]}
          onPress={handleScan}
          disabled={scanning}>
          {scanning ? (
            <ActivityIndicator size="small" color={T.gold} />
          ) : (
            <Ionicons name="scan-outline" size={20} color={T.gold} />
          )}
        </TouchableOpacity>
      </View>

      {/* Status strip */}
      {status && (
        <View style={styles.statusStrip}>
          {["EURUSD", "GBPUSD", "BTCUSD"].map((pair) => {
            const s = suggestions.find((x) =>
              x.symbol?.includes(pair.slice(0, 6)),
            );
            const sig = s?.signal;
            const color =
              sig === "BUY" ? T.green : sig === "SELL" ? T.red : T.muted;
            return (
              <View key={pair} style={styles.stripItem}>
                <Text style={styles.stripPair}>{pair}</Text>
                <Text style={[styles.stripSignal, { color }]}>
                  {sig || "—"}
                </Text>
              </View>
            );
          })}
        </View>
      )}

      {!approvalsEnabled && (
        <View style={styles.emergencyBanner}>
          <Ionicons name="alert-circle-outline" size={16} color={T.red} />
          <Text style={styles.emergencyText}>
            Emergency mode is enabled. Trade approvals are temporarily disabled.
          </Text>
        </View>
      )}

      {/* Content */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={T.gold} />
          <Text style={styles.loadingText}>Connecting to KAI...</Text>
        </View>
      ) : (
        <FlatList
          data={suggestions}
          keyExtractor={(item, i) => `${item.symbol}_${i}`}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadData();
              }}
              tintColor={T.gold}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="analytics-outline" size={56} color={T.dim} />
              <Text style={styles.emptyTitle}>No Signals Yet</Text>
              <Text style={styles.emptyText}>
                Tap the scan button to analyse the markets now
              </Text>
              <TouchableOpacity style={styles.emptyBtn} onPress={handleScan}>
                <Text style={styles.emptyBtnText}>Scan Now</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => (
            <SignalCard
              item={item}
              onApprove={handleApprove}
              onReject={handleReject}
              approvalsEnabled={approvalsEnabled}
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: T.text,
    letterSpacing: -0.5,
  },
  headerSub: { fontSize: 13, color: T.muted, marginTop: 2 },
  scanFab: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: T.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: T.border,
  },
  statusStrip: {
    flexDirection: "row",
    backgroundColor: T.surface,
    marginHorizontal: 16,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: T.border,
  },
  emergencyBanner: {
    marginHorizontal: 16,
    marginTop: 10,
    backgroundColor: T.redDim,
    borderWidth: 1,
    borderColor: T.red,
    borderRadius: 10,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  emergencyText: { color: T.text, fontSize: 12, flex: 1 },
  stripItem: { flex: 1, alignItems: "center", gap: 4 },
  stripPair: { fontSize: 11, color: T.muted, fontWeight: "600" },
  stripSignal: { fontSize: 13, fontWeight: "800", letterSpacing: 0.5 },
  list: { padding: 16, paddingBottom: 32 },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
  },
  loadingText: { color: T.muted },
  emptyContainer: { alignItems: "center", paddingTop: 60, gap: 12 },
  emptyTitle: { fontSize: 20, fontWeight: "700", color: T.text },
  emptyText: {
    fontSize: 14,
    color: T.muted,
    textAlign: "center",
    paddingHorizontal: 40,
  },
  emptyBtn: {
    marginTop: 8,
    paddingHorizontal: 28,
    paddingVertical: 12,
    backgroundColor: T.goldGlow,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: T.goldDim,
  },
  emptyBtnText: { color: T.gold, fontWeight: "700", fontSize: 15 },
  signalCard: {
    backgroundColor: T.surface,
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: T.border,
  },
  signalCardPending: {
    borderColor: T.goldDim,
    shadowColor: T.gold,
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  signalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  signalHeaderLeft: { gap: 3 },
  signalSymbol: { fontSize: 20, fontWeight: "800", color: T.text },
  signalTimeframe: { fontSize: 12, color: T.muted },
  signalBadge: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10 },
  signalBadgeText: { fontSize: 13, fontWeight: "800", letterSpacing: 1 },
  confidenceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },
  confidenceLabel: { fontSize: 12, color: T.muted, width: 80 },
  confidenceBarBg: {
    flex: 1,
    height: 6,
    backgroundColor: T.card,
    borderRadius: 3,
    overflow: "hidden",
  },
  confidenceBarFill: { height: "100%", borderRadius: 3 },
  confidenceValue: {
    fontSize: 12,
    fontWeight: "700",
    width: 30,
    textAlign: "right",
  },
  kaiMessageBox: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: T.card,
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: T.border,
  },
  kaiAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: T.gold,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  kaiAvatarText: { fontSize: 13, fontWeight: "800", color: "#000" },
  kaiMessage: { flex: 1, fontSize: 14, color: T.text, lineHeight: 20 },
  tradeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: T.border,
    marginBottom: 14,
  },
  tradeGridItem: { width: "30%", gap: 3 },
  tradeGridLabel: { fontSize: 11, color: T.muted },
  tradeGridValue: { fontSize: 13, fontWeight: "700", color: T.text },
  actionRow: { flexDirection: "row", gap: 10 },
  rejectBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: T.red,
    backgroundColor: T.redDim,
  },
  rejectBtnText: { color: T.red, fontWeight: "700", fontSize: 15 },
  approveBtn: {
    flex: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: T.gold,
  },
  approveBtnDisabled: {
    opacity: 0.45,
  },
  approveBtnText: { color: "#000", fontWeight: "800", fontSize: 15 },
  statusBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 4,
  },
  statusBannerText: { fontSize: 13, fontWeight: "600" },
});
