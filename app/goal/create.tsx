import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  TextInput,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';

import { useThemeColors } from '@/hooks/use-theme-colors';
import { useGoalMutations, useActiveGoals } from '@/hooks/use-goals';
import { useSelectedOshiContext } from '@/contexts/selected-oshi-context';
import { useIsPro } from '@/hooks/use-subscription';
import {
  useAllCategories,
  useCustomCategoryMutations,
} from '@/hooks/use-custom-categories';
import { CategoryEditModal } from '@/components/category-edit-modal';
import { Spacing, ChartColors, Fonts, BorderRadius } from '@/constants/theme';
import { DEFAULT_SAVING_CATEGORIES, SavingCategory } from '@/types/local-database';

// 無料ユーザーの目標登録上限（推し毎）
const FREE_GOAL_LIMIT_PER_OSHI = 3;

export default function CreateGoalScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { createGoal, loading } = useGoalMutations();
  const { oshis, selectedOshiId: currentSelectedOshiId } = useSelectedOshiContext();
  const { isPro, isLoading: isLoadingPro } = useIsPro();

  // 目標情報
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  // 現在選択中の推しをデフォルトで選択
  const [selectedOshiId, setSelectedOshiId] = useState<string | null>(currentSelectedOshiId);
  
  // 選択中の推しに紐付いた目標を取得（制限チェック用）
  const { goals: oshiGoals } = useActiveGoals(selectedOshiId);

  // カスタムカテゴリ管理
  const { categories: allCategories, refetch: refetchCategories } = useAllCategories();
  const { createCategory, loading: categoryLoading } = useCustomCategoryMutations();
  
  // 無料ユーザーが上限に達しているかチェック（選択中の推し毎）
  const isLimitReached = !isPro && selectedOshiId && oshiGoals.length >= FREE_GOAL_LIMIT_PER_OSHI;

  // 貯金カテゴリの金額設定（デフォルト+カスタムカテゴリを使用）
  const [categories, setCategories] = useState<SavingCategory[]>([]);

  // カテゴリ追加モーダル用
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<SavingCategory | null>(null);

  // カテゴリリストの初期化・更新
  useEffect(() => {
    setCategories(allCategories.map((cat) => ({ ...cat })));
  }, [allCategories]);

  const handleCreate = async () => {
    if (!title.trim()) {
      Alert.alert('エラー', '目標名を入力してください');
      return;
    }

    const amount = Number(targetAmount.replace(/,/g, ''));
    if (!amount || amount <= 0) {
      Alert.alert('エラー', '目標金額を入力してください');
      return;
    }

    // 有効なカテゴリのみを保存（金額が0より大きいもの）
    const validCategories = categories.filter((cat) => cat.amount > 0);

    const goal = await createGoal({
      title: title.trim(),
      target_amount: amount,
      oshi_id: selectedOshiId,
      category: 'other',
      status: 'active',
      deadline: null,
      saving_categories: validCategories,
    });

    if (goal) {
      router.back();
    } else {
      Alert.alert('エラー', '目標の作成に失敗しました');
    }
  };

  const formatAmount = (value: string) => {
    const num = value.replace(/[^0-9]/g, '');
    if (!num) return '';
    return Number(num).toLocaleString('ja-JP');
  };

  const handleTargetAmountChange = (text: string) => {
    const numericValue = text.replace(/[^0-9]/g, '');
    setTargetAmount(numericValue ? formatAmount(numericValue) : '');
  };

  const handleCategoryAmountChange = (categoryId: string, value: string) => {
    const numericValue = value.replace(/[^0-9]/g, '');
    const amount = numericValue ? Number(numericValue) : 0;
    setCategories((prev) =>
      prev.map((cat) =>
        cat.id === categoryId ? { ...cat, amount } : cat
      )
    );
  };

  // 新しいカテゴリを追加
  const handleAddNewCategory = () => {
    setEditingCategory(null);
    setShowCategoryForm(true);
  };

  // 既存カテゴリを編集
  const handleEditCategory = (category: SavingCategory) => {
    setEditingCategory(category);
    setShowCategoryForm(true);
  };

  // カテゴリフォームの保存
  const handleSaveCategoryForm = async (data: { label: string; icon: string; color: string; amount: number }) => {
    if (editingCategory) {
      // 編集の場合（リスト内のみ更新）
      setCategories((prev) =>
        prev.map((cat) =>
          cat.id === editingCategory.id ? { ...cat, ...data } : cat
        )
      );
    } else {
      // 新規作成の場合
      const newCategory = await createCategory(data);
      if (newCategory) {
        setCategories((prev) => [...prev, newCategory]);
        await refetchCategories();
      }
    }
    setShowCategoryForm(false);
    setEditingCategory(null);
  };

  // 制限に達している場合はペイウォール誘導画面を表示
  if (isLimitReached && !isLoadingPro) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* ドラッグハンドル */}
        <View style={styles.dragHandleContainer}>
          <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
        </View>

        {/* ヘッダー */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={[styles.closeButton, { backgroundColor: colors.card }]}
          >
            <Ionicons name="close" size={20} color={colors.textSecondary} />
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              目標を作成
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
              NEW GOAL
            </Text>
          </View>
          <View style={{ width: 36 }} />
        </View>

        {/* プレミアム誘導 */}
        <View style={styles.limitContainer}>
          <LinearGradient
            colors={[colors.primary + '20', colors.background]}
            style={styles.limitGradient}
          >
            <View style={styles.limitIconContainer}>
              <Ionicons name="flag" size={64} color={colors.primary} />
              <View style={styles.limitBadge}>
                <Ionicons name="lock-closed" size={16} color="#FFFFFF" />
              </View>
            </View>
            
            <Text style={[styles.limitTitle, { color: colors.text, fontFamily: Fonts.sans }]}>
              目標の登録上限に達しました
            </Text>
            
            <Text style={[styles.limitDescription, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
              無料プランでは推し毎に目標を{FREE_GOAL_LIMIT_PER_OSHI}つまで{'\n'}
              登録できます。プレミアムにアップグレードして、{'\n'}
              無制限に目標を設定しましょう！
            </Text>

            <View style={styles.limitFeatures}>
              <View style={styles.limitFeatureItem}>
                <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                <Text style={[styles.limitFeatureText, { color: colors.text, fontFamily: Fonts.sans }]}>
                  目標を無制限に作成
                </Text>
              </View>
              <View style={styles.limitFeatureItem}>
                <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                <Text style={[styles.limitFeatureText, { color: colors.text, fontFamily: Fonts.sans }]}>
                  推しを無制限に登録
                </Text>
              </View>
              <View style={styles.limitFeatureItem}>
                <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                <Text style={[styles.limitFeatureText, { color: colors.text, fontFamily: Fonts.sans }]}>
                  限定テーマ・テンプレート
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() => router.push('/paywall')}
              style={({ pressed }) => [
                styles.upgradeButton,
                { backgroundColor: colors.primary },
                pressed && { transform: [{ scale: 0.98 }] },
              ]}
            >
              <Ionicons name="diamond" size={20} color="#FFFFFF" />
              <Text style={[styles.upgradeButtonText, { fontFamily: Fonts.sans }]}>
                プレミアムにアップグレード
              </Text>
            </Pressable>
          </LinearGradient>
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
            目標を作成
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            NEW GOAL
          </Text>
        </View>
        <View style={{ width: 36 }} />
      </Animated.View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 120 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* 目標名 */}
        <Animated.View entering={FadeInDown.delay(50).duration(300)}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            目標名
          </Text>
          <View style={[styles.inputCard, { backgroundColor: colors.card }]}>
            <TextInput
              style={[styles.textInput, { color: colors.text }]}
              placeholder="推し活貯金"
              placeholderTextColor={colors.textTertiary}
              value={title}
              onChangeText={setTitle}
            />
          </View>
        </Animated.View>

        {/* 目標金額 */}
        <Animated.View
          entering={FadeInDown.delay(100).duration(300)}
          style={{ marginTop: Spacing.lg }}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            目標金額
          </Text>
          <View style={[styles.inputCard, { backgroundColor: colors.card }]}>
            <View style={styles.amountInputContainer}>
              <Text style={[styles.currencySymbol, { color: colors.textSecondary }]}>
                ¥
              </Text>
              <TextInput
                style={[styles.amountInput, { color: colors.text }]}
                placeholder="100,000"
                placeholderTextColor={colors.textTertiary}
                value={targetAmount}
                onChangeText={handleTargetAmountChange}
                keyboardType="numeric"
              />
            </View>
          </View>
        </Animated.View>

        {/* 推し選択 */}
        {oshis.length > 0 && (
          <Animated.View
            entering={FadeInDown.delay(150).duration(300)}
            style={{ marginTop: Spacing.lg }}
          >
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                推しを選択
              </Text>
              {selectedOshiId && (
                <Text style={[styles.sectionHint, { color: colors.primary }]}>
                  選択中
                </Text>
              )}
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.oshiList}
            >
              {oshis.map((oshi) => {
                const isSelected = selectedOshiId === oshi.id;
                return (
                  <Pressable
                    key={oshi.id}
                    onPress={() =>
                      setSelectedOshiId(isSelected ? null : oshi.id)
                    }
                    style={[
                      styles.oshiChip,
                      {
                        backgroundColor: isSelected
                          ? oshi.color + '30'
                          : colors.card,
                        borderColor: isSelected ? oshi.color : 'transparent',
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.oshiDot,
                        { backgroundColor: oshi.color },
                      ]}
                    />
                    <Text
                      style={[
                        styles.oshiChipText,
                        { color: isSelected ? oshi.color : colors.text },
                      ]}
                    >
                      {oshi.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </Animated.View>
        )}

        {/* 貯金カテゴリ設定 */}
        <Animated.View
          entering={FadeInDown.delay(200).duration(300)}
          style={{ marginTop: Spacing.xl }}
        >
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              貯金カテゴリの金額設定
            </Text>
            <Text style={[styles.sectionHint, { color: colors.textSecondary }]}>
              イベントごとの貯金額
            </Text>
          </View>

          <View style={styles.categoryGrid}>
            {categories.map((category) => {
              const isCustom = category.id.startsWith('custom_');
              return (
                <Pressable
                  key={category.id}
                  onPress={() => handleEditCategory(category)}
                  style={({ pressed }) => [
                    styles.categoryCard,
                    { backgroundColor: colors.card },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  {/* 削除ボタン */}
                  <Pressable
                    onPress={() => {
                      setCategories((prev) => prev.filter((c) => c.id !== category.id));
                    }}
                    style={({ pressed }) => [
                      styles.categoryDeleteButton,
                      { backgroundColor: colors.backgroundSecondary },
                      pressed && { opacity: 0.7 },
                    ]}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="close" size={14} color={colors.textSecondary} />
                  </Pressable>

                  <View style={styles.categoryHeader}>
                    <View
                      style={[
                        styles.categoryIconContainer,
                        { backgroundColor: category.color + '20' },
                      ]}
                    >
                      <Ionicons
                        name={category.icon as any}
                        size={18}
                        color={category.color}
                      />
                    </View>
                    <Text
                      style={[styles.categoryLabel, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {category.label}
                    </Text>
                  </View>
                  <View style={styles.categoryAmountRow}>
                    <Text
                      style={[
                        styles.categoryCurrency,
                        { color: colors.textSecondary },
                      ]}
                    >
                      ¥
                    </Text>
                    <TextInput
                      style={[styles.categoryAmountInput, { color: colors.text }]}
                      placeholder="0"
                      placeholderTextColor={colors.textTertiary}
                      value={category.amount > 0 ? category.amount.toLocaleString() : ''}
                      onChangeText={(text) =>
                        handleCategoryAmountChange(category.id, text)
                      }
                      keyboardType="numeric"
                    />
                  </View>
                </Pressable>
              );
            })}

            {/* カテゴリ追加ボタン */}
            <Pressable
              onPress={handleAddNewCategory}
              style={({ pressed }) => [
                styles.addCategoryCard,
                { backgroundColor: colors.card, borderColor: colors.border },
                pressed && { opacity: 0.8 },
              ]}
            >
              <View style={[styles.addCategoryIcon, { backgroundColor: colors.primary + '20' }]}>
                <Ionicons name="add" size={24} color={colors.primary} />
              </View>
              <Text style={[styles.addCategoryText, { color: colors.primary }]}>
                カテゴリを追加
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </ScrollView>

      {/* 作成ボタン */}
      <Animated.View
        entering={FadeInDown.delay(250).duration(300)}
        style={[
          styles.buttonContainer,
          {
            paddingBottom: insets.bottom + Spacing.md,
            backgroundColor: colors.background,
          },
        ]}
      >
        <Pressable
          onPress={handleCreate}
          disabled={loading}
          style={({ pressed }) => [
            styles.createButton,
            pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 },
            loading && { opacity: 0.5 },
          ]}
        >
          <LinearGradient
            colors={[colors.primary, '#FF7BA8']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.createButtonGradient}
          >
            {loading ? (
              <Text style={styles.createButtonText}>作成中...</Text>
            ) : (
              <>
                <Ionicons name="flag" size={22} color="#FFFFFF" />
                <Text style={styles.createButtonText}>目標を作成</Text>
              </>
            )}
          </LinearGradient>
        </Pressable>
      </Animated.View>

      {/* カテゴリ追加/編集モーダル */}
      <CategoryEditModal
        visible={showCategoryForm}
        onClose={() => {
          setShowCategoryForm(false);
          setEditingCategory(null);
        }}
        onSave={handleSaveCategoryForm}
        initialData={editingCategory || undefined}
        isEditing={!!editingCategory}
        loading={categoryLoading}
      />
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.md,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: Spacing.sm,
    fontFamily: Fonts.sans,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: Spacing.md,
  },
  sectionHint: {
    fontSize: 11,
    fontFamily: Fonts.sans,
  },
  inputCard: {
    borderRadius: 16,
    padding: Spacing.md,
  },
  textInput: {
    fontSize: 16,
    fontWeight: '600',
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
  // 推し選択
  oshiList: {
    gap: Spacing.sm,
    paddingRight: Spacing.md,
  },
  oshiChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    gap: 8,
  },
  oshiDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  oshiChipText: {
    fontSize: 13,
    fontWeight: '600',
    fontFamily: Fonts.sans,
  },
  // カテゴリグリッド
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  categoryCard: {
    width: '48%',
    borderRadius: 16,
    padding: 14,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  categoryIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryLabel: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
    fontFamily: Fonts.sans,
  },
  categoryAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryCurrency: {
    fontSize: 16,
    fontWeight: '600',
    marginRight: 4,
  },
  categoryAmountInput: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'monospace',
    flex: 1,
    padding: 0,
    minHeight: 24,
  },
  // カテゴリ削除ボタン
  categoryDeleteButton: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  // カテゴリ追加ボタン
  addCategoryCard: {
    width: '48%',
    borderRadius: 16,
    padding: 14,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 90,
    gap: 6,
  },
  addCategoryIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCategoryText: {
    fontSize: 11,
    fontWeight: '600',
    fontFamily: Fonts.sans,
  },
  // ボタン
  buttonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: Spacing.md,
  },
  createButton: {
    borderRadius: 16,
    shadowColor: '#FF4D8D',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  createButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 18,
    borderRadius: 16,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    fontFamily: Fonts.sans,
  },
  // Limit reached styles
  limitContainer: {
    flex: 1,
  },
  limitGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  limitIconContainer: {
    position: 'relative',
    marginBottom: Spacing.lg,
  },
  limitBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#6B7280',
    alignItems: 'center',
    justifyContent: 'center',
  },
  limitTitle: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  limitDescription: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: Spacing.xl,
  },
  limitFeatures: {
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  limitFeatureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  limitFeatureText: {
    fontSize: 15,
    fontWeight: '500',
  },
  upgradeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    paddingVertical: 16,
    borderRadius: BorderRadius.lg,
    shadowColor: '#FF6B9D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  upgradeButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
});
