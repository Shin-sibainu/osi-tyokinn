/**
 * お財布モーダル
 * 高級感のある二つ折り財布デザインで貯金総額と推しの画像を表示
 */

import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  Pressable,
  Modal,
  Dimensions,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutDown,
  FadeInUp,
} from 'react-native-reanimated';
import { Image } from 'expo-image';

import { Fonts, Spacing } from '@/constants/theme';
import { LocalGoal, LocalOshi, LocalSavingsRecord } from '@/types/local-database';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface WalletModalProps {
  visible: boolean;
  onClose: () => void;
  mainGoal: LocalGoal | null;
  mainOshi: LocalOshi | null;
  oshiColor: string;
  records: LocalSavingsRecord[];
  totalSavings: number;
}

const formatAmount = (amount: number) => amount.toLocaleString('ja-JP');

// HSLに変換して明度を調整
function adjustColorHSL(color: string, lightnessAdjust: number, saturationAdjust: number = 0): string {
  const hex = color.replace('#', '');
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  let l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }

  // 調整
  l = Math.max(0, Math.min(1, l + lightnessAdjust));
  s = Math.max(0, Math.min(1, s + saturationAdjust));

  // HSL to RGB
  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1/6) return p + (q - p) * 6 * t;
    if (t < 1/2) return q;
    if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
    return p;
  };

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const rOut = Math.round(hue2rgb(p, q, h + 1/3) * 255);
  const gOut = Math.round(hue2rgb(p, q, h) * 255);
  const bOut = Math.round(hue2rgb(p, q, h - 1/3) * 255);

  return `#${rOut.toString(16).padStart(2, '0')}${gOut.toString(16).padStart(2, '0')}${bOut.toString(16).padStart(2, '0')}`;
}

// ゴールド系のアクセントカラー
const GOLD_LIGHT = '#D4AF37';
const GOLD_DARK = '#8B7355';

export function WalletModal({
  visible,
  onClose,
  mainGoal,
  mainOshi,
  oshiColor,
  totalSavings,
}: WalletModalProps) {
  // 革の色調（推しカラーをベースにした高級感のある色）
  const leatherBase = adjustColorHSL(oshiColor, -0.15, -0.1);
  const leatherLight = adjustColorHSL(oshiColor, 0.05, -0.05);
  const leatherDark = adjustColorHSL(oshiColor, -0.25, -0.15);
  const leatherDeep = adjustColorHSL(oshiColor, -0.35, -0.2);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <Animated.View
        entering={FadeIn.duration(250)}
        exiting={FadeOut.duration(200)}
        style={styles.overlay}
      >
        <Pressable style={styles.backdrop} onPress={onClose}>
          <BlurView intensity={40} style={StyleSheet.absoluteFill} tint="dark" />
        </Pressable>

        <Animated.View
          entering={SlideInDown.duration(400).damping(20)}
          exiting={SlideOutDown.duration(250)}
          style={styles.walletContainer}
        >
          {/* 財布本体 */}
          <View style={styles.wallet}>
            {/* 革の外装 - 複数レイヤーで質感を表現 */}
            <LinearGradient
              colors={[leatherLight, leatherBase, leatherDark]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.walletOuter}
            >
              {/* 革のテクスチャオーバーレイ */}
              <View style={styles.leatherTexture} />

              {/* エッジのハイライト（革の立体感） */}
              <View style={styles.edgeHighlightTop} />
              <View style={styles.edgeHighlightLeft} />

              {/* ステッチ（金糸の縫い目） */}
              <View style={[styles.stitch, styles.stitchTop]} />
              <View style={[styles.stitch, styles.stitchBottom]} />
              <View style={[styles.stitch, styles.stitchLeft]} />
              <View style={[styles.stitch, styles.stitchRight]} />

              {/* 財布の内側 */}
              <View style={styles.walletInner}>
                {/* 左側：推しの写真エリア */}
                <View style={styles.photoSection}>
                  {/* 写真フレーム（エンボス加工風） */}
                  <View style={[styles.photoFrameOuter, { borderColor: GOLD_DARK + '40' }]}>
                    <LinearGradient
                      colors={['rgba(0,0,0,0.3)', 'rgba(0,0,0,0.1)', 'rgba(0,0,0,0.2)']}
                      style={styles.photoFrameInner}
                    >
                      {mainOshi?.image_url ? (
                        <Image
                          source={{ uri: mainOshi.image_url }}
                          style={styles.oshiPhoto}
                          contentFit="cover"
                        />
                      ) : (
                        <View style={[styles.oshiPhotoPlaceholder, { backgroundColor: leatherDeep }]}>
                          <Ionicons name="heart" size={28} color="rgba(255,255,255,0.4)" />
                        </View>
                      )}
                    </LinearGradient>
                  </View>

                  {mainOshi && (
                    <Animated.Text
                      entering={FadeInUp.delay(200).duration(300)}
                      style={styles.oshiName}
                      numberOfLines={1}
                    >
                      {mainOshi.name}
                    </Animated.Text>
                  )}
                </View>

                {/* 中央の折り目 */}
                <View style={styles.foldLine}>
                  <View style={styles.foldShadow} />
                  <View style={styles.foldHighlight} />
                </View>

                {/* 右側：金額エリア */}
                <View style={styles.amountSection}>
                  <View style={styles.amountHeader}>
                    <View style={[styles.walletIcon, { backgroundColor: GOLD_DARK + '30' }]}>
                      <Ionicons name="wallet" size={12} color={GOLD_LIGHT} />
                    </View>
                    <Text style={styles.amountLabel}>推し貯金</Text>
                  </View>

                  <Animated.View
                    entering={FadeInUp.delay(100).duration(300)}
                    style={styles.amountRow}
                  >
                    <Text style={[styles.currencySymbol, { color: GOLD_LIGHT }]}>¥</Text>
                    <Text style={styles.amount}>{formatAmount(totalSavings)}</Text>
                  </Animated.View>

                  {/* 目標進捗 */}
                  {mainGoal && (
                    <Animated.View
                      entering={FadeInUp.delay(300).duration(300)}
                      style={styles.goalInfo}
                    >
                      <View style={styles.goalProgressTrack}>
                        <LinearGradient
                          colors={[GOLD_DARK, GOLD_LIGHT]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 0 }}
                          style={[
                            styles.goalProgressFill,
                            { width: `${Math.min(100, Math.round((mainGoal.current_amount / mainGoal.target_amount) * 100))}%` }
                          ]}
                        />
                      </View>
                      <Text style={styles.goalText}>
                        あと ¥{formatAmount(Math.max(0, mainGoal.target_amount - mainGoal.current_amount))}
                      </Text>
                    </Animated.View>
                  )}
                </View>
              </View>

              {/* 金具（高級感のあるゴールドボタン） */}
              <View style={styles.clasp}>
                <LinearGradient
                  colors={[GOLD_LIGHT, GOLD_DARK, GOLD_LIGHT]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.claspOuter}
                >
                  <View style={styles.claspInner}>
                    <View style={styles.claspHighlight} />
                  </View>
                </LinearGradient>
              </View>
            </LinearGradient>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const WALLET_WIDTH = SCREEN_WIDTH * 0.88;
