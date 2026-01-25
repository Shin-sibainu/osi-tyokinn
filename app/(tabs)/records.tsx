import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  Dimensions,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { BarChart, LineChart } from "react-native-gifted-charts";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChartColors, Fonts, Spacing } from "@/constants/theme";
import { useSelectedOshiContext } from "@/contexts/selected-oshi-context";
import { SavingsRecord, useSavingsRecords } from "@/hooks/use-savings";
import { useThemeColors } from "@/hooks/use-theme-colors";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const DAYS = ["日", "月", "火", "水", "木", "金", "土"];
const CALENDAR_GAP = 4;
// カードのmarginHorizontal: 16, padding: 16, gap: 4 * 6 = 24
const CELL_WIDTH = (SCREEN_WIDTH - 16 * 2 - 16 * 2 - CALENDAR_GAP * 6) / 7;

type ViewMode = "list" | "calendar";

type FilterMode = "all" | "oshi";

export default function RecordsScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("calendar");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [chartType, setChartType] = useState<"bar" | "line">("line");
  const [filterMode, setFilterMode] = useState<FilterMode>("oshi");

  const { selectedOshi, oshis } = useSelectedOshiContext();
  const { records, refetch } = useSavingsRecords(
    undefined,
    filterMode === "oshi" ? selectedOshi?.id : null
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  // 現在の月の情報
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();

  // 月の最初と最後の日
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
  const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);
  const daysInMonth = lastDayOfMonth.getDate();
  const startingDayOfWeek = firstDayOfMonth.getDay();

  // 今月の記録をフィルタ
  const monthRecords = useMemo(() => {
    return records.filter((r) => {
      const recordDate = new Date(r.created_at);
      return (
        recordDate.getMonth() === currentMonth &&
        recordDate.getFullYear() === currentYear
      );
    });
  }, [records, currentMonth, currentYear]);

  // 月間合計
  const monthTotal = useMemo(() => {
    return monthRecords.reduce((sum, r) => sum + r.amount, 0);
  }, [monthRecords]);

  // 日別にグループ化
  const recordsByDay = useMemo(() => {
    const grouped: Record<number, SavingsRecord[]> = {};
    monthRecords.forEach((r) => {
      const day = new Date(r.created_at).getDate();
      if (!grouped[day]) grouped[day] = [];
      grouped[day].push(r);
    });
    return grouped;
  }, [monthRecords]);

  // 日別集計（降順）
  const dailySummary = useMemo(() => {
    return Object.entries(recordsByDay)
      .map(([day, recs]) => ({
        day: Number(day),
        records: recs,
        total: recs.reduce((sum, r) => sum + r.amount, 0),
      }))
      .sort((a, b) => b.day - a.day);
  }, [recordsByDay]);

  // 選択された日の記録
  const selectedDayRecords = useMemo(() => {
    if (selectedDay === null) return [];
    return recordsByDay[selectedDay] || [];
  }, [selectedDay, recordsByDay]);

  const selectedDayTotal = useMemo(() => {
    return selectedDayRecords.reduce((sum, r) => sum + r.amount, 0);
  }, [selectedDayRecords]);

  // グラフ用データ（直近7日間の貯金額）
  const chartData = useMemo(() => {
    const today = new Date();
    const data: { day: number; weekday: string; amount: number; date: Date }[] = [];
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const day = date.getDate();
      const month = date.getMonth();
      const year = date.getFullYear();
      
      // その日の記録を取得
      const dayRecords = records.filter((r) => {
        const recordDate = new Date(r.created_at);
        return (
          recordDate.getDate() === day &&
          recordDate.getMonth() === month &&
          recordDate.getFullYear() === year
        );
      });
      
      const amount = dayRecords.reduce((sum, r) => sum + r.amount, 0);
      
      data.push({
        day,
        weekday: DAYS[date.getDay()],
        amount,
        date,
      });
    }
    
    return data;
  }, [records]);

  // グラフの最大値
  const chartMaxAmount = useMemo(() => {
    const max = Math.max(...chartData.map((d) => d.amount), 1);
    return max;
  }, [chartData]);

  // 直近7日間の合計
  const weekTotal = useMemo(() => {
    return chartData.reduce((sum, d) => sum + d.amount, 0);
  }, [chartData]);

  // gifted-charts用のデータ形式に変換
  const giftedChartData = useMemo(() => {
    return chartData.map((item, index) => ({
      value: item.amount,
      label: item.weekday,
      frontColor: index === 6 ? colors.primary : colors.primary + "80",
      topLabelComponent: () =>
        item.amount > 0 ? (
          <Text
            style={{
              fontSize: 8,
              color: index === 6 ? colors.primary : colors.textSecondary,
              marginBottom: 4,
              fontFamily: "monospace",
            }}
          >
            {item.amount >= 10000
              ? `${(item.amount / 10000).toFixed(1)}万`
              : item.amount >= 1000
              ? `${(item.amount / 1000).toFixed(0)}k`
              : item.amount.toString()}
          </Text>
        ) : null,
    }));
  }, [chartData, colors]);

  // 折れ線グラフ用データ
  const lineChartData = useMemo(() => {
    return chartData.map((item, index) => ({
      value: item.amount,
      label: item.weekday,
      dataPointColor: index === 6 ? colors.primary : colors.primary + "80",
      dataPointRadius: index === 6 ? 6 : 4,
    }));
  }, [chartData, colors]);

  const formatFullAmount = (amount: number) => {
    return amount.toLocaleString("ja-JP");
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const hours = date.getHours().toString().padStart(2, "0");
    const mins = date.getMinutes().toString().padStart(2, "0");
    return `${date.getMonth() + 1}/${date.getDate()} ${hours}:${mins}`;
  };

  const getDayOfWeek = (day: number) => {
    const date = new Date(currentYear, currentMonth, day);
    return DAYS[date.getDay()];
  };

  // 前月へ
  const goToPrevMonth = () => {
    setSelectedDay(null);
    setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
  };

  // 次月へ
  const goToNextMonth = () => {
    setSelectedDay(null);
    setCurrentDate(new Date(currentYear, currentMonth + 1, 1));
  };

  // 日付をタップ
  const handleDayPress = (day: number) => {
    if (selectedDay === day) {
      setSelectedDay(null); // 同じ日をタップしたら選択解除
    } else {
      setSelectedDay(day);
    }
  };

  // カレンダーのセルを生成
  const calendarCells = useMemo(() => {
    const cells: (number | null)[] = [];
    // 前月の空白
    for (let i = 0; i < startingDayOfWeek; i++) {
      cells.push(null);
    }
    // 今月の日付
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push(day);
    }
    return cells;
  }, [startingDayOfWeek, daysInMonth]);

  // 記録のアイコンとカラー
  const getRecordStyle = (index: number) => {
    const styles = [
      { icon: "tv", color: ChartColors[0], bg: ChartColors[0] + "15" },
      {
        icon: "musical-notes",
        color: ChartColors[1],
        bg: ChartColors[1] + "15",
      },
      { icon: "gift", color: ChartColors[0], bg: ChartColors[0] + "15" },
      { icon: "people", color: ChartColors[3], bg: ChartColors[3] + "15" },
      { icon: "shirt", color: ChartColors[4], bg: ChartColors[4] + "15" },
    ];
    return styles[index % styles.length];
  };

  const today = new Date();
  const isCurrentMonth =
    today.getMonth() === currentMonth && today.getFullYear() === currentYear;
  const todayDate = today.getDate();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{
          paddingBottom: insets.bottom + 100,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* ヘッダー */}
        <View style={[styles.header, { paddingTop: insets.top + Spacing.md }]}>
          <View style={styles.headerLeft}>
            <Text
              style={[
                styles.headerTitle,
                { color: colors.text, fontFamily: Fonts.sans },
              ]}
            >
              貯金記録
            </Text>
            <Text
              style={[
                styles.headerSubtitle,
                { color: colors.textSecondary, fontFamily: Fonts.sans },
              ]}
            >
              SAVING HISTORY
            </Text>
          </View>
        </View>

        {/* 推しフィルター切り替え */}
        <View style={styles.filterContainer}>
          <View
            style={[
              styles.filterWrapper,
              {
                backgroundColor: colors.card + "80",
                borderColor: colors.border + "50",
              },
            ]}
          >
            <Pressable
              onPress={() => setFilterMode("oshi")}
              style={[
                styles.filterButton,
                filterMode === "oshi" && [
                  styles.filterButtonActive,
                  { backgroundColor: selectedOshi?.color || colors.primary },
                ],
              ]}
            >
              <Ionicons
                name="heart"
                size={14}
                color={filterMode === "oshi" ? "#FFFFFF" : colors.textSecondary}
              />
              <Text
                style={[
                  styles.filterButtonText,
                  {
                    color:
                      filterMode === "oshi" ? "#FFFFFF" : colors.textSecondary,
                  },
                ]}
                numberOfLines={1}
              >
                {selectedOshi?.name || "推し"}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setFilterMode("all")}
              style={[
                styles.filterButton,
                filterMode === "all" && [
                  styles.filterButtonActive,
                  { backgroundColor: colors.primary },
                ],
              ]}
            >
              <Ionicons
                name="people"
                size={14}
                color={filterMode === "all" ? "#FFFFFF" : colors.textSecondary}
              />
              <Text
                style={[
                  styles.filterButtonText,
                  {
                    color:
                      filterMode === "all" ? "#FFFFFF" : colors.textSecondary,
                  },
                ]}
              >
                全ての推し
              </Text>
            </Pressable>
          </View>
        </View>

        {/* ビュー切り替えタブ */}
        <View style={styles.tabContainer}>
          <View
            style={[
              styles.tabWrapper,
              {
                backgroundColor: colors.card + "80",
                borderColor: colors.border + "50",
              },
            ]}
          >
            <Pressable
              onPress={() => setViewMode("calendar")}
              style={[
                styles.tabButton,
                viewMode === "calendar" && [
                  styles.tabButtonActive,
                  { backgroundColor: colors.primary },
                ],
              ]}
            >
              <Ionicons
                name="calendar"
                size={16}
                color={
                  viewMode === "calendar" ? "#FFFFFF" : colors.textSecondary
                }
              />
              <Text
                style={[
                  styles.tabButtonText,
                  {
                    color:
                      viewMode === "calendar"
                        ? "#FFFFFF"
                        : colors.textSecondary,
                  },
                ]}
              >
                カレンダー
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setViewMode("list")}
              style={[
                styles.tabButton,
                viewMode === "list" && [
                  styles.tabButtonActive,
                  { backgroundColor: colors.primary },
                ],
              ]}
            >
              <Ionicons
                name="list"
                size={16}
                color={viewMode === "list" ? "#FFFFFF" : colors.textSecondary}
              />
              <Text
                style={[
                  styles.tabButtonText,
                  {
                    color:
                      viewMode === "list" ? "#FFFFFF" : colors.textSecondary,
                  },
                ]}
              >
                リスト
              </Text>
            </Pressable>
          </View>
        </View>

        {viewMode === "calendar" && (
          <>
            {/* カレンダー */}
            <Animated.View
              entering={FadeInDown.delay(0).duration(400)}
              style={[styles.calendarCard, { backgroundColor: colors.card }]}
            >
              <View style={styles.calendarHeader}>
                <Text style={[styles.calendarTitle, { color: colors.text }]}>
                  {currentMonth + 1}月カレンダー
                </Text>
                <View style={styles.calendarNav}>
                  <Pressable
                    onPress={goToPrevMonth}
                    style={[
                      styles.navButton,
                      { backgroundColor: colors.backgroundSecondary },
                    ]}
                  >
                    <Ionicons
                      name="chevron-back"
                      size={16}
                      color={colors.textSecondary}
                    />
                  </Pressable>
                  <Pressable
                    onPress={goToNextMonth}
                    style={[
                      styles.navButton,
                      { backgroundColor: colors.backgroundSecondary },
                    ]}
                  >
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={colors.textSecondary}
                    />
                  </Pressable>
                </View>
              </View>

              {/* 曜日ヘッダー */}
              <View style={styles.weekHeader}>
                {DAYS.map((day, i) => (
                  <View key={i} style={styles.weekDay}>
                    <Text
                      style={[
                        styles.weekDayText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {day}
                    </Text>
                  </View>
                ))}
              </View>

              {/* カレンダーグリッド */}
              <View style={styles.calendarGrid}>
                {calendarCells.map((day, index) => {
                  const hasRecords = day && recordsByDay[day];
                  const isToday = isCurrentMonth && day === todayDate;
                  const isSelected = day === selectedDay;
                  const recordCount = hasRecords ? recordsByDay[day].length : 0;

                  return (
                    <Pressable
                      key={index}
                      onPress={() => day !== null && handleDayPress(day)}
                      disabled={day === null}
                      style={[
                        styles.calendarCell,
                        {
                          backgroundColor: colors.backgroundSecondary + "50",
                          width: CELL_WIDTH,
                          height: CELL_WIDTH,
                        },
                        hasRecords &&
                          !isToday &&
                          !isSelected && {
                            backgroundColor: colors.primary + "20",
                            borderWidth: 1,
                            borderColor: colors.primary + "50",
                          },
                        isToday &&
                          !isSelected && {
                            backgroundColor: colors.primary + "40",
                            borderWidth: 2,
                            borderColor: colors.primary,
                          },
                        isSelected && {
                          backgroundColor: colors.primary,
                          borderWidth: 2,
                          borderColor: colors.primary,
                        },
                      ]}
                    >
                      {day !== null && (
                        <>
                          <Text
                            style={[
                              styles.calendarCellText,
                              { color: colors.textTertiary + "80" },
                              hasRecords && {
                                color: colors.text,
                                fontWeight: "700",
                              },
                              isToday && {
                                color: colors.primary,
                                fontWeight: "700",
                              },
                              isSelected && {
                                color: "#FFFFFF",
                                fontWeight: "700",
                              },
                            ]}
                          >
                            {day}
                          </Text>
                          {recordCount > 0 && !isSelected && (
                            <View style={styles.recordDots}>
                              {[...Array(Math.min(recordCount, 3))].map(
                                (_, i) => (
                                  <View
                                    key={i}
                                    style={[
                                      styles.recordDot,
                                      {
                                        backgroundColor:
                                          getRecordStyle(i).color,
                                      },
                                    ]}
                                  />
                                )
                              )}
                            </View>
                          )}
                          {isSelected && recordCount > 0 && (
                            <View
                              style={[
                                styles.selectedBadge,
                                { backgroundColor: "#FFFFFF" },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.selectedBadgeText,
                                  { color: colors.primary },
                                ]}
                              >
                                {recordCount}
                              </Text>
                            </View>
                          )}
                        </>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </Animated.View>

            {/* 週間トレンドグラフ */}
            <Animated.View
              entering={FadeInDown.delay(50).duration(400)}
              style={[styles.chartCard, { backgroundColor: colors.card }]}
            >
              <View style={styles.chartHeader}>
                <View>
                  <Text style={[styles.chartTitle, { color: colors.text }]}>
                    直近7日間のトレンド
                  </Text>
                  <Text style={[styles.chartSubtitle, { color: colors.textSecondary }]}>
                    WEEKLY SAVINGS
                  </Text>
                </View>
                <View style={styles.chartHeaderRight}>
                  <View style={[styles.chartTypeToggle, { backgroundColor: colors.backgroundSecondary }]}>
                    <Pressable
                      onPress={() => setChartType("bar")}
                      style={[
                        styles.chartTypeButton,
                        chartType === "bar" && { backgroundColor: colors.primary },
                      ]}
                    >
                      <Ionicons
                        name="bar-chart"
                        size={14}
                        color={chartType === "bar" ? "#FFFFFF" : colors.textSecondary}
                      />
                    </Pressable>
                    <Pressable
                      onPress={() => setChartType("line")}
                      style={[
                        styles.chartTypeButton,
                        chartType === "line" && { backgroundColor: colors.primary },
                      ]}
                    >
                      <Ionicons
                        name="trending-up"
                        size={14}
                        color={chartType === "line" ? "#FFFFFF" : colors.textSecondary}
                      />
                    </Pressable>
                  </View>
                  <View style={[styles.chartTotalBadge, { backgroundColor: colors.primary + "15" }]}>
                    <Text style={[styles.chartTotalLabel, { color: colors.textSecondary }]}>
                      合計
                    </Text>
                    <Text style={[styles.chartTotalAmount, { color: colors.primary }]}>
                      ¥{formatFullAmount(weekTotal)}
                    </Text>
                  </View>
                </View>
              </View>

              {/* 棒グラフ */}
              {chartType === "bar" && (
                <View style={styles.giftedChartWrapper}>
                  <BarChart
                    data={giftedChartData}
                    width={SCREEN_WIDTH - 32 - 32 - 40}
                    height={120}
                    barWidth={24}
                    spacing={16}
                    roundedTop
                    roundedBottom
                    noOfSections={4}
                    yAxisThickness={0}
                    xAxisThickness={0}
                    hideRules
                    hideYAxisText
                    xAxisLabelTextStyle={{
                      color: colors.textSecondary,
                      fontSize: 11,
                      fontWeight: "500",
                    }}
                    isAnimated
                    animationDuration={500}
                  />
                </View>
              )}

              {/* 折れ線グラフ */}
              {chartType === "line" && (
                <View style={styles.giftedChartWrapper}>
                  <LineChart
                    data={lineChartData}
                    width={SCREEN_WIDTH - 32 - 32 - 40}
                    height={120}
                    spacing={(SCREEN_WIDTH - 32 - 32 - 40) / 7}
                    color={colors.primary}
                    thickness={2}
                    startFillColor={colors.primary + "40"}
                    endFillColor={colors.primary + "05"}
                    startOpacity={0.4}
                    endOpacity={0.05}
                    noOfSections={4}
                    yAxisThickness={0}
                    xAxisThickness={0}
                    hideRules
                    hideYAxisText
                    areaChart
                    curved
                    xAxisLabelTextStyle={{
                      color: colors.textSecondary,
                      fontSize: 11,
                      fontWeight: "500",
                    }}
                    isAnimated
                    animationDuration={500}
                    pointerConfig={{
                      pointerStripHeight: 100,
                      pointerStripColor: colors.primary + "30",
                      pointerStripWidth: 2,
                      pointerColor: colors.primary,
                      radius: 6,
                      pointerLabelWidth: 80,
                      pointerLabelHeight: 40,
                      activatePointersOnLongPress: false,
                      autoAdjustPointerLabelPosition: true,
                      pointerLabelComponent: (items: { value: number }[]) => (
                        <View
                          style={{
                            backgroundColor: colors.card,
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            borderRadius: 8,
                            borderWidth: 1,
                            borderColor: colors.primary + "30",
                          }}
                        >
                          <Text
                            style={{
                              color: colors.primary,
                              fontSize: 12,
                              fontWeight: "700",
                              fontFamily: "monospace",
                            }}
                          >
                            ¥{items[0].value.toLocaleString()}
                          </Text>
                        </View>
                      ),
                    }}
                  />
                </View>
              )}
            </Animated.View>

            {/* 選択した日の記録 */}
            {selectedDay !== null && (
              <Animated.View
                entering={FadeInDown.delay(50).duration(300)}
                style={[styles.sectionCard, { backgroundColor: colors.card }]}
              >
                <View style={styles.selectedDayHeader}>
                  <View style={styles.selectedDayTitleRow}>
                    <View
                      style={[
                        styles.selectedDayBadge,
                        { backgroundColor: colors.primary },
                      ]}
                    >
                      <Text style={styles.selectedDayBadgeText}>
                        {selectedDay}
                      </Text>
                    </View>
                    <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0 }]}>
                      {currentMonth + 1}月{selectedDay}日（{getDayOfWeek(selectedDay)}）
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => setSelectedDay(null)}
                    style={[
                      styles.closeButton,
                      { backgroundColor: colors.backgroundSecondary },
                    ]}
                  >
                    <Ionicons name="close" size={16} color={colors.textSecondary} />
                  </Pressable>
                </View>

                {selectedDayRecords.length === 0 ? (
                  <View
                    style={[
                      styles.emptyState,
                      { backgroundColor: colors.backgroundSecondary + "50" },
                    ]}
                  >
                    <Ionicons
                      name="calendar-outline"
                      size={32}
                      color={colors.textTertiary}
                    />
                    <Text
                      style={[styles.emptyText, { color: colors.textSecondary }]}
                    >
                      この日の記録はありません
                    </Text>
                  </View>
                ) : (
                  <>
                    <View
                      style={[
                        styles.selectedDaySummary,
                        { backgroundColor: colors.primary + "10" },
                      ]}
                    >
                      <Text
                        style={[
                          styles.selectedDaySummaryLabel,
                          { color: colors.textSecondary },
                        ]}
                      >
                        この日の合計
                      </Text>
                      <Text
                        style={[
                          styles.selectedDaySummaryAmount,
                          { color: colors.primary },
                        ]}
                      >
                        ¥{formatFullAmount(selectedDayTotal)}
                      </Text>
                    </View>

                    <View style={styles.recordsList}>
                      {selectedDayRecords.map((record, index) => {
                        const style = getRecordStyle(index);
                        return (
                          <View
                            key={record.id}
                            style={[
                              styles.recordItem,
                              { backgroundColor: colors.backgroundSecondary + "50" },
                            ]}
                          >
                            <View style={styles.recordItemLeft}>
                              <View
                                style={[
                                  styles.recordIcon,
                                  { backgroundColor: style.bg },
                                ]}
                              >
                                <Ionicons
                                  name={style.icon as any}
                                  size={16}
                                  color={style.color}
                                />
                              </View>
                              <View style={styles.recordItemInfo}>
                                <Text
                                  style={[
                                    styles.recordItemTitle,
                                    { color: colors.text },
                                  ]}
                                  numberOfLines={1}
                                >
                                  {record.memo || "貯金"}
                                </Text>
                                <Text
                                  style={[
                                    styles.recordItemDate,
                                    { color: colors.textSecondary },
                                  ]}
                                >
                                  {formatDate(record.created_at)}
                                </Text>
                              </View>
                            </View>
                            <Text
                              style={[styles.recordItemAmount, { color: colors.text }]}
                            >
                              +¥{formatFullAmount(record.amount)}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  </>
                )}
              </Animated.View>
            )}
          </>
        )}

        {/* 月間サマリー */}
        <Animated.View
          entering={FadeInDown.delay(viewMode === "calendar" ? 100 : 0).duration(400)}
          style={styles.summaryContainer}
        >
          <LinearGradient
            colors={[colors.primary + "30", colors.card]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.summaryCard, { borderColor: colors.primary + "30" }]}
          >
            <View style={styles.summaryBgIcon}>
              <Ionicons name="calendar" size={96} color={colors.primary} />
            </View>
            <View style={styles.summaryContent}>
              <View style={styles.summaryHeader}>
                <View
                  style={[
                    styles.monthBadge,
                    { backgroundColor: colors.primary + "20" },
                  ]}
                >
                  <Text
                    style={[styles.monthBadgeText, { color: colors.primary }]}
                  >
                    {currentYear}年{currentMonth + 1}月
                  </Text>
                </View>
                <Text
                  style={[styles.recordCount, { color: colors.textSecondary }]}
                >
                  {monthRecords.length}件の記録
                </Text>
              </View>
              <View style={styles.summaryAmount}>
                <Text
                  style={[styles.summaryAmountValue, { color: colors.text }]}
                >
                  ¥{formatFullAmount(monthTotal)}
                </Text>
                <Text
                  style={[
                    styles.summaryAmountLabel,
                    { color: colors.textSecondary },
                  ]}
                >
                  月間合計
                </Text>
              </View>
              <View
                style={[
                  styles.progressTrack,
                  { backgroundColor: colors.background + "80" },
                ]}
              >
                <View
                  style={[
                    styles.progressFill,
                    { backgroundColor: colors.primary, width: "75%" },
                  ]}
                />
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* リストモード: 日別集計と全記録一覧 */}
        {viewMode === "list" && (
          <>
            {/* 日別集計 */}
            <Animated.View
              entering={FadeInDown.delay(100).duration(400)}
              style={[styles.sectionCard, { backgroundColor: colors.card }]}
            >
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                日別集計
              </Text>
              <View style={styles.dailyList}>
                {dailySummary.length === 0 ? (
                  <View
                    style={[
                      styles.emptyState,
                      { backgroundColor: colors.backgroundSecondary + "50" },
                    ]}
                  >
                    <Text
                      style={[
                        styles.emptyText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      今月の記録はまだありません
                    </Text>
                  </View>
                ) : (
                  dailySummary.slice(0, 5).map((item, index) => (
                    <View
                      key={item.day}
                      style={[
                        styles.dailyItem,
                        {
                          backgroundColor: colors.backgroundSecondary + "50",
                          borderColor: colors.border + "30",
                        },
                      ]}
                    >
                      <View style={styles.dailyItemLeft}>
                        <View
                          style={[
                            styles.dayCircle,
                            index === 0
                              ? { backgroundColor: colors.primary + "20" }
                              : { backgroundColor: colors.backgroundSecondary },
                          ]}
                        >
                          <Text
                            style={[
                              styles.dayCircleText,
                              {
                                color:
                                  index === 0
                                    ? colors.primary
                                    : colors.textSecondary,
                              },
                            ]}
                          >
                            {item.day}
                          </Text>
                        </View>
                        <View style={styles.dailyItemInfo}>
                          <Text
                            style={[
                              styles.dailyItemDate,
                              { color: colors.text },
                            ]}
                          >
                            {currentMonth + 1}月{item.day}日（
                            {getDayOfWeek(item.day)}）
                          </Text>
                          <Text
                            style={[
                              styles.dailyItemCount,
                              { color: colors.textSecondary },
                            ]}
                          >
                            {item.records.length}件の記録
                          </Text>
                        </View>
                      </View>
                      <Text
                        style={[styles.dailyItemAmount, { color: colors.text }]}
                      >
                        ¥{formatFullAmount(item.total)}
                      </Text>
                    </View>
                  ))
                )}
              </View>
            </Animated.View>

            {/* 全記録一覧 */}
            <Animated.View
              entering={FadeInDown.delay(200).duration(400)}
              style={[styles.sectionCard, { backgroundColor: colors.card }]}
            >
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                全記録一覧
              </Text>
              <View style={styles.recordsList}>
                {monthRecords.length === 0 ? (
                  <View
                    style={[
                      styles.emptyState,
                      { backgroundColor: colors.backgroundSecondary + "50" },
                    ]}
                  >
                    <Ionicons
                      name="document-text-outline"
                      size={40}
                      color={colors.textTertiary}
                    />
                    <Text
                      style={[styles.emptyText, { color: colors.textSecondary }]}
                    >
                      今月の記録はまだありません
                    </Text>
                  </View>
                ) : (
                  monthRecords.slice(0, 10).map((record, index) => {
                    const style = getRecordStyle(index);
                    return (
                      <Pressable
                        key={record.id}
                        style={[
                          styles.recordItem,
                          { backgroundColor: colors.backgroundSecondary + "50" },
                        ]}
                      >
                        <View style={styles.recordItemLeft}>
                          <View
                            style={[
                              styles.recordIcon,
                              { backgroundColor: style.bg },
                            ]}
                          >
                            <Ionicons
                              name={style.icon as any}
                              size={16}
                              color={style.color}
                            />
                          </View>
                          <View style={styles.recordItemInfo}>
                            <Text
                              style={[
                                styles.recordItemTitle,
                                { color: colors.text },
                              ]}
                              numberOfLines={1}
                            >
                              {record.memo || "貯金"}
                            </Text>
                            <Text
                              style={[
                                styles.recordItemDate,
                                { color: colors.textSecondary },
                              ]}
                            >
                              {formatDate(record.created_at)}
                            </Text>
                          </View>
                        </View>
                        <Text
                          style={[styles.recordItemAmount, { color: colors.text }]}
                        >
                          +¥{formatFullAmount(record.amount)}
                        </Text>
                      </Pressable>
                    );
                  })
                )}
              </View>
            </Animated.View>
          </>
        )}
      </ScrollView>

      {/* FAB - 貯金記録追加ボタン */}
      <Pressable
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: colors.primary,
            borderColor: colors.background,
            right: Math.max(Spacing.md, insets.right + Spacing.md),
            bottom: Math.max(10, insets.bottom - 20),
          },
          pressed && { transform: [{ scale: 0.9 }] },
        ]}
        onPress={() => {
          router.push("/goal/record");
        }}
      >
        <Ionicons name="add-circle" size={32} color="#FFFFFF" />
      </Pressable>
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
  // Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  headerLeft: {},
  headerTitle: {
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 2,
  },
  headerRight: {
    flexDirection: "row",
    gap: 8,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  // Filter
  filterContainer: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  filterWrapper: {
    flexDirection: "row",
    padding: 4,
    borderRadius: 16,
    borderWidth: 1,
  },
  filterButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  filterButtonActive: {
    shadowColor: "#FF6B9D",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  filterButtonText: {
    fontSize: 13,
    fontWeight: "700",
    maxWidth: 100,
  },
  // Tab
  tabContainer: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  tabWrapper: {
    flexDirection: "row",
    padding: 4,
    borderRadius: 16,
    borderWidth: 1,
  },
  tabButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 10,
    borderRadius: 12,
  },
  tabButtonActive: {
    shadowColor: "#FF6B9D",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  tabButtonText: {
    fontSize: 14,
    fontWeight: "700",
  },
  // Summary
  summaryContainer: {
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.md,
  },
  summaryCard: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    overflow: "hidden",
  },
  summaryBgIcon: {
    position: "absolute",
    top: 0,
    right: 0,
    padding: 16,
    opacity: 0.05,
  },
  summaryContent: {},
  summaryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  monthBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  monthBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  recordCount: {
    fontSize: 10,
    fontFamily: "monospace",
  },
  summaryAmount: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
  },
  summaryAmountValue: {
    fontSize: 32,
    fontWeight: "700",
    fontFamily: "monospace",
  },
  summaryAmountLabel: {
    fontSize: 12,
    marginBottom: 2,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    marginTop: 16,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
    shadowColor: "#FF6B9D",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
  },
  // Calendar
  calendarCard: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    borderRadius: 16,
    padding: 16,
  },
  calendarHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  calendarTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  calendarNav: {
    flexDirection: "row",
    gap: 4,
  },
  navButton: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  weekHeader: {
    flexDirection: "row",
    marginBottom: 8,
  },
  weekDay: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 4,
  },
  weekDayText: {
    fontSize: 10,
    fontWeight: "700",
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: CALENDAR_GAP,
  },
  calendarCell: {
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  calendarCellText: {
    fontSize: 10,
    fontWeight: "500",
  },
  recordDots: {
    flexDirection: "row",
    gap: 2,
    position: "absolute",
    bottom: 2,
  },
  recordDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  // Chart
  chartCard: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    borderRadius: 16,
    padding: 16,
  },
  chartHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  chartHeaderRight: {
    alignItems: "flex-end",
    gap: 8,
  },
  chartTypeToggle: {
    flexDirection: "row",
    padding: 3,
    borderRadius: 10,
    gap: 2,
  },
  chartTypeButton: {
    width: 28,
    height: 24,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  chartTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  chartSubtitle: {
    fontSize: 9,
    fontWeight: "600",
    letterSpacing: 1,
    marginTop: 2,
  },
  chartTotalBadge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: "flex-end",
  },
  chartTotalLabel: {
    fontSize: 9,
    fontWeight: "600",
  },
  chartTotalAmount: {
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "monospace",
  },
  giftedChartWrapper: {
    alignItems: "center",
    marginLeft: -10,
  },
  selectedBadge: {
    position: "absolute",
    bottom: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  selectedBadgeText: {
    fontSize: 8,
    fontWeight: "700",
  },
  selectedDayHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  selectedDayTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  selectedDayBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  selectedDayBadgeText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  closeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  selectedDaySummary: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  selectedDaySummaryLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  selectedDaySummaryAmount: {
    fontSize: 18,
    fontWeight: "700",
    fontFamily: "monospace",
  },
  // Section Card
  sectionCard: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    borderRadius: 16,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 12,
  },
  // Daily List
  dailyList: {
    gap: 12,
  },
  dailyItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  dailyItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  dayCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  dayCircleText: {
    fontSize: 14,
    fontWeight: "700",
  },
  dailyItemInfo: {},
  dailyItemDate: {
    fontSize: 12,
    fontWeight: "700",
  },
  dailyItemCount: {
    fontSize: 10,
  },
  dailyItemAmount: {
    fontSize: 14,
    fontWeight: "700",
    fontFamily: "monospace",
  },
  // Records List
  recordsList: {
    gap: 8,
  },
  recordItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderRadius: 12,
  },
  recordItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  recordIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  recordItemInfo: {
    flex: 1,
  },
  recordItemTitle: {
    fontSize: 12,
    fontWeight: "700",
  },
  recordItemDate: {
    fontSize: 10,
  },
  recordItemAmount: {
    fontSize: 14,
    fontWeight: "700",
    fontFamily: "monospace",
  },
  // Empty
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    borderRadius: 12,
    gap: 8,
  },
  emptyText: {
    fontSize: 12,
  },
  // FAB
  fab: {
    position: "absolute",
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#FF6B9D",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 4,
  },
});
