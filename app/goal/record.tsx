import { useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  TextInput,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';

import { useThemeColors } from '@/hooks/use-theme-colors';
import { useGoalMutations, useActiveGoals } from '@/hooks/use-goals';
import { Spacing, ChartColors, Fonts } from '@/constants/theme';
import { SavingCategory, DEFAULT_SAVING_CATEGORIES } from '@/types/local-database';
import { useSelectedOshiContext } from '@/contexts/selected-oshi-context';

export default function RecordSavingsScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { addSavings, loading } = useGoalMutations();
  const { selectedOshi, selectedGoalId } = useSelectedOshiContext();
  const { goals, refetch: refetchGoals } = useActiveGoals(selectedOshi?.id);

  const [selectedCategory, setSelectedCategory] = useState<SavingCategory | null>(null);
  const [customAmount, setCustomAmount] = useState('');
  const [customMemo, setCustomMemo] = useState('');
  const [isCustomMode, setIsCustomMode] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refetchGoals();
    }, [refetchGoals])
  );

  // ホームで選択中の目標を取得（貯金先）
  const activeGoal = goals.find((g) => g.id === selectedGoalId) || (goals.length > 0 ? goals[0] : null);

  // 目標に設定されたカテゴリ、または デフォルトカテゴリを使用
  const savingCategories: SavingCategory[] =
    activeGoal?.saving_categories && activeGoal.saving_categories.length > 0
      ? activeGoal.saving_categories
      : DEFAULT_SAVING_CATEGORIES;

  const handleRecord = async () => {
    if (!selectedCategory && !isCustomMode) {
      Alert.alert('エラー', 'カテゴリを選択してください');
      return;
    }

    const amount = isCustomMode
      ? Number(customAmount.replace(/,/g, ''))
      : selectedCategory?.amount || 0;

    if (amount <= 0) {
      Alert.alert('エラー', '金額を入力してください');
      return;
    }

    const memo = isCustomMode
      ? customMemo || 'カスタム貯金'
      : selectedCategory?.label || '';

    if (activeGoal) {
      const success = await addSavings(activeGoal.id, amount, memo);
      if (success) {
        router.back();
      } else {
        Alert.alert('エラー', '記録に失敗しました');
      }
    } else {
      Alert.alert(
        '目標がありません',
        '先に貯金目標を作成してください',
        [
          { text: 'キャンセル', style: 'cancel' },
          {
            text: '目標を作成',
            onPress: () => {
              router.replace('/goal/create');
            },
          },
        ]
      );
    }
  };

  const formatAmount = (value: string) => {
    const num = value.replace(/[^0-9]/g, '');
    if (!num) return '';
    return Number(num).toLocaleString('ja-JP');
  };

  const handleCustomAmountChange = (text: string) => {
    const numericValue = text.replace(/[^0-9]/g, '');
    setCustomAmount(numericValue ? formatAmount(numericValue) : '');
  };

  const currentAmount = isCustomMode
    ? Number(customAmount.replace(/,/g, '')) || 0
    : selectedCategory?.amount || 0;

  // 目標がない場合
  if (!activeGoal) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.dragHandleContainer}>
          <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
        </View>

        <Animated.View
          entering={FadeInDown.delay(0).duration(300)}
          style={styles.header}
        >
          <Pressable
            onPress={() => router.back()}
            style={[styles.closeButton, { backgroundColor: colors.card }]}
          >
            <Ionicons name="close" size={20} color={colors.textSecondary} />
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              貯金を記録
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
              RECORD SAVINGS
            </Text>
          </View>
          <View style={{ width: 36 }} />
        </Animated.View>

        <View style={styles.emptyContainer}>
          <Ionicons name="flag-outline" size={64} color={colors.textTertiary} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            目標を設定しよう
          </Text>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            まず目標金額とカテゴリごとの{'\n'}貯金額を設定してください
          </Text>
          <Pressable
            onPress={() => router.replace('/goal/create')}
            style={({ pressed }) => [
              styles.emptyButton,
              { backgroundColor: colors.primary },
              pressed && { opacity: 0.8 },
            ]}
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.emptyButtonText}>目標を作成</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ドラッグハンドル */}
      <View style={styles.dragHandleContainer}>
        <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
      </View>

      {/* ヘッダー */}
      <Animated.View
        entering={FadeInDown.delay(0).duration(300)}
        style={styles.header}
      >
        <Pressable
          onPress={() => router.back()}
          style={[styles.closeButton, { backgroundColor: colors.card }]}
        >
          <Ionicons name="close" size={20} color={colors.textSecondary} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            貯金を記録
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            RECORD SAVINGS
          </Text>
        </View>
        <Pressable
          onPress={() => {
            setIsCustomMode(!isCustomMode);
            setSelectedCategory(null);
          }}
          style={[styles.editButton, { backgroundColor: colors.card }]}
        >
          <Ionicons
            name={isCustomMode ? 'grid' : 'create'}
            size={18}
            color={colors.textSecondary}
          />
        </Pressable>
      </Animated.View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 120 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {isCustomMode ? (
          /* カスタム入力モード */
          <Animated.View entering={FadeInDown.delay(50).duration(300)}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              カスタム記録
            </Text>

            {/* 金額入力 */}
            <View style={[styles.inputCard, { backgroundColor: colors.card }]}>
              <View style={styles.inputHeader}>
                <Ionicons name="cash" size={18} color={ChartColors[3]} />
                <Text style={[styles.inputLabel, { color: colors.text }]}>
                  金額
                </Text>
              </View>
              <View style={styles.amountInputContainer}>
                <Text style={[styles.currencySymbol, { color: colors.textSecondary }]}>
                  ¥
                </Text>
                <TextInput
                  style={[styles.amountInput, { color: colors.text }]}
                  placeholder="1,000"
                  placeholderTextColor={colors.textTertiary}
                  value={customAmount}
                  onChangeText={handleCustomAmountChange}
                  keyboardType="numeric"
                />
              </View>
            </View>

            {/* メモ入力 */}
            <View style={[styles.inputCard, { backgroundColor: colors.card, marginTop: Spacing.md }]}>
              <View style={styles.inputHeader}>
                <Ionicons name="document-text" size={18} color={colors.textSecondary} />
                <Text style={[styles.inputLabel, { color: colors.text }]}>
                  メモ（任意）
                </Text>
              </View>
              <TextInput
                style={[styles.textInput, { color: colors.text }]}
                placeholder="何のための貯金？"
                placeholderTextColor={colors.textTertiary}
                value={customMemo}
                onChangeText={setCustomMemo}
              />
            </View>
          </Animated.View>
        ) : (
          /* カテゴリ選択モード */
          <Animated.View entering={FadeInDown.delay(50).duration(300)}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              よく使う項目から記録
            </Text>

            <View style={styles.eventGrid}>
              {savingCategories.map((category) => {
                const isSelected = selectedCategory?.id === category.id;
                return (
                  <Pressable
                    key={category.id}
                    onPress={() => setSelectedCategory(isSelected ? null : category)}
                    style={({ pressed }) => [
                      styles.eventItem,
                      {
                        backgroundColor: isSelected ? category.color + '20' : colors.card,
                        borderColor: isSelected ? category.color : 'transparent',
                      },
                      pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
                    ]}
                  >
                    <View
                      style={[
                        styles.eventIconContainer,
                        { backgroundColor: isSelected ? category.color + '30' : colors.backgroundSecondary },
                      ]}
                    >
                      <Ionicons
                        name={category.icon as any}
                        size={24}
                        color={isSelected ? category.color : colors.textSecondary}
                      />
                    </View>
                    <Text
                      style={[
                        styles.eventLabel,
                        { color: isSelected ? category.color : colors.text },
                      ]}
                    >
                      {category.label}
                    </Text>
                    <View style={styles.eventAmountContainer}>
                      <View
                        style={[
                          styles.eventAmountDot,
                          { backgroundColor: category.color },
                        ]}
                      />
                      <Text
                        style={[
                          styles.eventAmount,
                          { color: isSelected ? category.color : colors.textSecondary },
                        ]}
                      >
                        ¥{category.amount.toLocaleString()}
                      </Text>
                    </View>
                    {isSelected && (
                      <View style={[styles.selectedCheck, { backgroundColor: category.color }]}>
                        <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                      </View>
                    )}
                  </Pressable>
                );
              })}

              {/* 編集ボタン */}
              <Pressable
                onPress={() => router.push(`/goal/${activeGoal.id}`)}
                style={({ pressed }) => [
                  styles.eventItem,
                  styles.editCategoryItem,
                  { backgroundColor: colors.card },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <View
                  style={[
                    styles.eventIconContainer,
                    { backgroundColor: colors.backgroundSecondary },
                  ]}
                >
                  <Ionicons
                    name="settings-outline"
                    size={24}
                    color={colors.textSecondary}
                  />
                </View>
                <Text style={[styles.eventLabel, { color: colors.textSecondary }]}>
                  編集
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        )}

        {/* 貯金先の目標 */}
        <Animated.View
          entering={FadeInDown.delay(150).duration(300)}
          style={styles.goalSection}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            貯金先
          </Text>
          <View style={[styles.goalCard, { backgroundColor: colors.card }]}>
            <View style={styles.goalInfo}>
              <Text style={[styles.goalTitle, { color: colors.text }]} numberOfLines={1}>
                {activeGoal.title}
              </Text>
              <Text style={[styles.goalProgress, { color: colors.textSecondary }]}>
                ¥{activeGoal.current_amount.toLocaleString()} / ¥{activeGoal.target_amount.toLocaleString()}
              </Text>
            </View>
            <View style={[styles.goalProgressBar, { backgroundColor: colors.backgroundSecondary }]}>
              <View
                style={[
                  styles.goalProgressFill,
                  {
                    backgroundColor: colors.primary,
                    width: `${Math.min((activeGoal.current_amount / activeGoal.target_amount) * 100, 100)}%`,
                  },
                ]}
              />
            </View>
          </View>
        </Animated.View>
      </ScrollView>

      {/* 記録ボタン */}
      <Animated.View
        entering={FadeInDown.delay(200).duration(300)}
        style={[
          styles.buttonContainer,
          {
            paddingBottom: insets.bottom + Spacing.md,
            backgroundColor: colors.background,
          },
        ]}
      >
        {/* 金額プレビュー */}
        {currentAmount > 0 && (
          <View style={[styles.amountPreview, { backgroundColor: colors.card }]}>
            <Text style={[styles.amountPreviewLabel, { color: colors.textSecondary }]}>
              貯金額
            </Text>
            <Text style={[styles.amountPreviewValue, { color: colors.primary }]}>
              +¥{currentAmount.toLocaleString()}
            </Text>
          </View>
        )}

        <Pressable
          onPress={handleRecord}
          disabled={loading || currentAmount <= 0}
          style={({ pressed }) => [
            styles.recordButton,
            pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 },
            (loading || currentAmount <= 0) && { opacity: 0.5 },
          ]}
        >
          <LinearGradient
            colors={[colors.primary, '#FF7BA8']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.recordButtonGradient}
          >
            {loading ? (
              <Text style={styles.recordButtonText}>記録中...</Text>
            ) : (
              <>
                <Ionicons name="add-circle" size={22} color="#FFFFFF" />
                <Text style={styles.recordButtonText}>記録する</Text>
              </>
            )}
          </LinearGradient>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  dragHandleContainer: {
    alignItems: 'center',
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xs,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    fontFamily: Fonts.sans,
  },
  headerSubtitle: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 2,
    marginTop: 2,
    fontFamily: Fonts.sans,
  },
  editButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.md,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: Spacing.md,
    fontFamily: Fonts.sans,
  },
  // Empty state
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: Spacing.md,
    fontFamily: Fonts.sans,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
    fontFamily: Fonts.sans,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 16,
    marginTop: Spacing.md,
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    fontFamily: Fonts.sans,
  },
  // Event Grid
  eventGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  eventItem: {
    width: '30%',
    aspectRatio: 0.9,
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    position: 'relative',
  },
  editCategoryItem: {
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  eventIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  eventLabel: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 6,
    fontFamily: Fonts.sans,
  },
  eventAmountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  eventAmountDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  eventAmount: {
    fontSize: 11,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  selectedCheck: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Custom Input
  inputCard: {
    borderRadius: 16,
    padding: Spacing.md,
  },
  inputHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.sm,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: Fonts.sans,
  },
  textInput: {
    fontSize: 16,
    fontWeight: '500',
    padding: 0,
    fontFamily: Fonts.sans,
  },
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
  },
  currencySymbol: {
    fontSize: 28,
    fontWeight: '700',
    marginRight: 8,
    lineHeight: 40,
  },
  amountInput: {
    fontSize: 28,
    fontWeight: '700',
    fontFamily: 'monospace',
    flex: 1,
    padding: 0,
    paddingVertical: 8,
    minHeight: 44,
    lineHeight: 36,
  },
  // Goal Section
  goalSection: {
    marginTop: Spacing.lg,
  },
  goalCard: {
    borderRadius: 16,
    padding: Spacing.md,
  },
  goalInfo: {
    marginBottom: Spacing.sm,
  },
  goalTitle: {
    fontSize: 14,
    fontWeight: '700',
    fontFamily: Fonts.sans,
  },
  goalProgress: {
    fontSize: 12,
    marginTop: 4,
    fontFamily: Fonts.sans,
  },
  goalProgressBar: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  goalProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  // Button Container
  buttonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  amountPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderRadius: 12,
  },
  amountPreviewLabel: {
    fontSize: 14,
    fontWeight: '500',
    fontFamily: Fonts.sans,
  },
  amountPreviewValue: {
    fontSize: 20,
    fontWeight: '800',
    fontFamily: 'monospace',
  },
  recordButton: {
    borderRadius: 16,
    shadowColor: '#FF4D8D',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  recordButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 18,
    borderRadius: 16,
  },
  recordButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    fontFamily: Fonts.sans,
  },
});