const WALLET_HEIGHT = WALLET_WIDTH * 0.52;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  walletContainer: {
    alignItems: 'center',
  },
  wallet: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.5,
    shadowRadius: 30,
    elevation: 25,
  },
  walletOuter: {
    width: WALLET_WIDTH,
    height: WALLET_HEIGHT,
    borderRadius: 14,
    padding: 3,
    position: 'relative',
    overflow: 'hidden',
  },
  // 革のテクスチャ
  leatherTexture: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
    opacity: 0.03,
  },
  // エッジハイライト
  edgeHighlightTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  edgeHighlightLeft: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  // ステッチ
  stitch: {
    position: 'absolute',
    borderColor: GOLD_DARK + '50',
    borderStyle: 'dashed',
  },
  stitchTop: {
    top: 7,
    left: 14,
    right: 14,
    height: 0,
    borderTopWidth: 1,
  },
  stitchBottom: {
    bottom: 7,
    left: 14,
    right: 14,
    height: 0,
    borderTopWidth: 1,
  },
  stitchLeft: {
    top: 14,
    bottom: 14,
    left: 7,
    width: 0,
    borderLeftWidth: 1,
  },
  stitchRight: {
    top: 14,
    bottom: 14,
    right: 7,
    width: 0,
    borderLeftWidth: 1,
  },
  // 内側
  walletInner: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.25)',
    borderRadius: 11,
    overflow: 'hidden',
  },
  // 写真セクション
  photoSection: {
    width: '38%',
    padding: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoFrameOuter: {
    padding: 3,
    borderRadius: 10,
    borderWidth: 1,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  photoFrameInner: {
    width: 64,
    height: 64,
    borderRadius: 7,
    overflow: 'hidden',
  },
  oshiPhoto: {
    width: '100%',
    height: '100%',
  },
  oshiPhotoPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  oshiName: {
    marginTop: 8,
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.85)',
    fontFamily: Fonts.sans,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  // 折り目
  foldLine: {
    width: 2,
    marginVertical: Spacing.sm,
    position: 'relative',
  },
  foldShadow: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  foldHighlight: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  // 金額セクション
  amountSection: {
    flex: 1,
    padding: Spacing.md,
    paddingLeft: Spacing.sm,
    justifyContent: 'center',
  },
  amountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  walletIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.5)',
    fontFamily: Fonts.sans,
    letterSpacing: 1,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  currencySymbol: {
    fontSize: 22,
    fontWeight: '700',
    fontFamily: Fonts.mono,
    marginRight: 2,
  },
  amount: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    fontFamily: Fonts.mono,
    letterSpacing: -1,
  },
  // 目標
  goalInfo: {
    marginTop: 10,
  },
  goalProgressTrack: {
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 4,
  },
  goalProgressFill: {
    height: '100%',
    borderRadius: 2,
  },
  goalText: {
    fontSize: 9,
    color: 'rgba(255,255,255,0.5)',
    fontFamily: Fonts.sans,
    letterSpacing: 0.3,
  },
  // 金具
  clasp: {
    position: 'absolute',
    top: '50%',
    right: -10,
    transform: [{ translateY: -11 }],
  },
  claspOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    padding: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  claspInner: {
    flex: 1,
    borderRadius: 9,
    backgroundColor: 'rgba(0,0,0,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  claspHighlight: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
});
