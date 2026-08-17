/**
 * Assistant Screen - Personal chat with KAI
 * Features:
 * - Keyboard properly pushes input up
 * - Chat history persisted in AsyncStorage
 * - Clean message UI
 */
import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  StyleSheet,
  Animated,
  Keyboard,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { sendMessage, KAI_BASE_URL } from "../services/api";

const T = {
  bg: "#0A0A0A",
  surface: "#141414",
  card: "#1C1C1C",
  gold: "#D4AF37",
  goldDim: "#8B7320",
  goldGlow: "rgba(212,175,55,0.12)",
  text: "#FFFFFF",
  muted: "#888888",
  dim: "#444444",
  green: "#00C851",
  border: "#2A2A2A",
  red: "#FF4444",
};

const CHAT_STORAGE_KEY = "kai_chat_history";
const MAX_STORED_MESSAGES = 200;

const QUICK_PROMPTS = [
  "What's the market like right now?",
  "How is my account doing?",
  "Any open positions I should know about?",
  "Give me a market summary",
];

const Message = ({ item }) => {
  const isKai = item.role === "kai";
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(8)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={[
        styles.messageRow,
        isKai ? styles.messageRowKai : styles.messageRowUser,
        { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
      ]}>
      {isKai && (
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>K</Text>
        </View>
      )}
      <View
        style={[
          styles.bubble,
          isKai ? styles.bubbleKai : styles.bubbleUser,
          item.isError && styles.bubbleError,
        ]}>
        <Text style={[styles.bubbleText, !isKai && styles.bubbleTextUser]}>
          {item.text}
        </Text>
        <Text style={[styles.bubbleTime, !isKai && styles.bubbleTimeUser]}>
          {item.time}
        </Text>
      </View>
    </Animated.View>
  );
};

