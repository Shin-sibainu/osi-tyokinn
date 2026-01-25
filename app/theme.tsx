import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useThemeColors } from '@/hooks/use-theme-colors';
import { useThemeContext, THEME_COLORS, ThemeColorId } from '@/contexts/theme-context';
import { Spacing, Fonts } from '@/constants/theme';

// テーマカラー一覧
const THEME_OPTIONS: { id: ThemeColorId; name: string; description: string }[] = [
  { id: 'pink', name: 'ピンク', description: 'デフォルト' },
  { id: 'purple', name: 'パープル', description: '推し色' },
  { id: 'blue', name: 'ブルー', description: 'クール' },
  { id: 'green', name: 'グリーン', description: '爽やか' },
  { id: 'orange', name: 'オレンジ', description: 'エナジー' },
  { id: 'red', name: 'レッド', description: '情熱' },
  { id: 'cyan', name: 'シアン', description: '涼しげ' },
  { id: 'yellow', name: 'イエロー', description: '明るい' },
];

// プレミアム限定テーマ
const PREMIUM_THEMES = [
  { id: 'gradient-sunset', name: 'サンセット', colors: ['#FF6B9D', '#FB923C'], description: 'グラデーション' },
  { id: 'gradient-ocean', name: 'オーシャン', colors: ['#60A5FA', '#22D3D8'], description: 'グラデーション' },
  { id: 'gradient-aurora', name: 'オーロラ', colors: ['#A78BFA', '#34D399'], description: 'グラデーション' },
  { id: 'gradient-night', name: 'ナイト', colors: ['#6366F1', '#EC4899'], description: 'グラデーション' },
];

interface ColorItemProps {
  id: ThemeColorId;
  name: string;
  color: string;
  description: string;
  isSelected: boolean;
  onSelect: () => void;
}

