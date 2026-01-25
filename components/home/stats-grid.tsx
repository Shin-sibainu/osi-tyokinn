import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { Fonts, Spacing } from "@/constants/theme";

interface StatsGridProps {
  thisMonthTotal: number;
  recordsCount: number;
  colors: {
    text: string;
    textSecondary: string;
    card: string;
    primary: string;
    primaryLight: string;
  };
}

const formatFullAmount = (amount: number) => {
  return amount.toLocaleString("ja-JP");
};

export function StatsGrid({
  thisMonthTotal,
  recordsCount,
  colors,
}: StatsGridProps) {
  return (
    <Animated.View
      entering={FadeInDown.delay(300).duration(400)}
      style={styles.gridContainer}
    >
      {/* 今月カード */}
      <View style={[styles.gridCard, { backgroundColor: colors.card }]}>
        <View
          style={[styles.gridCardBg, { backgroundColor: colors.primaryLight }]}
        />
        <View style={styles.gridCardHeader}>
          <View
            style={[
              styles.gridCardIcon,
              { backgroundColor: colors.primaryLight },
            ]}
          >
            <Ionicons name="calendar" size={16} color={colors.primary} />
          </View>
          <Text
            style={[
              styles.gridCardLabel,
              { color: colors.textSecondary, fontFamily: Fonts.sans },
            ]}
          >
            今月
          </Text>
        </View>
        <View style={styles.gridCardContent}>
          <Text
            style={[
              styles.gridCardValue,
              { color: colors.text, fontFamily: Fonts.mono },
            ]}
          >
            ¥{formatFullAmount(thisMonthTotal)}
          </Text>
          <View style={styles.gridCardTrend}>
            <Ionicons name="trending-up" size={12} color="#22c55e" />
            <Text style={[styles.gridCardTrendText, { fontFamily: Fonts.sans }]}>
              先月比 +12%
            </Text>
          </View>
        </View>
      </View>

      {/* 貯金回数カード */}
      <View style={[styles.gridCard, { backgroundColor: colors.card }]}>
        <View style={styles.gridCardHeader}>
          <View style={[styles.gridCardIcon, { backgroundColor: "#a855f720" }]}>
            <Ionicons name="repeat" size={16} color="#a855f7" />
          </View>
          <Text
            style={[
              styles.gridCardLabel,
              { color: colors.textSecondary, fontFamily: Fonts.sans },
            ]}
          >
            貯金回数
          </Text>
        </View>
        <View style={styles.gridCardContent}>
          <Text
            style={[
              styles.gridCardValue,
              { color: colors.text, fontFamily: Fonts.mono },
            ]}
          >
            {recordsCount}回
          </Text>
          <View style={styles.gridCardTrend}>
            <Ionicons name="wallet" size={12} color="#a855f7" />
            <Text
              style={[
                styles.gridCardTrendText,
                { color: "#a855f7", fontFamily: Fonts.sans },
              ]}
            >
              直近5件
            </Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  gridContainer: {
    flexDirection: "row",
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.md,
  },
  gridCard: {
    flex: 1,
    borderRadius: 24,
    padding: 20,
    height: 160,
    overflow: "hidden",
  },
  gridCardBg: {
    position: "absolute",
    top: -16,
    right: -16,
    width: 96,
    height: 96,
    borderRadius: 48,
  },
  gridCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  gridCardIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  gridCardLabel: {
    fontSize: 14,
    fontWeight: "500",
    flex: 1,
  },
  gridCardContent: {
    flex: 1,
    justifyContent: "flex-end",
  },
  gridCardValue: {
    fontSize: 24,
    fontWeight: "700",
  },
  gridCardTrend: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  gridCardTrendText: {
    fontSize: 12,
    color: "#22c55e",
  },
});
