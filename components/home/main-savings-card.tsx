import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  FadeInDown,
  SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";

import { Fonts, Spacing } from "@/constants/theme";
import { LocalGoal, LocalOshi, LocalSavingsRecord } from "@/types/local-database";

interface MainSavingsCardProps {
  mainGoal: LocalGoal | null;
  goalProgress: number;
  mainOshi: LocalOshi | null;
  oshiColor: string;
  oshiImageExists: boolean;
  records: LocalSavingsRecord[];
  colors: {
    primary: string;
  };
  progressAnimation: SharedValue<number>;
  shineAnimation: SharedValue<number>;
  glowAnimation: SharedValue<number>;
  sparkleOpacity: SharedValue<number>;
  oshiScale: SharedValue<number>;
  oshiGlowPulse: SharedValue<number>;
  oshiRotation: SharedValue<number>;
  onOshiIconPress?: () => void;
  onCardPress?: () => void;
}

const formatFullAmount = (amount: number) => amount.toLocaleString("ja-JP");

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "たった今";
  if (diffMins < 60) return `${diffMins}分前`;
  if (diffHours < 24) return "今日";
  if (diffDays === 1) return "昨日";
  return (
    date.toLocaleDateString("ja-JP", { month: "numeric", day: "numeric" }) +
    "日"
  );
};

