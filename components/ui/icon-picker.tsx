/**
 * アイコン選択コンポーネント
 */

import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Pressable,
  ScrollView,
  Modal,
  Dimensions,
  PanResponder,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { Spacing, Fonts, BorderRadius } from '@/constants/theme';
import { ICON_CATEGORIES } from '@/types/local-database';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface IconPickerProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (icon: string) => void;
  selectedIcon?: string;
  selectedColor?: string;
}

export function IconPicker({
  visible,
  onClose,
  onSelect,
  selectedIcon,
  selectedColor = '#FF4D8D',
}: IconPickerProps) {
  const colors = useThemeColors();
  const [selectedCategory, setSelectedCategory] = useState(0);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* ヘッダー */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Pressable onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.text} />
          </Pressable>
          <Text style={[styles.title, { color: colors.text }]}>
            アイコンを選択
          </Text>
          <View style={{ width: 32 }} />
        </View>

        {/* カテゴリタブ */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={[styles.categoryTabs, { borderBottomColor: colors.border }]}
          contentContainerStyle={styles.categoryTabsContent}
        >
          {ICON_CATEGORIES.map((category, index) => {
            const isActive = selectedCategory === index;
            return (
              <Pressable
                key={category.label}
                onPress={() => setSelectedCategory(index)}
                style={[
                  styles.categoryTab,
                  {
                    backgroundColor: isActive ? selectedColor + '20' : 'transparent',
                    borderColor: isActive ? selectedColor : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.categoryTabText,
                    { color: isActive ? selectedColor : colors.textSecondary },
                  ]}
                >
                  {category.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* アイコングリッド */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.iconGrid}>
            {ICON_CATEGORIES[selectedCategory].icons.map((iconName) => {
              const isSelected = selectedIcon === iconName;
              return (
                <Pressable
                  key={iconName}
                  onPress={() => {
                    onSelect(iconName);
                    onClose();
                  }}
                  style={({ pressed }) => [
                    styles.iconItem,
                    {
                      backgroundColor: isSelected
                        ? selectedColor + '30'
                        : colors.card,
                      borderColor: isSelected ? selectedColor : 'transparent',
                    },
                    pressed && { opacity: 0.7, transform: [{ scale: 0.95 }] },
                  ]}
                >
                  <Ionicons
                    name={iconName as any}
                    size={28}
                    color={isSelected ? selectedColor : colors.textSecondary}
                  />
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

interface ColorPickerProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (color: string) => void;
  selectedColor?: string;
  colors?: readonly string[];
}

// カラー選択コンポーネント
const DEFAULT_COLORS = [
  '#FF4D8D', '#ef4444', '#f97316', '#eab308', '#22c55e',
  '#06b6d4', '#3b82f6', '#6366f1', '#a855f7', '#ec4899',
];

export function ColorPicker({
  visible,
  onClose,
  onSelect,
  selectedColor,
  colors: colorOptions = DEFAULT_COLORS,
}: ColorPickerProps) {
  const colors = useThemeColors();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* ヘッダー */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Pressable onPress={onClose}>
            <Text style={[styles.cancelText, { color: colors.textSecondary }]}>
              キャンセル
            </Text>
          </Pressable>
          <Text style={[styles.title, { color: colors.text }]}>
            カラーを選択
          </Text>
          <View style={{ width: 80 }} />
        </View>

        {/* カラーグリッド */}
        <View style={styles.colorGridContainer}>
          <View style={styles.colorGrid}>
            {colorOptions.map((color) => {
              const isSelected = selectedColor === color;
              return (
                <Pressable
                  key={color}
                  onPress={() => {
                    onSelect(color);
                    onClose();
                  }}
                  style={({ pressed }) => [
                    styles.colorItem,
                    {
                      backgroundColor: color,
                      borderColor: isSelected ? '#FFFFFF' : 'transparent',
                    },
                    pressed && { opacity: 0.7, transform: [{ scale: 0.95 }] },
                  ]}
                >
                  {isSelected && (
                    <Ionicons name="checkmark" size={24} color="#FFFFFF" />
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ========================================
// フルカラーピッカー（自由に色を選択）
// ========================================

interface FullColorPickerProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (color: string) => void;
  selectedColor?: string;
}

// HSV to RGB 変換
function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;

  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; b = 0; }
  else if (h < 120) { r = x; g = c; b = 0; }
  else if (h < 180) { r = 0; g = c; b = x; }
  else if (h < 240) { r = 0; g = x; b = c; }
  else if (h < 300) { r = x; g = 0; b = c; }
  else { r = c; g = 0; b = x; }

  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

// RGB to HSV 変換
function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;

  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;

  if (max !== min) {
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) * 60; break;
      case g: h = ((b - r) / d + 2) * 60; break;
      case b: h = ((r - g) / d + 4) * 60; break;
    }
  }

  return [h, s, v];
}

// Hex to RGB
function hexToRgb(hex: string): [number, number, number] {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)]
    : [255, 77, 141];
}

// RGB to Hex
function rgbToHex(r: number, g: number, b: number): string {
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`.toUpperCase();
}

const PICKER_WIDTH = SCREEN_WIDTH - Spacing.xl * 2;
const PICKER_HEIGHT = 200;
const HUE_SLIDER_HEIGHT = 32;

// プリセットカラー
const PRESET_COLORS = [
  '#FF4D8D', '#ef4444', '#f97316', '#eab308', '#22c55e',
  '#06b6d4', '#3b82f6', '#6366f1', '#a855f7', '#ec4899',
  '#000000', '#FFFFFF',
];

export function FullColorPicker({
  visible,
  onClose,
  onSelect,
  selectedColor = '#FF4D8D',
}: FullColorPickerProps) {
  const colors = useThemeColors();

  // 初期HSV値を計算
  const initialRgb = hexToRgb(selectedColor);
  const initialHsv = rgbToHsv(...initialRgb);

  const [hue, setHue] = useState(initialHsv[0]);
  const [saturation, setSaturation] = useState(initialHsv[1]);
  const [brightness, setBrightness] = useState(initialHsv[2]);
  const [isDragging, setIsDragging] = useState(false);

  // 現在の色を計算
  const currentRgb = hsvToRgb(hue, saturation, brightness);
  const currentHex = rgbToHex(...currentRgb);

  // 色相に基づく純色（彩度・明度パネルの右上の色）
  const pureColorRgb = hsvToRgb(hue, 1, 1);
  const pureColorHex = rgbToHex(...pureColorRgb);

  // 彩度・明度パネルのPanResponder
  const svPanResponder = React.useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (evt) => {
      setIsDragging(true);
      const { locationX, locationY } = evt.nativeEvent;
      updateSV(locationX, locationY);
    },
    onPanResponderMove: (evt) => {
      const { locationX, locationY } = evt.nativeEvent;
      updateSV(locationX, locationY);
    },
    onPanResponderRelease: () => {
      setIsDragging(false);
    },
    onPanResponderTerminate: () => {
      setIsDragging(false);
    },
  }), []);

  const updateSV = useCallback((x: number, y: number) => {
    const newS = Math.max(0, Math.min(1, x / PICKER_WIDTH));
    const newV = Math.max(0, Math.min(1, 1 - y / PICKER_HEIGHT));
    setSaturation(newS);
    setBrightness(newV);
  }, []);

  // 色相スライダーのPanResponder
  const huePanResponder = React.useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (evt) => {
      setIsDragging(true);
      const { locationX } = evt.nativeEvent;
      updateHue(locationX);
    },
    onPanResponderMove: (evt) => {
      const { locationX } = evt.nativeEvent;
      updateHue(locationX);
    },
    onPanResponderRelease: () => {
      setIsDragging(false);
    },
    onPanResponderTerminate: () => {
      setIsDragging(false);
    },
  }), []);

  const updateHue = useCallback((x: number) => {
    const newHue = Math.max(0, Math.min(360, (x / PICKER_WIDTH) * 360));
    setHue(newHue);
  }, []);

  // プリセット色を選択
  const selectPreset = (hex: string) => {
    const rgb = hexToRgb(hex);
    const hsv = rgbToHsv(...rgb);
    setHue(hsv[0]);
    setSaturation(hsv[1]);
    setBrightness(hsv[2]);
  };

  // 確定
  const handleConfirm = () => {
    onSelect(currentHex);
    onClose();
  };

  // モーダルを開く時に色をリセット
  React.useEffect(() => {
    if (visible) {
      const rgb = hexToRgb(selectedColor);
      const hsv = rgbToHsv(...rgb);
      setHue(hsv[0]);
      setSaturation(hsv[1]);
      setBrightness(hsv[2]);
    }
  }, [visible, selectedColor]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[fullPickerStyles.container, { backgroundColor: colors.background }]}>
        {/* ヘッダー */}
        <View style={[fullPickerStyles.header, { borderBottomColor: colors.border }]}>
          <Pressable onPress={onClose} style={fullPickerStyles.headerButton}>
            <Ionicons name="close" size={24} color={colors.text} />
          </Pressable>
          <Text style={[fullPickerStyles.title, { color: colors.text }]}>
            カラーを選択
          </Text>
          <Pressable onPress={handleConfirm} style={fullPickerStyles.headerButton}>
            <Ionicons name="checkmark" size={24} color={colors.primary} />
          </Pressable>
        </View>

        <ScrollView
          style={fullPickerStyles.content}
          contentContainerStyle={fullPickerStyles.contentContainer}
          scrollEnabled={!isDragging}
        >
          {/* プレビュー */}
          <View style={fullPickerStyles.previewSection}>
            <View style={[fullPickerStyles.previewColor, { backgroundColor: currentHex }]} />
            <Text style={[fullPickerStyles.hexText, { color: colors.text }]}>
              {currentHex}
            </Text>
          </View>

          {/* 彩度・明度パネル */}
          <View style={fullPickerStyles.pickerSection}>
            <Text style={[fullPickerStyles.sectionLabel, { color: colors.textSecondary }]}>
              明るさ・鮮やかさ
            </Text>
            <View
              style={fullPickerStyles.svPanel}
              {...svPanResponder.panHandlers}
            >
              {/* ベース色（色相の純色） */}
              <View style={[fullPickerStyles.svBase, { backgroundColor: pureColorHex }]} />
              {/* 白→透明のグラデーション（彩度） */}
              <LinearGradient
                colors={['#FFFFFF', 'transparent']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={fullPickerStyles.svGradientH}
              />
              {/* 透明→黒のグラデーション（明度） */}
              <LinearGradient
                colors={['transparent', '#000000']}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={fullPickerStyles.svGradientV}
              />
              {/* カーソル */}
              <View
                style={[
                  fullPickerStyles.svCursor,
                  {
                    left: saturation * PICKER_WIDTH - 12,
                    top: (1 - brightness) * PICKER_HEIGHT - 12,
                    borderColor: brightness > 0.5 ? '#000' : '#FFF',
                  },
                ]}
              >
                <View style={[fullPickerStyles.svCursorInner, { backgroundColor: currentHex }]} />
              </View>
            </View>
          </View>

          {/* 色相スライダー */}
          <View style={fullPickerStyles.hueSection}>
            <Text style={[fullPickerStyles.sectionLabel, { color: colors.textSecondary }]}>
              色合い
            </Text>
            <View
              style={fullPickerStyles.hueSlider}
              {...huePanResponder.panHandlers}
            >
              <LinearGradient
                colors={[
                  '#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF', '#FF0000'
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={fullPickerStyles.hueGradient}
              />
              {/* カーソル */}
              <View
                style={[
                  fullPickerStyles.hueCursor,
                  { left: (hue / 360) * PICKER_WIDTH - 10 },
                ]}
              >
                <View style={[fullPickerStyles.hueCursorInner, { backgroundColor: pureColorHex }]} />
              </View>
            </View>
          </View>

          {/* プリセットカラー */}
          <View style={fullPickerStyles.presetSection}>
            <Text style={[fullPickerStyles.sectionLabel, { color: colors.textSecondary }]}>
              プリセット
            </Text>
            <View style={fullPickerStyles.presetGrid}>
              {PRESET_COLORS.map((color) => {
                const isSelected = currentHex.toUpperCase() === color.toUpperCase();
                return (
                  <Pressable
                    key={color}
                    onPress={() => selectPreset(color)}
                    style={({ pressed }) => [
                      fullPickerStyles.presetItem,
                      {
                        backgroundColor: color,
                        borderColor: isSelected ? '#FFFFFF' : (color === '#FFFFFF' ? colors.border : 'transparent'),
                      },
                      pressed && { transform: [{ scale: 0.9 }] },
                    ]}
                  >
                    {isSelected && (
                      <Ionicons
                        name="checkmark"
                        size={18}
                        color={brightness > 0.5 && saturation < 0.3 ? '#000' : '#FFF'}
                      />
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>
        </ScrollView>

        {/* 確定ボタン */}
        <View style={[fullPickerStyles.footer, { borderTopColor: colors.border }]}>
          <Pressable
            onPress={handleConfirm}
            style={({ pressed }) => [
              fullPickerStyles.confirmButton,
              { backgroundColor: currentHex },
              pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
            ]}
          >
            <Text style={[
              fullPickerStyles.confirmButtonText,
              { color: brightness > 0.5 && saturation < 0.3 ? '#000' : '#FFF' }
            ]}>
              この色を選択
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const fullPickerStyles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  headerButton: {
    padding: Spacing.sm,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    fontFamily: Fonts.sans,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: Spacing.xl,
    gap: Spacing.lg,
  },
  // プレビュー
  previewSection: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  previewColor: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  hexText: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: Fonts.mono,
    letterSpacing: 1,
  },
  // セクション共通
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: Spacing.sm,
    fontFamily: Fonts.sans,
  },
  // 彩度・明度パネル
  pickerSection: {},
  svPanel: {
    width: PICKER_WIDTH,
    height: PICKER_HEIGHT,
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
    position: 'relative',
  },
  svBase: {
    ...StyleSheet.absoluteFillObject,
  },
  svGradientH: {
    ...StyleSheet.absoluteFillObject,
  },
  svGradientV: {
    ...StyleSheet.absoluteFillObject,
  },
  svCursor: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  svCursorInner: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  // 色相スライダー
  hueSection: {},
  hueSlider: {
    width: PICKER_WIDTH,
    height: HUE_SLIDER_HEIGHT,
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
    position: 'relative',
  },
  hueGradient: {
    flex: 1,
  },
  hueCursor: {
    position: 'absolute',
    top: 1,
    width: 20,
    height: HUE_SLIDER_HEIGHT - 2,
    borderRadius: 6,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hueCursorInner: {
    width: 10,
    height: HUE_SLIDER_HEIGHT - 10,
    borderRadius: 3,
  },
  // プリセット
  presetSection: {},
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  presetItem: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // フッター
  footer: {
    padding: Spacing.lg,
    borderTopWidth: 1,
  },
  confirmButton: {
    paddingVertical: 16,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.sans,
  },
});

// インライン表示用のアイコン選択
interface InlineIconPickerProps {
  selectedIcon: string;
  selectedColor: string;
  onIconPress: () => void;
  onColorPress: () => void;
}

export function InlineIconColorPicker({
  selectedIcon,
  selectedColor,
  onIconPress,
  onColorPress,
}: InlineIconPickerProps) {
  const colors = useThemeColors();

  return (
    <View style={styles.inlineContainer}>
      <Pressable
        onPress={onIconPress}
        style={({ pressed }) => [
          styles.inlineIconButton,
          { backgroundColor: selectedColor + '20' },
          pressed && { opacity: 0.7 },
        ]}
      >
        <Ionicons name={selectedIcon as any} size={24} color={selectedColor} />
        <View style={[styles.editBadge, { backgroundColor: colors.card }]}>
          <Ionicons name="pencil" size={10} color={colors.textSecondary} />
        </View>
      </Pressable>

      <Pressable
        onPress={onColorPress}
        style={({ pressed }) => [
          styles.inlineColorButton,
          { backgroundColor: selectedColor },
          pressed && { opacity: 0.7 },
        ]}
      >
        <View style={[styles.editBadge, { backgroundColor: colors.card }]}>
          <Ionicons name="color-palette" size={10} color={colors.textSecondary} />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  closeButton: {
    padding: Spacing.xs,
  },
  cancelText: {
    fontSize: 16,
    fontFamily: Fonts.sans,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    fontFamily: Fonts.sans,
  },
  categoryTabs: {
    maxHeight: 52,
    borderBottomWidth: 1,
  },
  categoryTabsContent: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.xs,
  },
  categoryTab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    borderWidth: 1.5,
  },
  categoryTabText: {
    fontSize: 13,
    fontWeight: '600',
    fontFamily: Fonts.sans,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.md,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    justifyContent: 'flex-start',
  },
  iconItem: {
    width: 60,
    height: 60,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  colorGridContainer: {
    padding: Spacing.xl,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    justifyContent: 'center',
  },
  colorItem: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
  },
  // インライン表示用
  inlineContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  inlineIconButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  inlineColorButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    position: 'relative',
  },
  editBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
