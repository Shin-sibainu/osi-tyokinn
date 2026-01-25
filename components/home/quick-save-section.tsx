import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { Fonts, Spacing } from "@/constants/theme";
import { LocalGoal, SavingCategory } from "@/types/local-database";

interface QuickSaveSectionProps {
  mainGoal: LocalGoal | null;
  savingCategories: SavingCategory[];
  savingCategoryId: string | null;
  onQuickSave: (category: SavingCategory) => void;
  onAddCategory: () => void;
  colors: {
    text: string;
    textSecondary: string;
    textTertiary: string;
    card: string;
    primary: string;
  };
}

export function QuickSaveSection({
  mainGoal,
  savingCategories,
  savingCategoryId,
  onQuickSave,
  onAddCategory,
  colors,
}: QuickSaveSectionProps) {
  return (
    <Animated.View
      entering={FadeInDown.delay(200).duration(400)}
      style={styles.recordsSection}
    >
      <View style={styles.recordsHeader}>
        <View style={styles.recordsTitleContainer}>
          <Ionicons name="flash" size={20} color={colors.primary} />
          <Text
            style={[
              styles.recordsTitle,
              { color: colors.text, fontFamily: Fonts.sans },
            ]}
          >
            推し活で貯金
          </Text>
        </View>
        {mainGoal && (
          <Pressable
            onPress={onAddCategory}
            style={({ pressed }) => [
              styles.addCategoryButton,
              { backgroundColor: colors.primary + '15' },
              pressed && { opacity: 0.7 },
            ]}
          >
            <Ionicons name="add" size={14} color={colors.primary} />
            <Text
              style={[
                styles.recordsLink,
                { color: colors.primary, fontFamily: Fonts.sans },
              ]}
            >
              カテゴリを追加
            </Text>
          </Pressable>
        )}
      </View>

      {savingCategories.length === 0 ? (
        <Pressable
          onPress={() => {
            if (mainGoal) {
              router.push(`/goal/${mainGoal.id}`);
            } else {
              router.push("/goal/create");
            }
          }}
          style={[styles.emptyRecords, { backgroundColor: colors.card }]}
        >
          <Ionicons
            name="add-circle-outline"
            size={48}
            color={colors.textTertiary}
          />
          <Text
            style={[
              styles.emptyRecordsText,
              { color: colors.textSecondary, fontFamily: Fonts.sans },
            ]}
          >
            {mainGoal ? "貯金カテゴリを設定しよう" : "目標を作成しよう"}
          </Text>
        </Pressable>
      ) : (
        <View style={styles.quickSaveGrid}>
          {savingCategories.map((category) => {
            const isSaving = savingCategoryId === category.id;
            return (
              <Pressable
                key={category.id}
                onPress={() => onQuickSave(category)}
                disabled={!!savingCategoryId}
                style={({ pressed }) => [
                  styles.quickSaveCard,
                  { backgroundColor: colors.card },
                  pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
                  isSaving && { opacity: 0.6 },
                ]}
              >
                <View style={styles.quickSaveTop}>
                  <View
                    style={[
                      styles.quickSaveIcon,
                      { backgroundColor: category.color + "20" },
                    ]}
                  >
                    <Ionicons
                      name={category.icon as any}
                      size={20}
                      color={category.color}
                    />
                  </View>
                  <View
                    style={[
                      styles.quickSaveAddButton,
                      { backgroundColor: category.color },
                    ]}
                  >
                    <Ionicons
                      name={isSaving ? "checkmark" : "add"}
                      size={16}
                      color="#FFFFFF"
                    />
                  </View>
                </View>
                <Text
                  style={[
                    styles.quickSaveLabel,
                    { color: colors.text, fontFamily: Fonts.sans },
                  ]}
                  numberOfLines={1}
                >
                  {category.label}
                </Text>
                <Text
                  style={[
                    styles.quickSaveAmount,
                    { color: category.color, fontFamily: Fonts.mono },
                  ]}
                >
                  +¥{category.amount.toLocaleString()}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  recordsSection: {
    marginTop: Spacing.xl,
    paddingHorizontal: Spacing.md,
  },
  recordsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
    paddingHorizontal: 4,
  },
  recordsTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  recordsTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  recordsLink: {
    fontSize: 12,
    fontWeight: "600",
  },
  addCategoryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  emptyRecords: {
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
    borderRadius: 16,
    gap: 8,
  },
  emptyRecordsText: {
    fontSize: 14,
  },
  quickSaveGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  quickSaveCard: {
    width: "31%",
    borderRadius: 16,
    padding: 12,
    minHeight: 100,
  },
  quickSaveTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  quickSaveIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  quickSaveAddButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  quickSaveLabel: {
    fontSize: 11,
    fontWeight: "600",
    marginBottom: 2,
  },
  quickSaveAmount: {
    fontSize: 12,
    fontWeight: "700",
  },
});
