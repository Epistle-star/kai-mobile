/**
 * src/theme.js
 * KAI design system — dark with gold accents
 */

export const THEME = {
  // Backgrounds
  bg: '#0A0A0A',
  surface: '#141414',
  card: '#1C1C1C',
  cardAlt: '#222222',

  // Gold palette
  gold: '#D4AF37',
  goldLight: '#F0D060',
  goldDim: '#8B7320',
  goldGlow: 'rgba(212, 175, 55, 0.15)',

  // Text
  text: '#FFFFFF',
  textMuted: '#888888',
  textDim: '#555555',

  // Status colors
  green: '#00C851',
  greenDim: 'rgba(0, 200, 81, 0.15)',
  red: '#FF4444',
  redDim: 'rgba(255, 68, 68, 0.15)',
  yellow: '#FFB300',
  yellowDim: 'rgba(255, 179, 0, 0.15)',

  // Borders
  border: '#2A2A2A',
  borderLight: '#333333',

  // Typography
  fontMono: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
};

import { Platform } from 'react-native';

export const SIGNAL_COLOR = (signal) => {
  if (signal === 'BUY') return THEME.green;
  if (signal === 'SELL') return THEME.red;
  return THEME.textMuted;
};

export const SIGNAL_BG = (signal) => {
  if (signal === 'BUY') return THEME.greenDim;
  if (signal === 'SELL') return THEME.redDim;
  return 'transparent';
};
