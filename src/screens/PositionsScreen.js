/**
 * src/screens/PositionsScreen.js
 * Open positions — see all live trades, close them from the app.
 */

import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getPositions, closePosition } from "../services/api";
import { THEME } from "../theme";

export default function PositionsScreen() {
  const [positions, setPositions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [closing, setClosing] = useState(null);

  useEffect(() => {
    loadPositions();
  }, []);

  const loadPositions = async () => {
    try {
      const data = await getPositions();
      setPositions(data.positions || []);
    } catch (e) {
      console.log("Positions error:", e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadPositions();
  };

  const handleClose = (position) => {
    Alert.alert(
      "Close Position",
      `Close ${position.type} ${position.volume} lots on ${position.symbol}?\nCurrent P&L: ${position.profit >= 0 ? "+" : ""}${position.profit.toFixed(2)}`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Close",
          style: "destructive",
          onPress: async () => {
            setClosing(position.ticket);
            try {
              await closePosition(position.ticket);
              await loadPositions();
            } catch (e) {
              Alert.alert("Error", "Could not close position. Try again.");
            } finally {
              setClosing(null);
            }
          },
        },
      ],
    );
  };

  const totalProfit = positions.reduce((sum, p) => sum + p.profit, 0);

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={THEME.gold} />
        </View>
      </View>
    );
  }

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
          <Text style={styles.headerTitle}>Open Positions</Text>
          <TouchableOpacity onPress={onRefresh}>
            <Ionicons name="refresh-outline" size={22} color={THEME.gold} />
          </TouchableOpacity>
        </View>

        {/* Summary */}
        {positions.length > 0 && (
          <View style={styles.summaryCard}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Open Trades</Text>
              <Text style={styles.summaryValue}>{positions.length}</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Total P&L</Text>
              <Text
                style={[
                  styles.summaryValue,
                  { color: totalProfit >= 0 ? THEME.green : THEME.red },
                ]}>
                {totalProfit >= 0 ? "+" : ""}
                {totalProfit.toFixed(2)}
              </Text>
            </View>
          </View>
        )}

        {/* Position Cards */}
        {positions.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons
              name="trending-up-outline"
              size={48}
              color={THEME.textDim}
            />
            <Text style={styles.emptyTitle}>No Open Positions</Text>
            <Text style={styles.emptySubtitle}>
              KAI will notify you when it spots a setup
            </Text>
          </View>
        ) : (
          positions.map((pos) => {
            const isProfit = pos.profit >= 0;
            const isBuy = pos.type === "BUY";
            return (
              <View key={pos.ticket} style={styles.positionCard}>
                {/* Card Header */}
                <View style={styles.positionHeader}>
                  <View style={styles.positionLeft}>
                    <View
                      style={[
                        styles.directionBadge,
                        {
                          backgroundColor: isBuy
                            ? THEME.greenDim
                            : THEME.redDim,
                        },
                      ]}>
                      <Ionicons
                        name={isBuy ? "arrow-up" : "arrow-down"}
                        size={12}
                        color={isBuy ? THEME.green : THEME.red}
                      />
                      <Text
                        style={[
                          styles.directionText,
                          { color: isBuy ? THEME.green : THEME.red },
                        ]}>
                        {pos.type}
                      </Text>
                    </View>
                    <Text style={styles.positionSymbol}>{pos.symbol}</Text>
                  </View>
                  <Text
                    style={[
                      styles.positionProfit,
                      { color: isProfit ? THEME.green : THEME.red },
                    ]}>
                    {isProfit ? "+" : ""}
                    {pos.profit.toFixed(2)}
                  </Text>
                </View>

                {/* Card Details */}
                <View style={styles.positionDetails}>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Volume</Text>
                    <Text style={styles.detailValue}>{pos.volume} lots</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Open Price</Text>
                    <Text style={styles.detailValue}>{pos.open_price}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Current</Text>
                    <Text style={styles.detailValue}>{pos.current_price}</Text>
                  </View>
                </View>

                <View style={styles.positionDetails}>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Stop Loss</Text>
                    <Text style={[styles.detailValue, { color: THEME.red }]}>
                      {pos.sl || "None"}
                    </Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Take Profit</Text>
                    <Text style={[styles.detailValue, { color: THEME.green }]}>
                      {pos.tp || "None"}
                    </Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Ticket</Text>
                    <Text style={styles.detailValue}>#{pos.ticket}</Text>
                  </View>
                </View>

                {/* Close Button */}
                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={() => handleClose(pos)}
                  disabled={closing === pos.ticket}>
                  {closing === pos.ticket ? (
                    <ActivityIndicator size="small" color={THEME.red} />
                  ) : (
                    <>
                      <Ionicons
                        name="close-circle-outline"
                        size={16}
                        color={THEME.red}
                      />
                      <Text style={styles.closeBtnText}>Close Position</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg },
  scroll: { padding: 16, paddingBottom: 32 },
  loadingContainer: { flex: 1, alignItems: "center", justifyContent: "center" },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: THEME.text,
    letterSpacing: -0.5,
  },

  summaryCard: {
    backgroundColor: THEME.surface,
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 20,
  },
  summaryItem: { flex: 1, alignItems: "center", gap: 4 },
  summaryLabel: { fontSize: 12, color: THEME.textMuted },
  summaryValue: { fontSize: 22, fontWeight: "800", color: THEME.text },
  summaryDivider: { width: 1, height: 40, backgroundColor: THEME.border },

  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
    gap: 12,
  },
  emptyTitle: { fontSize: 20, fontWeight: "700", color: THEME.text },
  emptySubtitle: { fontSize: 14, color: THEME.textMuted, textAlign: "center" },

  positionCard: {
    backgroundColor: THEME.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 12,
  },
  positionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  positionLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  directionBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  directionText: { fontSize: 12, fontWeight: "800", letterSpacing: 0.5 },
  positionSymbol: { fontSize: 18, fontWeight: "800", color: THEME.text },
  positionProfit: { fontSize: 20, fontWeight: "800" },

  positionDetails: {
    flexDirection: "row",
    marginBottom: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  detailItem: { flex: 1, gap: 4 },
  detailLabel: { fontSize: 11, color: THEME.textMuted },
  detailValue: { fontSize: 13, fontWeight: "600", color: THEME.text },

  closeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.red,
    backgroundColor: THEME.redDim,
    marginTop: 4,
  },
  closeBtnText: { color: THEME.red, fontWeight: "700", fontSize: 14 },
});
