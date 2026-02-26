import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Platform, StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { registerPushToken } from './src/services/api';

import SignalsScreen from './src/screens/ChatScreen';
import AssistantScreen from './src/screens/AssistantScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import ActivityScreen from './src/screens/ActivityScreen';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

const TABS = [
  { key: 'signals',   label: 'Signals',   icon: 'pulse',              iconO: 'pulse-outline' },
  { key: 'assistant', label: 'Assistant', icon: 'chatbubble-ellipses', iconO: 'chatbubble-ellipses-outline' },
  { key: 'dashboard', label: 'Dashboard', icon: 'bar-chart',           iconO: 'bar-chart-outline' },
  { key: 'activity',  label: 'Activity',  icon: 'time',                iconO: 'time-outline' },
];

const SCREENS = {
  signals:   SignalsScreen,
  assistant: AssistantScreen,
  dashboard: DashboardScreen,
  activity:  ActivityScreen,
};

const T = {
  bg: '#0A0A0A', surface: '#141414',
  gold: '#D4AF37', muted: '#555555',
  border: '#2A2A2A', text: '#FFFFFF',
};

export default function App() {
  const [activeTab, setActiveTab] = useState('signals');
  const notifListener = useRef();
  const responseListener = useRef();

  useEffect(() => {
    registerForPush();
    notifListener.current = Notifications.addNotificationReceivedListener(() => {});
    responseListener.current = Notifications.addNotificationResponseReceivedListener(() => {});
    return () => {
      Notifications.removeNotificationSubscription(notifListener.current);
      Notifications.removeNotificationSubscription(responseListener.current);
    };
  }, []);

  async function registerForPush() {
    if (!Device.isDevice) return;
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') return;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('kai-alerts', {
        name: 'KAI Alerts',
        importance: Notifications.AndroidImportance.MAX,
        lightColor: '#D4AF37',
      });
    }
    try {
      const token = (await Notifications.getExpoPushTokenAsync()).data;
      await registerPushToken(token);
    } catch (e) {}
  }

  const ActiveScreen = SCREENS[activeTab];
  const statusBarHeight = Constants.statusBarHeight || 0;

  return (
    <View style={[styles.container, { paddingTop: statusBarHeight }]}>
      <StatusBar barStyle="light-content" backgroundColor={T.bg} translucent />

      {/* Screen Content */}
      <View style={styles.content}>
        <ActiveScreen />
      </View>

      {/* Custom Tab Bar */}
      <View style={styles.tabBar}>
        {TABS.map(tab => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={styles.tabItem}
              onPress={() => setActiveTab(tab.key)}
              activeOpacity={0.7}
            >
              <Ionicons
                name={isActive ? tab.icon : tab.iconO}
                size={23}
                color={isActive ? T.gold : T.muted}
              />
              <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                {tab.label}
              </Text>
              {isActive && <View style={styles.tabDot} />}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0A' },
  content: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#141414',
    borderTopWidth: 1,
    borderTopColor: '#2A2A2A',
    paddingBottom: Platform.OS === 'ios' ? 24 : 10,
    paddingTop: 10,
    height: Platform.OS === 'ios' ? 84 : 65,
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabLabel: { fontSize: 10, fontWeight: '600', color: '#555555', letterSpacing: 0.3 },
  tabLabelActive: { color: '#D4AF37' },
  tabDot: {
    position: 'absolute', top: -10,
    width: 4, height: 4, borderRadius: 2, backgroundColor: '#D4AF37',
  },
});