function ColorItem({ id, name, color, description, isSelected, onSelect }: ColorItemProps) {
  const colors = useThemeColors();

  return (
    <Pressable
      onPress={onSelect}
      style={({ pressed }) => [
        styles.colorItem,
        { backgroundColor: colors.card },
        isSelected && { borderColor: color, borderWidth: 2 },
        pressed && { transform: [{ scale: 0.98 }] },
      ]}
    >
      <View style={[styles.colorPreview, { backgroundColor: color }]} />
      <View style={styles.colorInfo}>
        <Text style={[styles.colorName, { color: colors.text, fontFamily: Fonts.sans }]}>
          {name}
        </Text>
        <Text style={[styles.colorDescription, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
          {description}
        </Text>
      </View>
      {isSelected && (
        <View style={[styles.checkmark, { backgroundColor: color }]}>
          <Ionicons name="checkmark" size={16} color="#FFFFFF" />
        </View>
      )}
    </Pressable>
  );
}

interface GradientItemProps {
  id: string;
  name: string;
  gradientColors: string[];
  description: string;
  isSelected: boolean;
  onSelect: () => void;
  isPremium?: boolean;
}

function GradientItem({ id, name, gradientColors, description, isSelected, onSelect, isPremium }: GradientItemProps) {
  const colors = useThemeColors();
  const router = useRouter();

  const handlePress = () => {
    if (isPremium) {
      router.push('/paywall');
    } else {
      onSelect();
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.colorItem,
        { backgroundColor: colors.card },
        isSelected && { borderColor: gradientColors[0], borderWidth: 2 },
        pressed && { transform: [{ scale: 0.98 }] },
      ]}
    >
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientPreview}
      />
      <View style={styles.colorInfo}>
        <View style={styles.colorNameRow}>
          <Text style={[styles.colorName, { color: colors.text, fontFamily: Fonts.sans }]}>
            {name}
          </Text>
          {isPremium && (
            <View style={[styles.premiumTag, { backgroundColor: colors.primary + '20' }]}>
              <Ionicons name="diamond" size={10} color={colors.primary} />
              <Text style={[styles.premiumTagText, { color: colors.primary, fontFamily: Fonts.sans }]}>
                PRO
              </Text>
            </View>
          )}
        </View>
        <Text style={[styles.colorDescription, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
          {description}
        </Text>
      </View>
      {isSelected ? (
        <View style={[styles.checkmark, { backgroundColor: gradientColors[0] }]}>
          <Ionicons name="checkmark" size={16} color="#FFFFFF" />
        </View>
      ) : isPremium ? (
        <Ionicons name="lock-closed" size={20} color={colors.textTertiary} />
      ) : null}
    </Pressable>
  );
}

export default function ThemeScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { themeColorId, setThemeColor } = useThemeContext();

  const handleBack = () => {
    router.back();
  };

  const handleSelectTheme = async (newTheme: ThemeColorId) => {
    if (newTheme === themeColorId) return;
    
    try {
      await setThemeColor(newTheme);
    } catch (error) {
      Alert.alert('エラー', 'テーマの保存に失敗しました。');
    }
  };

  const selectedColor = THEME_COLORS[themeColorId];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <LinearGradient
        colors={[colors.card + '80', colors.background]}
        style={[styles.header, { paddingTop: insets.top + Spacing.md }]}
      >
        <Pressable
          onPress={handleBack}
          style={({ pressed }) => [
            styles.backButton,
            { backgroundColor: colors.card },
            pressed && { transform: [{ scale: 0.95 }] },
          ]}
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text, fontFamily: Fonts.sans }]}>
          テーマカラー
        </Text>
        <View style={styles.headerSpacer} />
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{
          paddingHorizontal: Spacing.md,
          paddingBottom: insets.bottom + Spacing.xl,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Preview Card */}
        <Animated.View entering={FadeInDown.delay(0).duration(400)}>
          <View style={[styles.previewCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.previewLabel, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
              プレビュー
            </Text>
            <View style={styles.previewContent}>
              <View
                style={[
                  styles.previewCircle,
                  { backgroundColor: selectedColor },
                ]}
              />
              <View style={styles.previewBars}>
                <View
                  style={[
                    styles.previewBar,
                    {
                      backgroundColor: selectedColor,
                      width: '80%',
                    },
                  ]}
                />
                <View
                  style={[
                    styles.previewBar,
                    {
                      backgroundColor: selectedColor,
                      width: '60%',
                      opacity: 0.6,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.previewBar,
                    {
                      backgroundColor: selectedColor,
                      width: '40%',
                      opacity: 0.3,
                    },
                  ]}
                />
              </View>
            </View>
          </View>
        </Animated.View>

        {/* Basic Colors Section */}
        <Animated.View entering={FadeInDown.delay(100).duration(400)}>
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
              ベーシックカラー
            </Text>
            <View style={styles.colorGrid}>
              {THEME_OPTIONS.map((theme) => (
                <ColorItem
                  key={theme.id}
                  id={theme.id}
                  name={theme.name}
                  color={THEME_COLORS[theme.id]}
                  description={theme.description}
                  isSelected={themeColorId === theme.id}
                  onSelect={() => handleSelectTheme(theme.id)}
                />
              ))}
            </View>
          </View>
        </Animated.View>

        {/* Premium Themes Section */}
        <Animated.View entering={FadeInDown.delay(200).duration(400)}>
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                プレミアムテーマ
              </Text>
              <View style={[styles.premiumBadge, { backgroundColor: colors.primary + '15' }]}>
                <Ionicons name="diamond" size={12} color={colors.primary} />
                <Text style={[styles.premiumBadgeText, { color: colors.primary, fontFamily: Fonts.sans }]}>
                  PRO
                </Text>
              </View>
            </View>
            <View style={styles.colorGrid}>
              {PREMIUM_THEMES.map((theme) => (
                <GradientItem
                  key={theme.id}
                  id={theme.id}
                  name={theme.name}
                  gradientColors={theme.colors}
                  description={theme.description}
                  isSelected={false}
                  onSelect={() => {}}
                  isPremium={true}
                />
              ))}
            </View>
          </View>
        </Animated.View>

        {/* Info */}
        <Animated.View entering={FadeInDown.delay(300).duration(400)}>
          <View style={[styles.infoCard, { backgroundColor: colors.card + '50' }]}>
            <Ionicons name="information-circle" size={16} color={colors.textSecondary} />
            <Text style={[styles.infoText, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
              選択すると自動的に保存されます。プレミアムテーマを使用するにはアップグレードが必要です。
            </Text>
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
    zIndex: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
  },
  headerSpacer: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  // Preview Card
  previewCard: {
    borderRadius: 24,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  previewLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: Spacing.md,
  },
  previewContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  previewCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  previewBars: {
    flex: 1,
    gap: 8,
  },
  previewBar: {
    height: 12,
    borderRadius: 6,
  },
  // Section
  section: {
    marginBottom: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  premiumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    marginBottom: Spacing.sm,
  },
  premiumBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  // Color Grid
  colorGrid: {
    gap: Spacing.sm,
  },
  colorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    gap: Spacing.md,
  },
  colorPreview: {
    width: 44,
    height: 44,
    borderRadius: 12,
  },
  gradientPreview: {
    width: 44,
    height: 44,
    borderRadius: 12,
  },
  colorInfo: {
    flex: 1,
  },
  colorNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  colorName: {
    fontSize: 16,
    fontWeight: '600',
  },
  colorDescription: {
    fontSize: 12,
    marginTop: 2,
  },
  premiumTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  premiumTagText: {
    fontSize: 9,
    fontWeight: '700',
  },
  checkmark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Info Card
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: Spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
});