export function MainSavingsCard({
  mainGoal,
  goalProgress,
  mainOshi,
  oshiColor,
  oshiImageExists,
  records,
  colors,
  progressAnimation,
  shineAnimation,
  glowAnimation,
  sparkleOpacity,
  oshiScale,
  oshiGlowPulse,
  oshiRotation,
  onOshiIconPress,
  onCardPress,
}: MainSavingsCardProps) {
  const progressBarStyle = useAnimatedStyle(() => ({
    width: `${progressAnimation.value}%`,
  }));

  const shineStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shineAnimation.value * 200 - 50 }],
    opacity: shineAnimation.value < 0.9 ? 0.8 : 0,
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowAnimation.value * 0.8,
    transform: [{ scale: 1 + glowAnimation.value * 0.5 }],
  }));

  const sparkleStyle1 = useAnimatedStyle(() => ({
    opacity: sparkleOpacity.value,
    transform: [
      { translateY: -sparkleOpacity.value * 20 },
      { translateX: sparkleOpacity.value * 10 },
      { scale: sparkleOpacity.value },
    ],
  }));

  const sparkleStyle2 = useAnimatedStyle(() => ({
    opacity: sparkleOpacity.value * 0.8,
    transform: [
      { translateY: -sparkleOpacity.value * 25 },
      { translateX: -sparkleOpacity.value * 8 },
      { scale: sparkleOpacity.value * 0.8 },
    ],
  }));

  const sparkleStyle3 = useAnimatedStyle(() => ({
    opacity: sparkleOpacity.value * 0.6,
    transform: [
      { translateY: -sparkleOpacity.value * 15 },
      { translateX: sparkleOpacity.value * 15 },
      { scale: sparkleOpacity.value * 0.6 },
    ],
  }));

  const oshiIconStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: oshiScale.value },
      { rotate: `${oshiRotation.value}deg` },
    ],
  }));

  const oshiGlowStyle = useAnimatedStyle(() => ({
    opacity: 0.8 + oshiGlowPulse.value * 0.5,
    transform: [{ scale: 1 + oshiGlowPulse.value * 0.2 }],
  }));

  const isCompleted = goalProgress >= 100;

  // カード内部のコンテンツ
  const cardInner = (
    <>
      {/* 推しの画像または財布アイコン */}
      <Pressable
        style={styles.mainCardBgIcon}
        onPress={oshiImageExists && mainOshi?.image_url ? onOshiIconPress : undefined}
        disabled={!oshiImageExists || !mainOshi?.image_url}
      >
        {oshiImageExists && mainOshi?.image_url ? (
          <Animated.View style={[styles.mainCardOshiContainer, oshiIconStyle]}>
            <Animated.View
              style={[
                styles.mainCardOshiGlowOuter,
                { backgroundColor: oshiColor + "30" },
                oshiGlowStyle,
              ]}
            />
            <Image
              source={{ uri: mainOshi.image_url }}
              style={styles.mainCardOshiImage}
              contentFit="cover"
            />
            <View
              style={[
                styles.mainCardOshiBorder,
                { borderColor: oshiColor + "50" },
              ]}
            />
          </Animated.View>
        ) : (
          <Ionicons name="wallet" size={128} color={colors.primary} />
        )}
      </Pressable>

      <View style={styles.mainCardContent}>
        <View style={styles.mainCardLabel}>
          <View style={[styles.labelDot, { backgroundColor: colors.primary }]} />
          <Text style={[styles.labelText, { fontFamily: Fonts.sans }]}>
            貯金額
          </Text>
        </View>

        <Text style={styles.mainCardAmount}>
          ¥
          <Text style={styles.mainCardAmountValue}>
            {formatFullAmount(mainGoal?.current_amount || 0)}
          </Text>
        </Text>

        {/* 目標プログレス */}
        {mainGoal && (
          <View style={styles.goalProgressSection}>
            <View style={styles.goalProgressHeader}>
              <View style={styles.goalProgressInfo}>
                <Ionicons name="flag" size={14} color="#f59e0b" />
                <Text
                  style={[styles.goalProgressLabel, { fontFamily: Fonts.sans }]}
                >
                  目標: ¥{formatFullAmount(mainGoal.target_amount)}
                </Text>
              </View>
              <Text
                style={[styles.goalProgressPercent, { fontFamily: Fonts.mono }]}
              >
                {goalProgress}%
              </Text>
            </View>

            <View style={styles.goalProgressBarContainer}>
              <View style={styles.goalProgressBarBg}>
                <Animated.View
                  style={[styles.goalProgressBarFill, progressBarStyle]}
                >
                  <LinearGradient
                    colors={[colors.primary, "#FF7BA8"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.goalProgressGradient}
                  />
                  <Animated.View style={[styles.shineEffect, shineStyle]} />
                  <Animated.View style={[styles.glowEffect, glowStyle]} />
                </Animated.View>
              </View>
              <Animated.View
                style={[styles.sparkle, styles.sparkle1, sparkleStyle1]}
              >
                <Ionicons name="sparkles" size={12} color="#FFD700" />
              </Animated.View>
              <Animated.View
                style={[styles.sparkle, styles.sparkle2, sparkleStyle2]}
              >
                <Ionicons name="star" size={10} color="#FF7BA8" />
              </Animated.View>
              <Animated.View
                style={[styles.sparkle, styles.sparkle3, sparkleStyle3]}
              >
                <Ionicons name="sparkles" size={8} color="#FFFFFF" />
              </Animated.View>
              <View style={styles.goalProgressMarkers}>
                <View style={styles.goalProgressMarker} />
                <View style={styles.goalProgressMarker} />
                <View style={styles.goalProgressMarker} />
                <View style={styles.goalProgressMarker} />
              </View>
            </View>

            <View style={styles.goalProgressFooter}>
              <Text
                style={[styles.goalProgressCurrent, { fontFamily: Fonts.mono }]}
              >
                ¥{formatFullAmount(mainGoal.current_amount)}
              </Text>
              <Text
                style={[styles.goalProgressTarget, { fontFamily: Fonts.mono }]}
              >
                / ¥{formatFullAmount(mainGoal.target_amount)}
              </Text>
            </View>

            {isCompleted && (
              <View
                style={[styles.goalRemainingBadge, styles.goalCompletedBadge]}
              >
                <Ionicons name="checkmark-circle" size={14} color="#22c55e" />
                <Text
                  style={[
                    styles.goalRemainingText,
                    styles.goalCompletedText,
                    { fontFamily: Fonts.sans },
                  ]}
                >
                  目標達成おめでとう！🎉
                </Text>
              </View>
            )}
          </View>
        )}

        <View style={styles.mainCardDivider} />

        <View style={styles.mainCardFooter}>
          <View>
            <Text style={[styles.lastDepositLabel, { fontFamily: Fonts.sans }]}>
              最終入金
            </Text>
            <Text style={[styles.lastDepositValue, { fontFamily: Fonts.mono }]}>
              {records.length > 0
                ? `+ ¥${formatFullAmount(records[0].amount)} (${formatDate(
                    records[0].created_at
                  )})`
                : "まだ記録なし"}
            </Text>
          </View>

          <Link href="/goal/record" asChild>
            <Pressable
              style={({ pressed }) => [
                styles.addButton,
                pressed && { transform: [{ scale: 0.92 }], opacity: 0.9 },
              ]}
            >
              <LinearGradient
                colors={[colors.primary, "#FF7BA8"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.addButtonGradient}
              >
                <Ionicons name="add" size={22} color="#FFFFFF" />
                <Text style={[styles.addButtonText, { fontFamily: Fonts.sans }]}>
                  貯金する
                </Text>
              </LinearGradient>
            </Pressable>
          </Link>
        </View>
      </View>
    </>
  );

  return (
    <Animated.View
      entering={FadeInDown.delay(100).duration(400)}
      style={styles.mainCardContainer}
    >
      <Pressable
        onPress={onCardPress}
        style={({ pressed }) => [
          pressed && { transform: [{ scale: 0.98 }], opacity: 0.95 },
        ]}
      >
        <LinearGradient
          colors={["#2D2D2D", "#1E1E1E"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.mainCard}
        >
          {/* 目標達成時：内側のレインボー枠（ボーダーのみ） */}
          {isCompleted && (
            <View style={styles.innerRainbowContainer} pointerEvents="none">
              <LinearGradient
                colors={[
                  "#FF6B6B",
                  "#FFD93D",
                  "#6BCB77",
                  "#4D96FF",
                  "#9B59B6",
                  "#FF6B6B",
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.innerRainbowBorder}
              />
              {/* 中央をくり抜くためのマスク */}
              <View style={styles.innerRainbowMask} />
            </View>
          )}
          {cardInner}
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  mainCardContainer: {
    paddingHorizontal: Spacing.md,
  },
  mainCard: {
    borderRadius: 32,
    padding: Spacing.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  innerRainbowContainer: {
    position: "absolute",
    top: 8,
    left: 8,
    right: 8,
    bottom: 8,
    borderRadius: 24,
    overflow: "hidden",
  },
  innerRainbowBorder: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 24,
  },
  innerRainbowMask: {
    position: "absolute",
    top: 3,
    left: 3,
    right: 3,
    bottom: 3,
    borderRadius: 21,
    backgroundColor: "#252525",
  },
  mainCardBgIcon: {
    position: "absolute",
    top: 0,
    right: 0,
    padding: Spacing.lg,
  },
  mainCardOshiContainer: {
    width: 110,
    height: 110,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  mainCardOshiGlowOuter: {
    position: "absolute",
    width: 130,
    height: 130,
    borderRadius: 65,
    opacity: 0.8,
  },
  mainCardOshiImage: {
    width: 110,
    height: 110,
    borderRadius: 55,
  },
  mainCardOshiBorder: {
    position: "absolute",
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 2,
  },
  mainCardContent: {
    gap: Spacing.lg,
  },
  mainCardLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  labelDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  labelText: {
    color: "#9CA3AF",
    fontWeight: "500",
  },
  mainCardAmount: {
    fontSize: 48,
    fontWeight: "700",
    color: "#FFFFFF",
    fontFamily: "monospace",
    letterSpacing: -2,
  },
  mainCardAmountValue: {
    color: "#F9FAFB",
  },
  goalProgressSection: {
    marginTop: 4,
    gap: 10,
  },
  goalProgressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  goalProgressInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  goalProgressLabel: {
    fontSize: 13,
    color: "rgba(255,255,255,0.7)",
    fontWeight: "500",
  },
  goalProgressPercent: {
    fontSize: 14,
    color: "#f59e0b",
    fontWeight: "700",
  },
  goalProgressBarContainer: {
    position: "relative",
    height: 12,
  },
  goalProgressBarBg: {
    height: 12,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 6,
    overflow: "hidden",
  },
  goalProgressBarFill: {
    height: "100%",
    borderRadius: 6,
    overflow: "hidden",
  },
  goalProgressGradient: {
    width: "100%",
    height: "100%",
    borderRadius: 6,
  },
  shineEffect: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 40,
    height: "100%",
    backgroundColor: "rgba(255, 255, 255, 0.4)",
    borderRadius: 6,
    transform: [{ skewX: "-20deg" }],
  },
  glowEffect: {
    position: "absolute",
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    shadowColor: "#FF7BA8",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 10,
  },
  sparkle: {
    position: "absolute",
    zIndex: 10,
  },
  sparkle1: {
    top: -8,
    right: "10%",
  },
  sparkle2: {
    top: -5,
    right: "20%",
  },
  sparkle3: {
    top: -10,
    right: "5%",
  },
  goalProgressMarkers: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    justifyContent: "space-evenly",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  goalProgressMarker: {
    width: 1,
    height: 6,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 0.5,
  },
  goalProgressFooter: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  goalProgressCurrent: {
    fontSize: 16,
    color: "#FFFFFF",
    fontWeight: "700",
  },
  goalProgressTarget: {
    fontSize: 13,
    color: "rgba(255,255,255,0.5)",
    fontWeight: "500",
  },
  goalRemainingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: "flex-start",
  },
  goalCompletedBadge: {
    backgroundColor: "rgba(34, 197, 94, 0.15)",
  },
  goalRemainingText: {
    fontSize: 12,
    color: "#f59e0b",
    fontWeight: "600",
  },
  goalCompletedText: {
    color: "#22c55e",
  },
  mainCardDivider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  mainCardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  lastDepositLabel: {
    fontSize: 11,
    color: "#9CA3AF",
    marginBottom: 4,
  },
  lastDepositValue: {
    fontSize: 14,
    fontWeight: "500",
    color: "#FFFFFF",
  },
  addButton: {
    borderRadius: 14,
    shadowColor: "#FF4D8D",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  addButtonGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 15,
    letterSpacing: 0.5,
  },
});
