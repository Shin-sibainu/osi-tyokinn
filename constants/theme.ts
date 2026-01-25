/**
 * 推し貯金アプリのテーマ設定
 * カラーパレット、フォント、スペーシングなど
 */

import { Platform } from 'react-native';

// ========================================
// カラーパレット（CSSテーマから変換）
// ========================================

export const Colors = {
  light: {
    // 基本色（ライトモードもダークベースに）
    text: '#FAFAFA',
    textSecondary: '#A1A1AA',
    textTertiary: '#71717A',
    background: '#121212',
    backgroundSecondary: '#1A1A1A',
    card: '#1E1E1E',
    border: '#333333',
    input: '#27272A',
    
    // ブランドカラー
    primary: '#FF4D8D',
    primaryForeground: '#FFFFFF',
    primaryLight: 'rgba(255, 77, 141, 0.15)',
    
    // セカンダリ
    secondary: '#27272A',
    secondaryForeground: '#FFFFFF',
    
    // ミュート
    muted: '#27272A',
    mutedForeground: '#A1A1AA',
    
    // アクセント
    accent: '#27272A',
    accentForeground: '#FFFFFF',
    
    // デストラクティブ
    destructive: '#EF4444',
    
    // ステータス
    success: '#34D399',
    successLight: 'rgba(52, 211, 153, 0.15)',
    warning: '#FBBF24',
    warningLight: 'rgba(251, 191, 36, 0.15)',
    error: '#EF4444',
    errorLight: 'rgba(239, 68, 68, 0.15)',
    
    // チャートカラー
    chart1: '#FF4D8D',
    chart2: '#A78BFA',
    chart3: '#60A5FA',
    chart4: '#34D399',
    chart5: '#FBBF24',
    
    // ナビゲーション
    tint: '#FF4D8D',
    icon: '#A1A1AA',
    tabIconDefault: '#71717A',
    tabIconSelected: '#FF4D8D',
  },
  dark: {
    // ダークモード（同じ設定）
    text: '#FAFAFA',
    textSecondary: '#A1A1AA',
    textTertiary: '#71717A',
    background: '#121212',
    backgroundSecondary: '#1A1A1A',
    card: '#1E1E1E',
    border: '#333333',
    input: '#27272A',
    
    // ブランドカラー
    primary: '#FF4D8D',
    primaryForeground: '#FFFFFF',
    primaryLight: 'rgba(255, 77, 141, 0.15)',
    
    // セカンダリ
    secondary: '#27272A',
    secondaryForeground: '#FFFFFF',
    
    // ミュート
    muted: '#27272A',
    mutedForeground: '#A1A1AA',
    
    // アクセント
    accent: '#27272A',
    accentForeground: '#FFFFFF',
    
    // デストラクティブ
    destructive: '#EF4444',
    
    // ステータス
    success: '#34D399',
    successLight: 'rgba(52, 211, 153, 0.15)',
    warning: '#FBBF24',
    warningLight: 'rgba(251, 191, 36, 0.15)',
    error: '#EF4444',
    errorLight: 'rgba(239, 68, 68, 0.15)',
    
    // チャートカラー
    chart1: '#FF4D8D',
    chart2: '#A78BFA',
    chart3: '#60A5FA',
    chart4: '#34D399',
    chart5: '#FBBF24',
    
    // ナビゲーション
    tint: '#FF4D8D',
    icon: '#A1A1AA',
    tabIconDefault: '#71717A',
    tabIconSelected: '#FF4D8D',
  },
} as const;

// チャートカラー配列
export const ChartColors = [
  '#FF4D8D', // chart-1
  '#A78BFA', // chart-2
  '#60A5FA', // chart-3
  '#34D399', // chart-4
  '#FBBF24', // chart-5
];

// ========================================
// フォント
// ========================================

export const Fonts = Platform.select({
  ios: {
    sans: 'System',
    heading: 'System',
    serif: 'Georgia',
    mono: 'Menlo',
  },
  android: {
    sans: 'Roboto',
    heading: 'Roboto',
    serif: 'serif',
    mono: 'monospace',
  },
  default: {
    sans: 'System',
    heading: 'System',
    serif: 'serif',
    mono: 'monospace',
  },
  web: {
    sans: "'Nunito Sans', 'Hiragino Sans', system-ui, sans-serif",
    heading: "'Nunito Sans', 'Hiragino Sans', system-ui, sans-serif",
    serif: "'Playfair Display', 'Hiragino Mincho ProN', serif",
    mono: "'JetBrains Mono', 'Fira Code', monospace",
  },
})!;

// ========================================
// スペーシング
// ========================================

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

// ========================================
// ボーダー半径（--radius: 1rem = 16px ベース）
// ========================================

export const BorderRadius = {
  sm: 12,  // calc(var(--radius) - 4px)
  md: 14,  // calc(var(--radius) - 2px)
  lg: 16,  // var(--radius)
  xl: 20,  // calc(var(--radius) + 4px)
  xxl: 24,
  full: 9999,
} as const;

// ========================================
// シャドウ
// ========================================

export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  primary: {
    shadowColor: '#FF4D8D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 5,
  },
} as const;

// ========================================
// タイポグラフィ
// ========================================

export const Typography = {
  h1: {
    fontSize: 32,
    fontWeight: '900' as const,
    lineHeight: 40,
    letterSpacing: -0.5,
  },
  h2: {
    fontSize: 24,
    fontWeight: '900' as const,
    lineHeight: 32,
    letterSpacing: -0.5,
  },
  h3: {
    fontSize: 20,
    fontWeight: '700' as const,
    lineHeight: 28,
  },
  body: {
    fontSize: 16,
    fontWeight: '400' as const,
    lineHeight: 24,
  },
  bodyBold: {
    fontSize: 16,
    fontWeight: '700' as const,
    lineHeight: 24,
  },
  caption: {
    fontSize: 14,
    fontWeight: '500' as const,
    lineHeight: 20,
  },
  small: {
    fontSize: 12,
    fontWeight: '400' as const,
    lineHeight: 16,
  },
  tiny: {
    fontSize: 10,
    fontWeight: '500' as const,
    lineHeight: 14,
    letterSpacing: 1,
    textTransform: 'uppercase' as const,
  },
} as const;

// ========================================
// アニメーション
// ========================================

export const Animation = {
  fast: 150,
  normal: 300,
  slow: 500,
} as const;

// ========================================
// カテゴリカラー
// ========================================

export const CategoryColors = {
  goods: '#FF4D8D',
  event: '#A78BFA',
  travel: '#60A5FA',
  other: '#71717A',
} as const;
