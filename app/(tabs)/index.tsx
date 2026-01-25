import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import {
  cancelAnimation,
  Easing,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  CelebrationModal,
  GoalSelector,
  HomeHeader,
  MainSavingsCard,
  QuickSaveSection,
  StatsGrid,
  WalletModal,
  CategoryAmountModal,
  triggerConfettiAnimation,
} from "@/components/home";
import { Spacing } from "@/constants/theme";
import { useSelectedOshiContext } from "@/contexts/selected-oshi-context";
import { useConfettiAnimations } from "@/hooks/use-confetti-animations";
import { useActiveGoals, useGoalMutations } from "@/hooks/use-goals";
import { useRecentSavings, useSavingsStats } from "@/hooks/use-savings";
import { useAllCategories } from "@/hooks/use-custom-categories";
import { useThemeColors } from "@/hooks/use-theme-colors";
import { localImageStorage } from "@/lib/local-image-storage";
import { SavingCategory } from "@/types/local-database";

export default function HomeScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);

  const { selectedOshi, oshis, refetchOshis, selectedGoalId, setSelectedGoalId } = useSelectedOshiContext();
  const { goals, refetch: refetchGoals } = useActiveGoals(selectedOshi?.id);
  const { refetch: refetchStats } = useSavingsStats();
  const { records, refetch: refetchRecords } = useRecentSavings(5);
  const { addSavings, updateGoal } = useGoalMutations();
  const { categories: allCategories, refetch: refetchCategories } = useAllCategories();
  const [savingCategoryId, setSavingCategoryId] = useState<string | null>(null);

  // 目標セレクター表示状態
  const [showGoalSelector, setShowGoalSelector] = useState(false);

  // 目標達成お祝いモーダル
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebratedGoalId, setCelebratedGoalId] = useState<string | null>(null);

  // ウォレットモーダル
  const [showWalletModal, setShowWalletModal] = useState(false);

  // カテゴリ金額設定モーダル
  const [showCategoryAmountModal, setShowCategoryAmountModal] = useState(false);

  // プログレスバーのアニメーション
  const progressAnimation = useSharedValue(0);
  const shineAnimation = useSharedValue(0);
  const glowAnimation = useSharedValue(0);
  const sparkleOpacity = useSharedValue(0);

  // 推しアイコンのアニメーション
  const oshiScale = useSharedValue(1);
  const oshiGlowPulse = useSharedValue(0);
  const oshiRotation = useSharedValue(0);

  // 紙吹雪アニメーション
  const confettiAnimations = useConfettiAnimations(20);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      refetchGoals(),
      refetchStats(),
      refetchRecords(),
      refetchOshis(),
      refetchCategories(),
    ]);
    setRefreshing(false);
  }, [refetchGoals, refetchStats, refetchRecords, refetchOshis, refetchCategories]);

  useFocusEffect(
    useCallback(() => {
      refetchGoals();
      refetchStats();
      refetchRecords();
      refetchOshis();
      refetchCategories();
    }, [refetchGoals, refetchStats, refetchRecords, refetchOshis, refetchCategories])
  );

  // 選択中の推しを追加してからの日数計算
  const startDate = selectedOshi ? new Date(selectedOshi.created_at) : new Date();
  const today = new Date();
  const daysSinceStart = Math.floor(
    (today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
  );
  const formattedStartDate = startDate
    .toLocaleDateString("ja-JP", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
    .replace(/\//g, ".");

  // メインの推し
  const mainOshi = selectedOshi;
  const oshiColor = mainOshi?.color || colors.primary;

  // 推しの画像が存在するかチェック
  const [oshiImageExists, setOshiImageExists] = useState(false);
  useEffect(() => {
    const checkImage = async () => {
      if (mainOshi?.image_url) {
        const exists = await localImageStorage.exists(mainOshi.image_url);
        setOshiImageExists(exists);
      } else {
        setOshiImageExists(false);
      }
    };
    checkImage();
  }, [mainOshi?.image_url]);

  // 今月の貯金額計算
  const thisMonthRecords = records.filter((r) => {
    const recordDate = new Date(r.created_at);
    const now = new Date();
    return (
      recordDate.getMonth() === now.getMonth() &&
      recordDate.getFullYear() === now.getFullYear()
    );
  });
  const thisMonthTotal = thisMonthRecords.reduce((sum, r) => sum + r.amount, 0);

  // 目標数を追跡（新しい目標の検出用）
  const [prevGoalCount, setPrevGoalCount] = useState(0);

  // 選択中の目標（自動選択ロジック）
  useEffect(() => {
    if (goals.length === 0) return;

    // 選択中の目標がこの推しの目標リストに存在するかチェック
    const currentGoalExists = selectedGoalId && goals.find((g) => g.id === selectedGoalId);

    // 既に有効な目標が選択されている場合は何もしない
    if (currentGoalExists) {
      setPrevGoalCount(goals.length);
      return;
    }

    // 新しい目標が追加された場合はそれを選択
    if (goals.length > prevGoalCount && prevGoalCount > 0) {
      const newestGoal = goals.reduce((newest, goal) => {
        return new Date(goal.created_at) > new Date(newest.created_at)
          ? goal
          : newest;
      }, goals[0]);
      setSelectedGoalId(newestGoal.id);
    } else {
      // それ以外の場合は最新の目標を選択
      const newestGoal = goals.reduce((newest, goal) => {
        return new Date(goal.created_at) > new Date(newest.created_at)
          ? goal
          : newest;
      }, goals[0]);
      setSelectedGoalId(newestGoal.id);
    }

    setPrevGoalCount(goals.length);
  }, [goals, selectedGoalId, prevGoalCount, setSelectedGoalId]);

  // メインの目標
  const mainGoal =
    goals.find((g) => g.id === selectedGoalId) ||
    (goals.length > 0 ? goals[0] : null);
  const goalProgress = mainGoal
    ? Math.round((mainGoal.current_amount / mainGoal.target_amount) * 100)
    : 0;

  // プログレスバーのアニメーション更新
  const [prevProgress, setPrevProgress] = useState(0);

  useEffect(() => {
    const isIncreasing = goalProgress > prevProgress;

    progressAnimation.value = withTiming(Math.min(goalProgress, 100), {
      duration: 600,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
    });

    if (isIncreasing) {
      shineAnimation.value = 0;
      shineAnimation.value = withTiming(1, {
        duration: 800,
        easing: Easing.bezier(0.25, 0.1, 0.25, 1),
      });

      glowAnimation.value = 1;
      glowAnimation.value = withTiming(0, {
        duration: 1200,
        easing: Easing.out(Easing.cubic),
      });

      sparkleOpacity.value = 1;
      sparkleOpacity.value = withTiming(0, {
        duration: 1500,
        easing: Easing.out(Easing.cubic),
      });

      // 推しアイコンのアニメーション
      cancelAnimation(oshiScale);
      cancelAnimation(oshiGlowPulse);
      cancelAnimation(oshiRotation);

      oshiScale.value = withSequence(
        withTiming(1, { duration: 0 }),
        withSpring(1.12, { damping: 8, stiffness: 200 }),
        withSpring(1, { damping: 12, stiffness: 150 })
      );

      oshiGlowPulse.value = withSequence(
        withTiming(0, { duration: 0 }),
        withTiming(1, { duration: 300, easing: Easing.out(Easing.cubic) }),
        withTiming(0, { duration: 800, easing: Easing.out(Easing.cubic) })
      );

      oshiRotation.value = withSequence(
        withTiming(0, { duration: 0 }),
        withSpring(-2, { damping: 10, stiffness: 300 }),
        withSpring(2, { damping: 10, stiffness: 300 }),
        withSpring(0, { damping: 12, stiffness: 200 })
      );
    }

    setPrevProgress(goalProgress);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goalProgress]);

  // 推しアイコンタップ時のアニメーション
  const handleOshiIconPress = useCallback(() => {
    // 前のアニメーションをキャンセルして値をリセット
    cancelAnimation(oshiScale);
    cancelAnimation(oshiGlowPulse);
    cancelAnimation(oshiRotation);

    // 即座にリセット
    oshiScale.value = 1;
    oshiGlowPulse.value = 0;
    oshiRotation.value = 0;

    // 少し遅延してからアニメーション開始
    oshiScale.value = withSequence(
      withSpring(1.15, { damping: 8, stiffness: 200 }),
      withSpring(1, { damping: 12, stiffness: 150 })
    );

    oshiGlowPulse.value = withSequence(
      withTiming(1, { duration: 300, easing: Easing.out(Easing.cubic) }),
      withTiming(0, { duration: 800, easing: Easing.out(Easing.cubic) })
    );

    oshiRotation.value = withSequence(
      withSpring(-3, { damping: 10, stiffness: 300 }),
      withSpring(3, { damping: 10, stiffness: 300 }),
      withSpring(0, { damping: 12, stiffness: 200 })
    );
  }, [oshiScale, oshiGlowPulse, oshiRotation]);

  // カテゴリ貯金の処理
  // 目標にカテゴリが設定されていればそれを使い、なければ全カテゴリを使用（金額が0より大きいもののみ）
  const savingCategories = (
    mainGoal?.saving_categories && mainGoal.saving_categories.length > 0
      ? mainGoal.saving_categories
      : allCategories
  ).filter((cat) => cat.amount > 0);

  const handleQuickSave = async (category: SavingCategory) => {
    if (!mainGoal || savingCategoryId) return;

    const willAchieve =
      mainGoal.current_amount < mainGoal.target_amount &&
      mainGoal.current_amount + category.amount >= mainGoal.target_amount;
    const isFirstAchieve = willAchieve && celebratedGoalId !== mainGoal.id;

    setSavingCategoryId(category.id);
    try {
      const success = await addSavings(
        mainGoal.id,
        category.amount,
        category.label,
        category.id
      );
      if (success) {
        await Promise.all([refetchGoals(), refetchStats(), refetchRecords()]);

        if (isFirstAchieve) {
          setTimeout(() => {
            setCelebratedGoalId(mainGoal.id);
            setShowCelebration(true);
            triggerConfettiAnimation(confettiAnimations);
          }, 800);
        }
      }
    } finally {
      setSavingCategoryId(null);
    }
  };

  // カテゴリ金額設定の保存
  const handleSaveCategories = async (categories: SavingCategory[]): Promise<boolean> => {
    if (!mainGoal) return false;

    const updated = await updateGoal(mainGoal.id, {
      saving_categories: categories,
    } as any);

    if (updated) {
      await refetchGoals();
      return true;
    }
    return false;
  };

  // カテゴリ編集用の全カテゴリ（金額0のものも含む）
  const allCategoriesForEdit = mainGoal?.saving_categories && mainGoal.saving_categories.length > 0
    ? mainGoal.saving_categories
    : allCategories;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        <HomeHeader
          paddingTop={insets.top + Spacing.md}
          formattedStartDate={formattedStartDate}
          daysSinceStart={daysSinceStart}
          mainOshi={mainOshi}
          oshiColor={oshiColor}
          oshiImageExists={oshiImageExists}
          colors={colors}
        />

        <GoalSelector
          goals={goals}
          selectedGoalId={selectedGoalId}
          showGoalSelector={showGoalSelector}
          mainGoal={mainGoal}
          onToggle={() => setShowGoalSelector(!showGoalSelector)}
          onSelectGoal={(goalId) => {
            setSelectedGoalId(goalId);
            setShowGoalSelector(false);
          }}
          colors={colors}
        />

        <MainSavingsCard
          mainGoal={mainGoal}
          goalProgress={goalProgress}
          mainOshi={mainOshi}
          oshiColor={oshiColor}
          oshiImageExists={oshiImageExists}
          records={records}
          colors={colors}
          progressAnimation={progressAnimation}
          shineAnimation={shineAnimation}
          glowAnimation={glowAnimation}
          sparkleOpacity={sparkleOpacity}
          oshiScale={oshiScale}
          oshiGlowPulse={oshiGlowPulse}
          oshiRotation={oshiRotation}
          onOshiIconPress={handleOshiIconPress}
          onCardPress={() => setShowWalletModal(true)}
        />

        <QuickSaveSection
          mainGoal={mainGoal}
          savingCategories={savingCategories}
          savingCategoryId={savingCategoryId}
          onQuickSave={handleQuickSave}
          onAddCategory={() => setShowCategoryAmountModal(true)}
          colors={colors}
        />

        <StatsGrid
          thisMonthTotal={thisMonthTotal}
          recordsCount={records.length}
          colors={colors}
        />
      </ScrollView>

      <CelebrationModal
        visible={showCelebration}
        onClose={() => setShowCelebration(false)}
        mainGoal={mainGoal}
        confettiAnimations={confettiAnimations}
        colors={colors}
      />

      <WalletModal
        visible={showWalletModal}
        onClose={() => setShowWalletModal(false)}
        mainGoal={mainGoal}
        mainOshi={mainOshi}
        oshiColor={oshiColor}
        records={records}
        totalSavings={mainGoal?.current_amount || 0}
      />

      <CategoryAmountModal
        visible={showCategoryAmountModal}
        onClose={() => setShowCategoryAmountModal(false)}
        onSave={handleSaveCategories}
        categories={allCategoriesForEdit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
});