export default function AssistantScreen() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showQuickPrompts, setShowQuickPrompts] = useState(true);
  const flatListRef = useRef(null);

  // Load chat history on mount
  useEffect(() => {
    loadChatHistory();
  }, []);

  const loadChatHistory = async () => {
    try {
      const stored = await AsyncStorage.getItem(CHAT_STORAGE_KEY);
      if (stored) {
        const history = JSON.parse(stored);
        setMessages(history);
        setShowQuickPrompts(history.length <= 1);
      } else {
        // First time — show welcome message
        const welcome = {
          id: "0",
          role: "kai",
          text: "Hey! I'm KAI, your personal AI assistant. I can help you with trading analysis, draft emails, plan your day, do research — basically anything you need. What's on your mind?",
          time: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        };
        setMessages([welcome]);
        await AsyncStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify([welcome]));
      }
    } catch (e) {
      console.log("Chat history load error:", e);
    }
  };

  const saveChatHistory = async (msgs) => {
    try {
      // Keep only last MAX_STORED_MESSAGES messages
      const toStore = msgs.slice(-MAX_STORED_MESSAGES);
      await AsyncStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(toStore));
    } catch (e) {
      console.log("Chat history save error:", e);
    }
  };

  const clearChatHistory = async () => {
    const welcome = {
      id: Date.now().toString(),
      role: "kai",
      text: "Chat cleared! Fresh start. What do you need?",
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
    setMessages([welcome]);
    setShowQuickPrompts(true);
    await AsyncStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify([welcome]));
  };

  const scrollToBottom = () => {
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const handleSend = async (text) => {
    const msgText = (text || input).trim();
    if (!msgText || loading) return;

    Keyboard.dismiss();
    setShowQuickPrompts(false);

    const userMsg = {
      id: Date.now().toString(),
      role: "user",
      text: msgText,
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");
    setLoading(true);
    saveChatHistory(updatedMessages);
    scrollToBottom();

    try {
      const data = await sendMessage(msgText);
      const kaiMsg = {
        id: (Date.now() + 1).toString(),
        role: "kai",
        text: data.kai,
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      const finalMessages = [...updatedMessages, kaiMsg];
      setMessages(finalMessages);
      saveChatHistory(finalMessages);
    } catch (e) {
      const backendError =
        e?.response?.data?.detail ||
        e?.response?.data?.error ||
        e?.message ||
        "unknown error";
      const errMsg = {
        id: (Date.now() + 1).toString(),
        role: "kai",
        isError: true,
        text: `I couldn't get a reply from the backend right now.\nServer: ${KAI_BASE_URL}\nError: ${backendError}`,
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      const finalMessages = [...updatedMessages, errMsg];
      setMessages(finalMessages);
      saveChatHistory(finalMessages);
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerAvatar}>
            <Text style={styles.headerAvatarText}>K</Text>
          </View>
          <View>
            <Text style={styles.headerName}>KAI</Text>
            <View style={styles.onlineRow}>
              <View style={styles.onlineDot} />
              <Text style={styles.onlineText}>Personal Assistant</Text>
            </View>
          </View>
        </View>
        <TouchableOpacity onPress={clearChatHistory} style={styles.clearBtn}>
          <Ionicons name="trash-outline" size={18} color={T.muted} />
        </TouchableOpacity>
      </View>

      {/* Messages + Input wrapped together in KeyboardAvoidingView */}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}>
        {/* Messages List */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messagesList}
          renderItem={({ item }) => <Message item={item} />}
          onContentSizeChange={scrollToBottom}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          ListFooterComponent={
            loading ? (
              <View style={styles.typingRow}>
                <View style={styles.typingBubble}>
                  <ActivityIndicator size="small" color={T.gold} />
                  <Text style={styles.typingText}>KAI is thinking...</Text>
                </View>
              </View>
            ) : null
          }
        />

        {/* Quick prompts */}
        {showQuickPrompts && !loading && (
          <View style={styles.quickPromptsContainer}>
            <Text style={styles.quickPromptsLabel}>Try asking</Text>
            <View style={styles.quickPromptsGrid}>
              {QUICK_PROMPTS.map((prompt, i) => (
                <TouchableOpacity
                  key={i}
                  style={styles.quickPrompt}
                  onPress={() => handleSend(prompt)}>
                  <Text style={styles.quickPromptText}>{prompt}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Input bar */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Ask KAI anything..."
            placeholderTextColor={T.dim}
            multiline
            maxLength={1000}
            onFocus={() => {
              scrollToBottom();
              setTimeout(() => scrollToBottom(), 200);
              setTimeout(() => scrollToBottom(), 500);
            }}
          />
          <TouchableOpacity
            style={[
              styles.sendBtn,
              (!input.trim() || loading) && styles.sendBtnDisabled,
            ]}
            onPress={() => handleSend()}
            disabled={!input.trim() || loading}>
            <Ionicons
              name="send"
              size={18}
              color={input.trim() && !loading ? "#000" : T.dim}
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  flex: { flex: 1 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: T.surface,
    borderBottomWidth: 1,
    borderBottomColor: T.border,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  headerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: T.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  headerAvatarText: { fontSize: 20, fontWeight: "800", color: "#000" },
  headerName: { fontSize: 17, fontWeight: "700", color: T.text },
  onlineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 2,
  },
  onlineDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: T.green },
  onlineText: { fontSize: 12, color: T.muted },
  clearBtn: { padding: 8 },

  messagesList: { padding: 16, paddingBottom: 8 },
  messageRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginBottom: 12,
    gap: 8,
  },
  messageRowKai: {},
  messageRowUser: { flexDirection: "row-reverse" },

  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: T.gold,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  avatarText: { fontSize: 14, fontWeight: "800", color: "#000" },

  bubble: {
    maxWidth: "78%",
    borderRadius: 20,
    padding: 13,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  bubbleKai: {
    backgroundColor: T.card,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: T.border,
  },
  bubbleUser: { backgroundColor: T.gold, borderBottomRightRadius: 4 },
  bubbleError: { borderColor: T.red, borderWidth: 1 },
  bubbleText: { fontSize: 15, color: T.text, lineHeight: 22 },
  bubbleTextUser: { color: "#000", fontWeight: "500" },
  bubbleTime: {
    fontSize: 10,
    color: T.muted,
    marginTop: 5,
    alignSelf: "flex-end",
  },
  bubbleTimeUser: { color: "rgba(0,0,0,0.4)" },

  typingRow: { paddingHorizontal: 16, paddingBottom: 8 },
  typingBubble: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    backgroundColor: T.card,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: T.border,
  },
  typingText: { color: T.muted, fontSize: 13 },

  quickPromptsContainer: { paddingHorizontal: 16, paddingBottom: 8 },
  quickPromptsLabel: {
    fontSize: 11,
    color: T.muted,
    marginBottom: 8,
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  quickPromptsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  quickPrompt: {
    backgroundColor: T.surface,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: T.border,
  },
  quickPromptText: { fontSize: 13, color: T.muted },

  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    padding: 12,
    paddingBottom: Platform.OS === "android" ? 35 : 12,
    backgroundColor: T.surface,
    borderTopWidth: 1,
    borderTopColor: T.border,
  },
  input: {
    flex: 1,
    backgroundColor: T.card,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 11,
    color: T.text,
    fontSize: 15,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: T.border,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: T.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnDisabled: { backgroundColor: T.card },
});
