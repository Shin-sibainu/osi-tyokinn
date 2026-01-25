import { useState, useCallback, useRef, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  RefreshControl,
  TextInput,
  Modal,
} from 'react-native';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Swipeable } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';

import { useThemeColors } from '@/hooks/use-theme-colors';
import { useGoal, useGoalMutations } from '@/hooks/use-goals';
import { useSavingsRecords, useSavingsMutations } from '@/hooks/use-savings';
import {
  useAllCategories,
  useCustomCategoryMutations,
} from '@/hooks/use-custom-categories';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { SavingsProgress } from '@/components/ui/progress-bar';
import { Input, AmountInput } from '@/components/ui/input';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { CategoryEditModal } from '@/components/category-edit-modal';
import {
  Spacing,
  Typography,
  Fonts,
  BorderRadius,
  CategoryColors,
} from '@/constants/theme';
import { SavingCategory, DEFAULT_SAVING_CATEGORIES, CustomSavingCategory } from '@/types/local-database';

export default function GoalDetailScreen() {
  const { id, openCategory } = useLocalSearchParams<{ id: string; openCategory?: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();

  const { goal, loading, refetch } = useGoal(id);
  const { records, refetch: refetchRecords } = useSavingsRecords(id);
  const { addSavings, deleteGoal, updateGoal, loading: mutationLoading } = useGoalMutations();
  const { deleteSavingsRecord, loading: deleteLoading } = useSavingsMutations();

  // カスタムカテゴリ管理
  const { categories: allCategories, customCategories, refetch: refetchCategories } = useAllCategories();
  const { createCategory, updateCategory, deleteCategory, loading: categoryMutationLoading } = useCustomCategoryMutations();

  const [showAddForm, setShowAddForm] = useState(false);
  const [addAmount, setAddAmount] = useState('');
  const [addMemo, setAddMemo] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // カテゴリ編集用
  const [showCategoryEdit, setShowCategoryEdit] = useState(false);
  const [editingCategories, setEditingCategories] = useState<SavingCategory[]>([]);

  // カテゴリ追加/編集モーダル用
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<SavingCategory | null>(null);

  // 日付フィルター用
  const [filterDate, setFilterDate] = useState<Date>(new Date());
  const [showAllRecords, setShowAllRecords] = useState(true);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetch(), refetchRecords()]);
    setRefreshing(false);
  }, [refetch, refetchRecords]);

  useFocusEffect(
    useCallback(() => {
      refetch();
      refetchRecords();
    }, [refetch, refetchRecords])
  );

  // クエリパラメータでカテゴリ編集モーダルを自動で開く
  useEffect(() => {
    if (openCategory === 'true' && goal && !showCategoryEdit) {
      openCategoryEditModal();
    }
  }, [openCategory, goal]);

  const openCategoryEditModal = () => {
    // 目標に設定済みのカテゴリがあればそれを使う、なければ全カテゴリを使う
    const categories =
      goal?.saving_categories && goal.saving_categories.length > 0
        ? goal.saving_categories
        : allCategories;
    setEditingCategories(categories.map((cat) => ({ ...cat })));
    setShowCategoryEdit(true);
  };

  const handleAddSavings = async () => {
    if (!addAmount || Number(addAmount) <= 0) {
      Alert.alert('エラー', '金額を入力してください');
      return;
    }

    const success = await addSavings(id!, Number(addAmount), addMemo || undefined);
    if (success) {
      setAddAmount('');
      setAddMemo('');
      setShowAddForm(false);
      refetch();
      refetchRecords();
    }
  };

  const handleDelete = () => {
    Alert.alert(
      '目標を削除',
      'この目標を削除しますか？関連する貯金記録もすべて削除されます。',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除',
          style: 'destructive',
          onPress: async () => {
            const success = await deleteGoal(id!);
            if (success) {
              router.back();
            }
          },
        },
      ]
    );
  };

  const openCategoryEdit = () => {
    openCategoryEditModal();
  };

  const handleCategoryAmountChange = (categoryId: string, value: string) => {
    const numericValue = value.replace(/[^0-9]/g, '');
    const amount = numericValue ? Number(numericValue) : 0;
    setEditingCategories((prev) =>
      prev.map((cat) => (cat.id === categoryId ? { ...cat, amount } : cat))
    );
  };

  const handleSaveCategories = async () => {
    const validCategories = editingCategories.filter((cat) => cat.amount > 0);
    const updated = await updateGoal(id!, {
      saving_categories: validCategories,
    } as any);
    if (updated) {
      setShowCategoryEdit(false);
      refetch();
    } else {
      Alert.alert('エラー', 'カテゴリの更新に失敗しました');
    }
  };

  // 新しいカテゴリを追加
  const handleAddNewCategory = () => {
    setEditingCategory(null);
    // カテゴリ編集モーダルを閉じてからカテゴリ追加モーダルを開く
    setShowCategoryEdit(false);
    setTimeout(() => {
      setShowCategoryForm(true);
    }, 100);
  };

  // 既存カテゴリを編集
  const handleEditCategory = (category: SavingCategory) => {
    setEditingCategory(category);
    // カテゴリ編集モーダルを閉じてからカテゴリ編集モーダルを開く
    setShowCategoryEdit(false);
    setTimeout(() => {
      setShowCategoryForm(true);
    }, 100);
  };

  // カテゴリフォームの保存
  const handleSaveCategoryForm = async (data: { label: string; icon: string; color: string; amount: number }) => {
    if (editingCategory) {
      // 編集の場合
      const isCustom = editingCategory.id.startsWith('custom_');
      if (isCustom) {
        // カスタムカテゴリの更新
        const updated = await updateCategory(editingCategory.id, data);
        if (updated) {
          // 編集中のカテゴリリストも更新
          setEditingCategories((prev) =>
            prev.map((cat) =>
              cat.id === editingCategory.id ? { ...cat, ...data } : cat
            )
          );
          await refetchCategories();
        }
      } else {
        // デフォルトカテゴリの場合は、編集中リストのみ更新（金額のみ）
        setEditingCategories((prev) =>
          prev.map((cat) =>
            cat.id === editingCategory.id ? { ...cat, amount: data.amount } : cat
          )
        );
      }
    } else {
      // 新規作成の場合
      const newCategory = await createCategory(data);
      if (newCategory) {
        // 編集中のカテゴリリストに追加
        setEditingCategories((prev) => [...prev, newCategory]);
        await refetchCategories();
      }
    }
    setShowCategoryForm(false);
    setEditingCategory(null);
  };

  // カテゴリの削除
  const handleDeleteCategory = async () => {
    if (!editingCategory) return;

    const isCustom = editingCategory.id.startsWith('custom_');
    if (isCustom) {
      const success = await deleteCategory(editingCategory.id);
      if (success) {
        setEditingCategories((prev) =>
          prev.filter((cat) => cat.id !== editingCategory.id)
        );
        await refetchCategories();
      }
    } else {
      // デフォルトカテゴリは削除できない（リストから除外するのみ）
      setEditingCategories((prev) =>
        prev.filter((cat) => cat.id !== editingCategory.id)
      );
    }
    setShowCategoryForm(false);
    setEditingCategory(null);
  };

  const formatAmount = (amount: number) => {
    return `¥${amount.toLocaleString('ja-JP')}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // 日付フィルター処理
  const filteredRecords = showAllRecords
    ? records
    : records.filter((record) => {
        const recordDate = new Date(record.created_at);
        return (
          recordDate.getMonth() === filterDate.getMonth() &&
          recordDate.getFullYear() === filterDate.getFullYear()
        );
      });

  // 月を変更
  const goToPrevMonth = () => {
    setShowAllRecords(false);
    setFilterDate(new Date(filterDate.getFullYear(), filterDate.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    setShowAllRecords(false);
    const nextMonth = new Date(filterDate.getFullYear(), filterDate.getMonth() + 1, 1);
    if (nextMonth <= new Date()) {
      setFilterDate(nextMonth);
    }
  };

  // 貯金記録を削除
  const handleDeleteRecord = (recordId: string, amount: number) => {
    Alert.alert(
      '記録を削除',
      `この貯金記録（¥${amount.toLocaleString()}）を削除しますか？\n目標の貯金額から差し引かれます。`,
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除',
          style: 'destructive',
          onPress: async () => {
            const success = await deleteSavingsRecord(recordId);
            if (success) {
              refetch();
              refetchRecords();
            } else {
              Alert.alert('エラー', '記録の削除に失敗しました');
            }
          },
        },
      ]
    );
  };

  if (loading || !goal) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            読み込み中...
          </Text>
        </View>
      </View>
    );
  }

  const categoryColor =
    CategoryColors[goal.category as keyof typeof CategoryColors] ||
    colors.primary;
  const themeColor = goal.oshi?.color || categoryColor;

  // 目標に設定されたカテゴリ
  const savingCategories =
    goal.saving_categories && goal.saving_categories.length > 0
      ? goal.saving_categories
      : DEFAULT_SAVING_CATEGORIES;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ヘッダー */}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + Spacing.sm,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <IconSymbol name="chevron.left" size={24} color={colors.text} />
        </Pressable>
        <Text
          style={[
            styles.headerTitle,
            { color: colors.text, fontFamily: Fonts.sans },
          ]}
          numberOfLines={1}
        >
          {goal.title}
        </Text>
        <Pressable onPress={handleDelete} style={styles.menuButton}>
          <IconSymbol name="trash" size={20} color={colors.error} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={{
          paddingBottom: insets.bottom + Spacing.xl,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* 進捗カード */}
        <Animated.View entering={FadeInDown.delay(0).duration(400)}>
          <Card style={styles.progressCard}>
            <CardContent>
              <View style={styles.goalInfo}>
                <View
                  style={[
                    styles.categoryBadge,
                    { backgroundColor: categoryColor + '20' },
                  ]}
                >
                  <View
                    style={[
                      styles.categoryDot,
                      { backgroundColor: categoryColor },
                    ]}
                  />
                  <Text
                    style={[
                      styles.categoryText,
                      { color: categoryColor, fontFamily: Fonts.sans },
                    ]}
                  >
                    {goal.category === 'goods'
                      ? 'グッズ'
                      : goal.category === 'event'
                      ? 'イベント'
                      : goal.category === 'travel'
                      ? '遠征'
                      : 'その他'}
                  </Text>
                </View>
                {goal.oshi && (
                  <View style={styles.oshiBadge}>
                    <View
                      style={[
                        styles.oshiDot,
                        { backgroundColor: goal.oshi.color || colors.primary },
                      ]}
                    />
                    <Text
                      style={[
                        styles.oshiText,
                        { color: colors.textSecondary, fontFamily: Fonts.sans },
                      ]}
                    >
                      {goal.oshi.name}
                    </Text>
                  </View>
                )}
              </View>

              <SavingsProgress
                current={goal.current_amount}
                target={goal.target_amount}
                color={themeColor}
                showAmounts
                style={{ marginTop: Spacing.md }}
              />

              {goal.deadline && (
                <Text
                  style={[
                    styles.deadline,
                    { color: colors.textTertiary, fontFamily: Fonts.sans },
                  ]}
                >
                  期限: {formatDate(goal.deadline)}
                </Text>
              )}

              {goal.status === 'completed' && (
                <View
                  style={[
                    styles.completedBanner,
                    { backgroundColor: colors.successLight },
                  ]}
                >
                  <IconSymbol
                    name="checkmark.circle.fill"
                    size={20}
                    color={colors.success}
                  />
                  <Text
                    style={[
                      styles.completedText,
                      { color: colors.success, fontFamily: Fonts.sans },
                    ]}
                  >
                    目標達成！おめでとう！🎉
                  </Text>
                </View>
              )}
            </CardContent>
          </Card>
        </Animated.View>

        {/* 貯金追加フォーム */}
        {goal.status === 'active' && (
          <Animated.View entering={FadeInDown.delay(100).duration(400)}>
            {showAddForm ? (
              <Card style={styles.addFormCard}>
                <CardContent>
                  <Text
                    style={[
                      styles.formTitle,
                      { color: colors.text, fontFamily: Fonts.sans },
                    ]}
                  >
                    貯金を追加
                  </Text>
                  <AmountInput
                    label="金額"
                    placeholder="1000"
                    value={addAmount}
                    onChangeValue={setAddAmount}
                    containerStyle={{ marginBottom: Spacing.md }}
                  />
                  <Input
                    label="メモ（任意）"
                    placeholder="給料日だから..."
                    value={addMemo}
                    onChangeText={setAddMemo}
                    containerStyle={{ marginBottom: Spacing.md }}
                  />
                  <View style={styles.formButtons}>
                    <Button
                      variant="ghost"
                      onPress={() => setShowAddForm(false)}
                      style={{ flex: 1 }}
                    >
                      キャンセル
                    </Button>
                    <Button
                      variant="primary"
                      onPress={handleAddSavings}
                      loading={mutationLoading}
                      style={{ flex: 1 }}
                    >
                      追加
                    </Button>
                  </View>
                </CardContent>
              </Card>
            ) : (
              <View style={{ paddingHorizontal: Spacing.md }}>
                <Button
                  variant="primary"
                  fullWidth
                  onPress={() => setShowAddForm(true)}
                  icon={<IconSymbol name="plus" size={20} color="#FFFFFF" />}
                >
                  貯金を追加
                </Button>
              </View>
            )}
          </Animated.View>
        )}

        {/* 貯金カテゴリ設定 */}
        <Animated.View entering={FadeInDown.delay(150).duration(400)}>
          <View style={styles.sectionHeader}>
            <Text
              style={[
                styles.sectionTitle,
                { color: colors.text, fontFamily: Fonts.sans },
              ]}
            >
              貯金カテゴリ
            </Text>
            <Pressable onPress={openCategoryEdit}>
              <Text
                style={[
                  styles.editLink,
                  { color: colors.primary, fontFamily: Fonts.sans },
                ]}
              >
                編集
              </Text>
            </Pressable>
          </View>

          <View style={styles.categoryList}>
            {savingCategories.slice(0, 6).map((category) => (
              <View
                key={category.id}
                style={[styles.categoryItem, { backgroundColor: colors.card }]}
              >
                <View
                  style={[
                    styles.categoryIcon,
                    { backgroundColor: category.color + '20' },
                  ]}
                >
                  <Ionicons
                    name={category.icon as any}
                    size={16}
                    color={category.color}
                  />
                </View>
                <Text
                  style={[styles.categoryName, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {category.label}
                </Text>
                <Text style={[styles.categoryAmount, { color: colors.textSecondary }]}>
                  ¥{category.amount.toLocaleString()}
                </Text>
              </View>
            ))}
            {savingCategories.length > 6 && (
              <Pressable
                onPress={openCategoryEdit}
                style={[styles.categoryItem, styles.moreItem, { backgroundColor: colors.card }]}
              >
                <Text style={[styles.moreText, { color: colors.textSecondary }]}>
                  +{savingCategories.length - 6}個
                </Text>
              </Pressable>
            )}
          </View>
        </Animated.View>

        {/* 貯金履歴 */}
        <Animated.View entering={FadeInDown.delay(200).duration(400)}>
          <View style={styles.sectionHeader}>
            <Text
              style={[
                styles.sectionTitle,
                { color: colors.text, fontFamily: Fonts.sans },
              ]}
            >
              貯金履歴
            </Text>
            <Text
              style={[
                styles.recordCount,
                { color: colors.textSecondary, fontFamily: Fonts.sans },
              ]}
            >
              {filteredRecords.length}件{!showAllRecords && ` / ${records.length}件`}
            </Text>
          </View>

          {/* 日付フィルター */}
          {records.length > 0 && (
            <View style={styles.dateFilterContainer}>
              <View style={[styles.dateFilter, { backgroundColor: colors.card }]}>
                <Pressable
                  onPress={goToPrevMonth}
                  style={[styles.dateNavButton, { backgroundColor: colors.backgroundSecondary }]}
                >
                  <Ionicons name="chevron-back" size={16} color={colors.textSecondary} />
                </Pressable>

                <Pressable
                  onPress={() => setShowAllRecords(true)}
                  style={[
                    styles.dateLabel,
                    showAllRecords && { backgroundColor: colors.primary + '20' },
                  ]}
                >
                  <Text
                    style={[
                      styles.dateLabelText,
                      { color: showAllRecords ? colors.primary : colors.text },
                    ]}
                  >
                    {showAllRecords
                      ? '全期間'
                      : `${filterDate.getFullYear()}年${filterDate.getMonth() + 1}月`}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={goToNextMonth}
                  style={[styles.dateNavButton, { backgroundColor: colors.backgroundSecondary }]}
                  disabled={
                    filterDate.getMonth() === new Date().getMonth() &&
                    filterDate.getFullYear() === new Date().getFullYear()
                  }
                >
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={
                      filterDate.getMonth() === new Date().getMonth() &&
                      filterDate.getFullYear() === new Date().getFullYear()
                        ? colors.textTertiary
                        : colors.textSecondary
                    }
                  />
                </Pressable>
              </View>
            </View>
          )}

          {filteredRecords.length === 0 ? (
            <Card style={styles.emptyCard}>
              <CardContent style={styles.emptyContent}>
                <IconSymbol
                  name="yensign.circle"
                  size={48}
                  color={colors.textTertiary}
                />
                <Text
                  style={[
                    styles.emptyText,
                    { color: colors.textSecondary, fontFamily: Fonts.sans },
                  ]}
                >
                  {records.length === 0
                    ? 'まだ貯金記録がありません'
                    : 'この期間の記録はありません'}
                </Text>
              </CardContent>
            </Card>
          ) : (
            <Card style={styles.recordsCard}>
              <CardContent style={{ padding: 0, overflow: 'hidden' }}>
                {filteredRecords.map((record, index) => {
                  const renderRightActions = () => (
                    <Pressable
                      onPress={() => handleDeleteRecord(record.id, record.amount)}
                      style={[styles.swipeDeleteButton, { backgroundColor: colors.error }]}
                    >
                      <Ionicons name="trash" size={20} color="#FFFFFF" />
                      <Text style={styles.swipeDeleteText}>削除</Text>
                    </Pressable>
                  );

                  return (
                    <Swipeable
                      key={record.id}
                      renderRightActions={renderRightActions}
                      overshootRight={false}
                      friction={2}
                    >
                      <View
                        style={[
                          styles.recordItem,
                          { backgroundColor: colors.card },
                          index !== filteredRecords.length - 1 && {
                            borderBottomWidth: 1,
                            borderBottomColor: colors.border,
                          },
                        ]}
                      >
                        <View style={styles.recordInfo}>
                          <Text
                            style={[
                              styles.recordAmount,
                              { color: themeColor, fontFamily: Fonts.sans },
                            ]}
                          >
                            +{formatAmount(record.amount)}
                          </Text>
                          {record.memo && (
                            <Text
                              style={[
                                styles.recordMemo,
                                { color: colors.textSecondary, fontFamily: Fonts.sans },
                              ]}
                              numberOfLines={1}
                            >
                              {record.memo}
                            </Text>
                          )}
                        </View>
                        <View style={styles.recordRight}>
                          <Text
                            style={[
                              styles.recordDate,
                              { color: colors.textTertiary, fontFamily: Fonts.sans },
                            ]}
                          >
                            {formatDate(record.created_at)}
                          </Text>
                          <Pressable
                            onPress={() => handleDeleteRecord(record.id, record.amount)}
                            disabled={deleteLoading}
                            style={({ pressed }) => [
                              styles.deleteButton,
                              { backgroundColor: colors.errorLight },
                              pressed && { opacity: 0.7 },
                            ]}
                          >
                            <Ionicons name="remove-circle" size={18} color={colors.error} />
                          </Pressable>
                        </View>
                      </View>
                    </Swipeable>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </Animated.View>
      </ScrollView>

      {/* カテゴリ編集モーダル */}
      <Modal
        visible={showCategoryEdit}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowCategoryEdit(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Pressable onPress={() => setShowCategoryEdit(false)}>
              <Text style={[styles.modalCancel, { color: colors.textSecondary }]}>
                キャンセル
              </Text>
            </Pressable>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              カテゴリ金額設定
            </Text>
            <Pressable onPress={handleSaveCategories} disabled={mutationLoading}>
              <Text
                style={[
                  styles.modalSave,
                  { color: colors.primary },
                  mutationLoading && { opacity: 0.5 },
                ]}
              >
                {mutationLoading ? '保存中...' : '保存'}
              </Text>
            </Pressable>
          </View>

          <ScrollView
            style={styles.modalContent}
            contentContainerStyle={{ padding: Spacing.md, paddingBottom: 100 }}
          >
            <Text style={[styles.modalHint, { color: colors.textSecondary }]}>
              イベントごとに貯金する金額を設定してください。{'\n'}
              0円のカテゴリは貯金画面に表示されません。{'\n'}
              カードをタップするとアイコンや色を編集できます。
            </Text>

            <View style={styles.editCategoryGrid}>
              {editingCategories.map((category) => {
                const isCustom = category.id.startsWith('custom_');
                return (
                  <Pressable
                    key={category.id}
                    onPress={() => handleEditCategory(category)}
                    style={({ pressed }) => [
                      styles.editCategoryCard,
                      { backgroundColor: colors.card },
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    {/* 削除ボタン */}
                    <Pressable
                      onPress={() => {
                        setEditingCategories((prev) => prev.filter((c) => c.id !== category.id));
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

                    <View style={styles.editCategoryHeader}>
                      <View
                        style={[
                          styles.editCategoryIcon,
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
                        style={[styles.editCategoryLabel, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {category.label}
                      </Text>
                    </View>
                    <View style={styles.editCategoryAmountRow}>
                      <Text
                        style={[styles.editCategoryCurrency, { color: colors.textSecondary }]}
                      >
                        ¥
                      </Text>
                      <TextInput
                        style={[styles.editCategoryAmountInput, { color: colors.text }]}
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
          </ScrollView>
        </View>
      </Modal>

      {/* カテゴリ追加/編集モーダル */}
      <CategoryEditModal
        visible={showCategoryForm}
        onClose={() => {
          setShowCategoryForm(false);
          setEditingCategory(null);
          // カテゴリ編集モーダルを再度開く
          setTimeout(() => {
            setShowCategoryEdit(true);
          }, 100);
        }}
        onSave={(data) => {
          handleSaveCategoryForm(data);
          // 保存後にカテゴリ編集モーダルを再度開く
          setTimeout(() => {
            setShowCategoryEdit(true);
          }, 100);
        }}
        onDelete={editingCategory?.id.startsWith('custom_') ? () => {
          handleDeleteCategory();
          // 削除後にカテゴリ編集モーダルを再度開く
          setTimeout(() => {
            setShowCategoryEdit(true);
          }, 100);
        } : undefined}
        initialData={editingCategory || undefined}
        isEditing={!!editingCategory}
        loading={categoryMutationLoading}
      />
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
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: Spacing.xs,
  },
  headerTitle: {
    ...Typography.bodyBold,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: Spacing.sm,
  },
  menuButton: {
    padding: Spacing.xs,
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    ...Typography.body,
  },
  progressCard: {
    margin: Spacing.md,
  },
  goalInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  categoryDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  categoryText: {
    ...Typography.small,
    fontWeight: '500',
  },
  oshiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  oshiDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  oshiText: {
    ...Typography.small,
  },
  deadline: {
    ...Typography.small,
    marginTop: Spacing.sm,
  },
  completedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.md,
    gap: Spacing.xs,
  },
  completedText: {
    ...Typography.bodyBold,
  },
  addFormCard: {
    margin: Spacing.md,
  },
  formTitle: {
    ...Typography.bodyBold,
    marginBottom: Spacing.md,
  },
  formButtons: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    ...Typography.h3,
  },
  editLink: {
    fontSize: 14,
    fontWeight: '500',
  },
  recordCount: {
    ...Typography.caption,
  },
  // カテゴリリスト
  categoryList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 8,
  },
  categoryIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryName: {
    fontSize: 13,
    fontWeight: '500',
    fontFamily: Fonts.sans,
  },
  categoryAmount: {
    fontSize: 12,
    fontFamily: 'monospace',
  },
  moreItem: {
    paddingHorizontal: 16,
  },
  moreText: {
    fontSize: 12,
    fontWeight: '500',
    fontFamily: Fonts.sans,
  },
  emptyCard: {
    marginHorizontal: Spacing.md,
  },
  recordsCard: {
    marginHorizontal: Spacing.md,
  },
  emptyContent: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    gap: Spacing.sm,
  },
  emptyText: {
    ...Typography.body,
  },
  recordItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  recordInfo: {
    flex: 1,
  },
  recordAmount: {
    ...Typography.bodyBold,
  },
  recordMemo: {
    ...Typography.small,
    marginTop: 2,
  },
  recordDate: {
    ...Typography.small,
  },
  recordRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swipeDeleteButton: {
    width: 80,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  swipeDeleteText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    fontFamily: Fonts.sans,
  },
  // Date filter
  dateFilterContainer: {
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
  },
  dateFilter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    padding: 6,
    gap: 8,
  },
  dateNavButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateLabel: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  dateLabelText: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: Fonts.sans,
  },
  // Modal styles
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  modalCancel: {
    fontSize: 16,
    fontFamily: Fonts.sans,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    fontFamily: Fonts.sans,
  },
  modalSave: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: Fonts.sans,
  },
  modalContent: {
    flex: 1,
  },
  modalHint: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: Spacing.lg,
    fontFamily: Fonts.sans,
  },
  // Edit category grid
  editCategoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  editCategoryCard: {
    width: '48%',
    borderRadius: 16,
    padding: 14,
  },
  editCategoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  editCategoryIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editCategoryLabel: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
    fontFamily: Fonts.sans,
  },
  editCategoryAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  editCategoryCurrency: {
    fontSize: 16,
    fontWeight: '600',
    marginRight: 4,
  },
  editCategoryAmountInput: {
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
    minHeight: 100,
    gap: 8,
  },
  addCategoryIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCategoryText: {
    fontSize: 12,
    fontWeight: '600',
    fontFamily: Fonts.sans,
  },
});
