import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { Fonts, Spacing } from "@/constants/theme";
import { LocalGoal } from "@/types/local-database";

interface GoalSelectorProps {
  goals: LocalGoal[];
  selectedGoalId: string | null;
  showGoalSelector: boolean;
  mainGoal: LocalGoal | null;
  onToggle: () => void;
  onSelectGoal: (goalId: string) => void;
  colors: {
    card: string;
    text: string;
    textSecondary: string;
    textTertiary: string;
    primary: string;
  };
}

export function GoalSelector({
  goals,
  selectedGoalId,
  showGoalSelector,
  mainGoal,
  onToggle,
  onSelectGoal,
  colors,
}: GoalSelectorProps) {
  return (
    <Animated.View
      entering={FadeInDown.delay(80).duration(400)}
      style={styles.goalSelectorContainer}
    >
      <Pressable
        onPress={onToggle}
        style={({ pressed }) => [
          styles.goalSelectorButton,
          { backgroundColor: colors.card },
          pressed && { opacity: 0.8 },
        ]}
      >
        <Ionicons name="flag" size={14} color={colors.primary} />
        <Text
          style={[styles.goalSelectorText, { color: colors.text }]}
          numberOfLines={1}
        >
          {mainGoal?.title || "目標を選択"}
        </Text>
        <Ionicons
          name={showGoalSelector ? "chevron-up" : "chevron-down"}
          size={16}
          color={colors.textSecondary}
        />
      </Pressable>

      {/* 目標選択ドロップダウン */}
      {showGoalSelector && (
        <View style={[styles.goalDropdown, { backgroundColor: colors.card }]}>
          {goals.map((goal) => {
            const isSelected = goal.id === selectedGoalId;
            const progress = Math.round(
              (goal.current_amount / goal.target_amount) * 100
            );
            return (
              <Pressable
                key={goal.id}
                onPress={() => onSelectGoal(goal.id)}
                style={[
                  styles.goalDropdownItem,
                  isSelected && { backgroundColor: colors.primary + "20" },
                ]}
              >
                <View style={styles.goalDropdownItemLeft}>
                  {isSelected ? (
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color={colors.primary}
                    />
                  ) : (
                    <View
                      style={[
                        styles.goalDropdownDot,
                        { backgroundColor: colors.textTertiary },
                      ]}
                    />
                  )}
                  <Text
                    style={[
                      styles.goalDropdownText,
                      { color: isSelected ? colors.primary : colors.text },
                    ]}
                    numberOfLines={1}
                  >
                    {goal.title}
                  </Text>
                </View>
                <View style={styles.goalDropdownItemRight}>
                  {progress >= 100 && (
                    <View style={styles.goalDropdownBadge}>
                      <Text style={styles.goalDropdownBadgeText}>達成</Text>
                    </View>
                  )}
                  <Text
                    style={[
                      styles.goalDropdownAmount,
                      { color: colors.textSecondary },
                    ]}
                  >
                    ¥{goal.current_amount.toLocaleString()}
                  </Text>
                </View>
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => {
              onToggle();
              router.push("/goal/create");
            }}
            style={styles.goalDropdownAdd}
          >
            <Ionicons
              name="add-circle-outline"
              size={18}
              color={colors.textSecondary}
            />
            <Text
              style={[styles.goalDropdownAddText, { color: colors.textSecondary }]}
            >
              新しい目標を作成
            </Text>
          </Pressable>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  goalSelectorContainer: {
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
    zIndex: 100,
  },
  goalSelectorButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  goalSelectorText: {
    fontSize: 13,
    fontWeight: "600",
    maxWidth: 200,
    fontFamily: Fonts.sans,
  },
  goalDropdown: {
    position: "absolute",
    top: 48,
    left: Spacing.md,
    right: Spacing.md,
    borderRadius: 16,
    padding: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
    zIndex: 101,
  },
  goalDropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderRadius: 10,
  },
  goalDropdownItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  goalDropdownDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.2)",
    backgroundColor: "transparent",
  },
  goalDropdownText: {
    fontSize: 14,
    fontWeight: "600",
    flex: 1,
    fontFamily: Fonts.sans,
  },
  goalDropdownItemRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  goalDropdownBadge: {
    backgroundColor: "rgba(34, 197, 94, 0.2)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  goalDropdownBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#22c55e",
  },
  goalDropdownAmount: {
    fontSize: 12,
    fontWeight: "600",
    fontFamily: "monospace",
  },
  goalDropdownAdd: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.1)",
    marginTop: 4,
  },
  goalDropdownAddText: {
    fontSize: 13,
    fontWeight: "500",
    fontFamily: Fonts.sans,
  },
});
