import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { registerPushToken } from "./src/services/api";

import SignalsScreen from "./src/screens/ChatScreen";
import AssistantScreen from "./src/screens/AssistantScreen";
import DashboardScreen from "./src/screens/DashboardScreen";
import ActivityScreen from "./src/screens/ActivityScreen";
import KnowledgeScreen from "./src/screens/KnowledgeScreen";
import TradeInsightsScreen from "./src/screens/TradeInsightsScreen";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

const TABS = [
  { key: "signals", label: "Signals", icon: "pulse", iconO: "pulse-outline" },
  {
    key: "assistant",
    label: "Assistant",
    icon: "chatbubble-ellipses",
    iconO: "chatbubble-ellipses-outline",
  },
  {
    key: "dashboard",
    label: "Dashboard",
    icon: "bar-chart",
    iconO: "bar-chart-outline",
  },
  { key: "activity", label: "Activity", icon: "time", iconO: "time-outline" },
  {
    key: "knowledge",
    label: "Learn",
    icon: "library",
    iconO: "library-outline",
  },
];

const SCREENS = {
  signals: SignalsScreen,
  assistant: AssistantScreen,
  dashboard: DashboardScreen,
  activity: ActivityScreen,
  knowledge: KnowledgeScreen,
};

export default function App() {
  const [activeTab, setActiveTab] = useState("signals");
  const [detailScreen, setDetailScreen] = useState(null);
  const [pushToken, setPushToken] = useState(null);
  const [pushStatus, setPushStatus] = useState("idle");
  const [pushError, setPushError] = useState(null);
  const notifListener = useRef();
  const responseListener = useRef();

  useEffect(() => {
    registerForPush();
    notifListener.current = Notifications.addNotificationReceivedListener(
      () => {},
    );
    responseListener.current =
      Notifications.addNotificationResponseReceivedListener(() => {});
    return () => {
      notifListener.current?.remove();
      responseListener.current?.remove();
    };
  }, []);

  async function registerForPush() {
    if (!Device.isDevice) {
      console.log(
        "Push notifications require a physical device. Skipping registration.",
      );
      return;
    }

    try {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== "granted") {
        console.log("Push permissions not granted:", status);
        return;
      }

      if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync("kai-alerts", {
          name: "KAI Alerts",
          importance: Notifications.AndroidImportance.MAX,
          lightColor: "#D4AF37",
        });
      }

      const tokenResponse = await Notifications.getExpoPushTokenAsync();
      const token = tokenResponse?.data;
      console.log("Expo push token:", token);
      setPushToken(token);

      setPushStatus("registering");
      const result = await registerPushToken(token);
      console.log("Backend push registration result:", result);
      setPushStatus("registered");
    } catch (e) {
      const error = e?.response?.data || e.message || e;
      console.log("Push registration skipped:", error);
      setPushError(String(error));
      setPushStatus("failed");
    }
  }

  const ActiveScreen = SCREENS[activeTab];
  const statusBarHeight = Constants.statusBarHeight || 0;
  const isInDetails = detailScreen === "tradeInsights";

  const renderContent = () => {
    if (detailScreen === "tradeInsights") {
      return <TradeInsightsScreen onBack={() => setDetailScreen(null)} />;
    }
    if (activeTab === "activity") {
      return (
        <ActivityScreen
          onOpenTradeInsights={() => setDetailScreen("tradeInsights")}
        />
      );
    }
    return <ActiveScreen />;
  };

  return (
    <View style={[styles.container, { paddingTop: statusBarHeight }]}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="#0A0A0A"
        translucent
      />
      <View style={styles.content}>{renderContent()}</View>

      {/* Debug helper: shows push registration status on screen */}
      {/*
     <View style={styles.pushDebug}>
        <Text style={styles.pushDebugText}>push: {pushStatus}</Text>
        {pushToken ? (
          <Text style={styles.pushDebugText}>
            token: {pushToken.slice(0, 20)}...
          </Text>
        ) : null}
        {pushError ? (
          <Text style={styles.pushDebugText}>err: {pushError}</Text>
        ) : null}
      </View>
      */}

      {!isInDetails && (
        <View style={styles.tabBar}>
          {TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={styles.tabItem}
                onPress={() => setActiveTab(tab.key)}
                activeOpacity={0.7}>
                <Ionicons
                  name={isActive ? tab.icon : tab.iconO}
                  size={22}
                  color={isActive ? "#D4AF37" : "#555555"}
                />
                <Text
                  style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                  {tab.label}
                </Text>
                {isActive && <View style={styles.tabDot} />}
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0A0A0A" },
  content: { flex: 1 },
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#141414",
    borderTopWidth: 1,
    borderTopColor: "#2A2A2A",
    paddingBottom: Platform.OS === "ios" ? 24 : 10,
    paddingTop: 8,
    height: Platform.OS === "ios" ? 84 : 62,
  },
  tabItem: { flex: 1, alignItems: "center", justifyContent: "center", gap: 2 },
  tabLabel: {
    fontSize: 9,
    fontWeight: "600",
    color: "#555555",
    letterSpacing: 0.3,
  },
  tabLabelActive: { color: "#D4AF37" },
  tabDot: {
    position: "absolute",
    top: -8,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#D4AF37",
  },
  pushDebug: {
    position: "absolute",
    bottom: Platform.OS === "ios" ? 110 : 90,
    left: 8,
    right: 8,
    padding: 6,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.75)",
    zIndex: 10,
  },
  pushDebugText: {
    color: "#ffffff",
    fontSize: 10,
    lineHeight: 14,
  },
});
