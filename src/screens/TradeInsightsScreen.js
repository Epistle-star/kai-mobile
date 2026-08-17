import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getTradeInsights } from "../services/api";

const T = {
  bg: "#0A0A0A",
  surface: "#141414",
  card: "#1C1C1C",
  gold: "#D4AF37",
  text: "#FFFFFF",
  muted: "#888888",
  border: "#2A2A2A",
  green: "#00C851",
  red: "#FF4444",
  yellow: "#FFB300",
};

const RANGE_OPTIONS = [
  { key: "daily", label: "Daily" },
  { key: "weekly", label: "Weekly" },
  { key: "monthly", label: "Monthly" },
];

function compactLabel(label = "") {
  if (!label) return "--";
  if (label.length <= 7) return label;
  return label.slice(-5);
}

function PnlBars({ data = [] }) {
  const maxAbs = Math.max(1, ...data.map((d) => Math.abs(Number(d.pnl || 0))));

  return (
    <View style={styles.chartWrap}>
      {data.length === 0 ? (
        <Text style={styles.emptyText}>No closed-trade data yet.</Text>
      ) : (
        <View style={styles.chartRow}>
          {data.map((item, idx) => {
            const pnl = Number(item.pnl || 0);
            const height = Math.max(
              8,
              Math.round((Math.abs(pnl) / maxAbs) * 92),
            );
            const color = pnl >= 0 ? T.green : T.red;
            return (
              <View key={`${item.label}-${idx}`} style={styles.barCol}>
                <Text style={[styles.barValue, { color }]}>
                  {pnl >= 0 ? `+${pnl.toFixed(2)}` : pnl.toFixed(2)}
                </Text>
                <View style={styles.barTrack}>
                  <View
                    style={[styles.barFill, { height, backgroundColor: color }]}
                  />
                </View>
                <Text style={styles.barLabel}>{compactLabel(item.label)}</Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

function StatCard({ title, value, tone = "normal" }) {
  const color =
    tone === "good"
      ? T.green
      : tone === "bad"
        ? T.red
        : tone === "warn"
          ? T.yellow
          : T.text;
  return (
    <View style={styles.statCard}>
      <Text style={styles.statTitle}>{title}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
    </View>
  );
}

export default function TradeInsightsScreen({ onBack }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [range, setRange] = useState("daily");
  const [insights, setInsights] = useState({
    summary: {},
    daily: [],
    weekly: [],
    monthly: [],
    recent_trades: [],
    latest_weekly_checkpoint: null,
  });

  const loadInsights = async () => {
    try {
      const data = await getTradeInsights();
      setInsights({
        summary: data?.summary || {},
        daily: data?.daily || [],
        weekly: data?.weekly || [],
        monthly: data?.monthly || [],
        recent_trades: data?.recent_trades || [],
        latest_weekly_checkpoint: data?.latest_weekly_checkpoint || null,
      });
    } catch (e) {
      console.log("Trade insights load error:", e?.message || e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadInsights();
  }, []);

  const chartData = useMemo(() => {
    if (range === "weekly") return insights.weekly || [];
    if (range === "monthly") return insights.monthly || [];
    return insights.daily || [];
  }, [range, insights]);

  const checkpoint = insights.latest_weekly_checkpoint || {};
  const summary = insights.summary || {};

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={T.gold} />
          <Text style={styles.loadingText}>Loading trade insights...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={T.gold} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Trade Insights</Text>
        <TouchableOpacity
          onPress={() => {
            setRefreshing(true);
            loadInsights();
          }}>
          <Ionicons name="refresh-outline" size={22} color={T.gold} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadInsights();
            }}
            tintColor={T.gold}
          />
        }>
        <View style={styles.rangeRow}>
          {RANGE_OPTIONS.map((r) => (
            <TouchableOpacity
              key={r.key}
              onPress={() => setRange(r.key)}
              style={[
                styles.rangeBtn,
                range === r.key && styles.rangeBtnActive,
              ]}>
              <Text
                style={[
                  styles.rangeText,
                  range === r.key && styles.rangeTextActive,
                ]}>
                {r.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <PnlBars data={chartData} />

        <View style={styles.statGrid}>
          <StatCard
            title="Win Rate"
            value={`${Number(summary.win_rate || 0).toFixed(1)}%`}
            tone={Number(summary.win_rate || 0) >= 55 ? "good" : "warn"}
          />
          <StatCard
            title="Expectancy"
            value={`${Number(summary.expectancy_per_trade || 0) >= 0 ? "+" : ""}${Number(summary.expectancy_per_trade || 0).toFixed(3)}`}
            tone={
              Number(summary.expectancy_per_trade || 0) >= 0 ? "good" : "bad"
            }
          />
          <StatCard
            title="Net PnL"
            value={`${Number(summary.net_pnl || 0) >= 0 ? "+" : ""}${Number(summary.net_pnl || 0).toFixed(2)}`}
            tone={Number(summary.net_pnl || 0) >= 0 ? "good" : "bad"}
          />
          <StatCard
            title="Closed Trades"
            value={`${Number(summary.total_trades || 0)}`}
          />
        </View>

        <View style={styles.weeklyCard}>
          <Text style={styles.sectionTitle}>Weekly Consistency Checkpoint</Text>
          <Text style={styles.weeklyLine}>
            Win rate:{" "}
            <Text style={styles.gold}>
              {Number(checkpoint.win_rate || 0).toFixed(1)}%
            </Text>
          </Text>
          <Text style={styles.weeklyLine}>
            Expectancy/trade:{" "}
            <Text style={styles.gold}>
              {Number(checkpoint.expectancy_per_trade || 0) >= 0 ? "+" : ""}
              {Number(checkpoint.expectancy_per_trade || 0).toFixed(3)}
            </Text>
          </Text>
          <Text style={styles.weeklyLine}>
            Max losing streak:{" "}
            <Text style={styles.gold}>
              {Number(checkpoint.max_losing_streak || 0)}
            </Text>
          </Text>
          <Text style={styles.weeklyLine}>
            Confluence pass rate:{" "}
            <Text style={styles.gold}>
              {Number(checkpoint.confluence_pass_rate || 0).toFixed(1)}%
            </Text>
          </Text>
        </View>

        <View style={styles.tableCard}>
          <Text style={styles.sectionTitle}>Last 20 Closed Trades</Text>
          {(insights.recent_trades || []).length === 0 ? (
            <Text style={styles.emptyText}>No closed trades yet.</Text>
          ) : (
            (insights.recent_trades || []).map((t) => {
              const pnl = Number(t.profit_loss || 0);
              return (
                <View key={`${t.id}-${t.closed_at}`} style={styles.rowItem}>
                  <View style={styles.rowLeft}>
                    <Text style={styles.rowSymbol}>
                      {t.symbol} {t.direction}
                    </Text>
                    <Text style={styles.rowMeta}>
                      Conf {t.confidence}/10 | {t.session_block || "--"}
                    </Text>
                    <Text style={styles.rowReason} numberOfLines={1}>
                      {t.confluence_reason || "No reason captured"}
                    </Text>
                  </View>
                  <View style={styles.rowRight}>
                    <Text
                      style={[
                        styles.rowPnl,
                        { color: pnl >= 0 ? T.green : T.red },
                      ]}>
                      {pnl >= 0 ? "+" : ""}
                      {pnl.toFixed(2)}
                    </Text>
                    <Text style={styles.rowOutcome}>{t.outcome}</Text>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  loadingWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  loadingText: { color: T.muted, fontSize: 13 },
  scroll: { padding: 16, paddingBottom: 28 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: T.border,
    backgroundColor: T.surface,
  },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  backText: { color: T.gold, fontWeight: "700", fontSize: 13 },
  headerTitle: { color: T.text, fontSize: 18, fontWeight: "800" },

  rangeRow: {
    flexDirection: "row",
    backgroundColor: T.surface,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: T.border,
    marginBottom: 14,
  },
  rangeBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 10,
  },
  rangeBtnActive: { backgroundColor: T.card },
  rangeText: { color: T.muted, fontWeight: "600", fontSize: 12 },
  rangeTextActive: { color: T.gold },

  chartWrap: {
    backgroundColor: T.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: T.border,
    padding: 12,
    marginBottom: 14,
  },
  chartRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 6,
    minHeight: 132,
  },
  barCol: { flex: 1, alignItems: "center" },
  barTrack: {
    width: "70%",
    height: 96,
    borderRadius: 8,
    justifyContent: "flex-end",
    backgroundColor: "#101010",
    borderWidth: 1,
    borderColor: T.border,
  },
  barFill: { width: "100%", borderRadius: 8 },
  barLabel: { color: T.muted, fontSize: 10, marginTop: 5 },
  barValue: { fontSize: 10, fontWeight: "700", marginBottom: 4 },

  statGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 14,
  },
  statCard: {
    width: "48%",
    backgroundColor: T.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: T.border,
    padding: 12,
  },
  statTitle: { color: T.muted, fontSize: 11 },
  statValue: { color: T.text, fontSize: 18, fontWeight: "800", marginTop: 4 },

  weeklyCard: {
    backgroundColor: T.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: T.border,
    padding: 12,
    marginBottom: 14,
    gap: 3,
  },
  sectionTitle: {
    color: T.text,
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 6,
  },
  weeklyLine: { color: T.muted, fontSize: 12 },
  gold: { color: T.gold, fontWeight: "700" },

  tableCard: {
    backgroundColor: T.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: T.border,
    padding: 12,
  },
  rowItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: T.border,
    paddingVertical: 9,
  },
  rowLeft: { flex: 1, paddingRight: 8 },
  rowRight: { alignItems: "flex-end", justifyContent: "center" },
  rowSymbol: { color: T.text, fontWeight: "700", fontSize: 12 },
  rowMeta: { color: T.muted, fontSize: 11, marginTop: 2 },
  rowReason: { color: T.muted, fontSize: 10, marginTop: 3 },
  rowPnl: { fontSize: 13, fontWeight: "800" },
  rowOutcome: { color: T.muted, fontSize: 10, marginTop: 2 },
  emptyText: { color: T.muted, fontSize: 12 },
});
