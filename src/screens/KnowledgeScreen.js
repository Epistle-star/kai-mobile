/**
 * Knowledge Screen - Feed KAI with learning material
 * Upload PDFs, paste text, add YouTube links, write trading rules
 */
import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, ActivityIndicator, Alert, Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import { KAI_BASE_URL } from '../services/api';

const T = {
  bg: '#0A0A0A', surface: '#141414', card: '#1C1C1C',
  gold: '#D4AF37', goldDim: '#8B7320', goldGlow: 'rgba(212,175,55,0.12)',
  text: '#FFFFFF', muted: '#888888', dim: '#444444',
  green: '#00C851', greenDim: 'rgba(0,200,81,0.12)',
  red: '#FF4444', redDim: 'rgba(255,68,68,0.12)',
  border: '#2A2A2A',
};

const KNOWLEDGE_TYPES = [
  { key: 'text',    label: 'Paste Text',     icon: 'document-text-outline', desc: 'Trading rules, strategies, notes' },
  { key: 'youtube', label: 'YouTube Link',   icon: 'logo-youtube',          desc: 'Trading videos and tutorials' },
  { key: 'url',     label: 'Website URL',    icon: 'globe-outline',         desc: 'Articles and blog posts' },
];

export default function KnowledgeScreen() {
  const [activeType, setActiveType] = useState('text');
  const [inputText, setInputText] = useState('');
  const [sourceLabel, setSourceLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => { loadStats(); }, []);

  const loadStats = async () => {
    try {
      const res = await axios.get(`${KAI_BASE_URL}/kai/knowledge`, { timeout: 10000 });
      setStats(res.data);
    } catch (e) {
      setStats(null);
    } finally {
      setLoadingStats(false);
    }
  };

  const handleSubmit = async () => {
    if (!inputText.trim()) {
      Alert.alert('Empty', 'Please enter some content first.');
      return;
    }

    setLoading(true);
    try {
      let payload = {};

      if (activeType === 'text') {
        payload = {
          text: inputText.trim(),
          source: sourceLabel.trim() || 'manual_input',
          tags: 'text,manual',
        };
      } else if (activeType === 'youtube') {
        payload = {
          text: `YouTube resource for KAI to reference: ${inputText.trim()}\nSource label: ${sourceLabel || 'youtube_video'}`,
          source: sourceLabel.trim() || 'youtube_link',
          tags: 'youtube,video',
        };
      } else if (activeType === 'url') {
        payload = {
          text: `Web resource: ${inputText.trim()}\nKAI should reference this URL for context: ${sourceLabel || 'web_article'}`,
          source: sourceLabel.trim() || 'web_article',
          tags: 'url,web',
        };
      }

      await axios.post(`${KAI_BASE_URL}/kai/knowledge`, payload, { timeout: 15000 });

      Alert.alert('✅ Added!', `KAI has learned from "${sourceLabel || 'your input'}". It will use this knowledge in future analysis.`);
      setInputText('');
      setSourceLabel('');
      loadStats();

    } catch (e) {
      Alert.alert('Error', 'Could not reach KAI server. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const placeholder = {
    text: 'Paste your trading strategy, rules, or notes here...\n\nExample:\n"Only trade with the trend. Wait for EMA crossover confirmation. Never risk more than 1% per trade..."',
    youtube: 'Paste the YouTube URL here...\n\nExample:\nhttps://youtube.com/watch?v=...',
    url: 'Paste the website URL here...\n\nExample:\nhttps://investopedia.com/article/...',
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Knowledge Feed</Text>
          <Text style={styles.headerSub}>Teach KAI what you know</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

        {/* Stats card */}
        <View style={styles.statsCard}>
          {loadingStats ? (
            <ActivityIndicator size="small" color={T.gold} />
          ) : stats ? (
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.total_chunks || 0}</Text>
                <Text style={styles.statLabel}>Chunks</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.sources?.length || 0}</Text>
                <Text style={styles.statLabel}>Sources</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: T.green }]}>Active</Text>
                <Text style={styles.statLabel}>Status</Text>
              </View>
            </View>
          ) : (
            <Text style={styles.statsOffline}>Backend offline — connect to see stats</Text>
          )}
        </View>

        {/* Type selector */}
        <Text style={styles.sectionLabel}>What are you adding?</Text>
        <View style={styles.typeRow}>
          {KNOWLEDGE_TYPES.map(type => (
            <TouchableOpacity
              key={type.key}
              style={[styles.typeCard, activeType === type.key && styles.typeCardActive]}
              onPress={() => setActiveType(type.key)}
            >
              <Ionicons
                name={type.icon}
                size={22}
                color={activeType === type.key ? T.gold : T.muted}
              />
              <Text style={[styles.typeLabel, activeType === type.key && styles.typeLabelActive]}>
                {type.label}
              </Text>
              <Text style={styles.typeDesc}>{type.desc}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Source label */}
        <Text style={styles.sectionLabel}>Give it a name (optional)</Text>
        <TextInput
          style={styles.sourceInput}
          value={sourceLabel}
          onChangeText={setSourceLabel}
          placeholder='e.g. "My Scalping Strategy" or "ICT Concepts"'
          placeholderTextColor={T.dim}
        />

        {/* Main input */}
        <Text style={styles.sectionLabel}>
          {activeType === 'text' ? 'Your content' :
           activeType === 'youtube' ? 'YouTube URL' : 'Website URL'}
        </Text>
        <TextInput
          style={styles.mainInput}
          value={inputText}
          onChangeText={setInputText}
          placeholder={placeholder[activeType]}
          placeholderTextColor={T.dim}
          multiline={activeType === 'text'}
          numberOfLines={activeType === 'text' ? 8 : 2}
          autoCapitalize="none"
          autoCorrect={activeType === 'text'}
        />

        {/* Submit button */}
        <TouchableOpacity
          style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#000" />
          ) : (
            <>
              <Ionicons name="brain-outline" size={20} color="#000" />
              <Text style={styles.submitBtnText}>Teach KAI</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Existing sources */}
        {stats?.sources?.length > 0 && (
          <>
            <Text style={[styles.sectionLabel, { marginTop: 24 }]}>
              What KAI knows
            </Text>
            {stats.sources.map((s, i) => (
              <View key={i} style={styles.sourceCard}>
                <View style={styles.sourceCardLeft}>
                  <Ionicons
                    name={s.source.includes('youtube') ? 'logo-youtube' :
                          s.source.includes('http') ? 'globe-outline' : 'document-text-outline'}
                    size={16}
                    color={T.gold}
                  />
                  <Text style={styles.sourceName} numberOfLines={1}>{s.source}</Text>
                </View>
                <Text style={styles.sourceChunks}>{s.chunks} chunks</Text>
              </View>
            ))}
          </>
        )}

        {/* Tips */}
        <View style={styles.tipsCard}>
          <Text style={styles.tipsTitle}>💡 What to teach KAI</Text>
          <Text style={styles.tipText}>• Your personal trading rules and risk management</Text>
          <Text style={styles.tipText}>• Strategies you want KAI to follow</Text>
          <Text style={styles.tipText}>• Market insights or analysis you've written</Text>
          <Text style={styles.tipText}>• Paste summaries from trading books</Text>
          <Text style={styles.tipText}>• Your trade journal notes and lessons learned</Text>
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  scroll: { padding: 16, paddingBottom: 40 },

  header: {
    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12,
    backgroundColor: T.surface, borderBottomWidth: 1, borderBottomColor: T.border,
  },
  headerTitle: { fontSize: 26, fontWeight: '800', color: T.text, letterSpacing: -0.5 },
  headerSub: { fontSize: 13, color: T.muted, marginTop: 2 },

  statsCard: {
    backgroundColor: T.surface, borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: T.border, marginBottom: 20,
    alignItems: 'center',
  },
  statsRow: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  statItem: { flex: 1, alignItems: 'center', gap: 4 },
  statValue: { fontSize: 22, fontWeight: '800', color: T.gold },
  statLabel: { fontSize: 11, color: T.muted },
  statDivider: { width: 1, height: 32, backgroundColor: T.border },
  statsOffline: { color: T.muted, fontSize: 13 },

  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: T.muted,
    letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10,
  },

  typeRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  typeCard: {
    flex: 1, backgroundColor: T.surface, borderRadius: 14, padding: 12,
    alignItems: 'center', gap: 6, borderWidth: 1, borderColor: T.border,
  },
  typeCardActive: { borderColor: T.goldDim, backgroundColor: T.goldGlow },
  typeLabel: { fontSize: 11, fontWeight: '700', color: T.muted, textAlign: 'center' },
  typeLabelActive: { color: T.gold },
  typeDesc: { fontSize: 9, color: T.dim, textAlign: 'center', lineHeight: 13 },

  sourceInput: {
    backgroundColor: T.card, borderRadius: 14, paddingHorizontal: 14,
    paddingVertical: 12, color: T.text, fontSize: 14,
    borderWidth: 1, borderColor: T.border, marginBottom: 16,
  },

  mainInput: {
    backgroundColor: T.card, borderRadius: 14, paddingHorizontal: 14,
    paddingVertical: 12, color: T.text, fontSize: 14,
    borderWidth: 1, borderColor: T.border, marginBottom: 20,
    minHeight: 120, textAlignVertical: 'top',
  },

  submitBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 10, backgroundColor: T.gold, borderRadius: 16, paddingVertical: 15,
    marginBottom: 8,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { fontSize: 16, fontWeight: '800', color: '#000' },

  sourceCard: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: T.surface, borderRadius: 12, padding: 12,
    borderWidth: 1, borderColor: T.border, marginBottom: 8,
  },
  sourceCardLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  sourceName: { fontSize: 13, color: T.text, flex: 1 },
  sourceChunks: { fontSize: 11, color: T.muted },

  tipsCard: {
    backgroundColor: T.surface, borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: T.border, marginTop: 16, gap: 6,
  },
  tipsTitle: { fontSize: 14, fontWeight: '700', color: T.gold, marginBottom: 4 },
  tipText: { fontSize: 13, color: T.muted, lineHeight: 20 },
});
