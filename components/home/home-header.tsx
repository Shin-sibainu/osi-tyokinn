import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { Fonts, Spacing } from "@/constants/theme";
import { LocalOshi } from "@/types/local-database";

interface HomeHeaderProps {
  paddingTop: number;
  formattedStartDate: string;
  daysSinceStart: number;
  mainOshi: LocalOshi | null;
  oshiColor: string;
  oshiImageExists: boolean;
  colors: {
    primary: string;
    text: string;
    textSecondary: string;
  };
}

export function HomeHeader({
  paddingTop,
  formattedStartDate,
  daysSinceStart,
  mainOshi,
  oshiColor,
  oshiImageExists,
  colors,
}: HomeHeaderProps) {
  return (
    <Animated.View
      entering={FadeInDown.delay(0).duration(400)}
      style={[styles.header, { paddingTop }]}
    >
      <View style={styles.headerLeft}>
        <View style={styles.headerSubtitle}>
          <Ionicons name="heart" size={12} color={colors.primary} />
          <Text
            style={[
              styles.headerSubtitleText,
              { color: colors.textSecondary, fontFamily: Fonts.sans },
            ]}
          >
            {formattedStartDate}から推し活
          </Text>
        </View>
        <Text
          style={[
            styles.headerTitle,
            { color: colors.text, fontFamily: Fonts.sans },
          ]}
        >
          推し貯金
          <Text style={[styles.headerTitleAccent, { color: colors.primary }]}>
            {daysSinceStart}
          </Text>
          日目
        </Text>
        <Text
          style={[
            styles.headerOshi,
            { color: colors.textSecondary, fontFamily: Fonts.sans },
          ]}
        >
          推し:{" "}
          <Text style={{ color: colors.text, fontWeight: "700" }}>
            {mainOshi?.name || "未設定"}
          </Text>
        </Text>
      </View>

      {/* 推しアイコン */}
      <Pressable
        onPress={() => {
          if (mainOshi) {
            router.push(`/oshi/${mainOshi.id}`);
          } else {
            router.push("/oshi/create");
          }
        }}
        style={({ pressed }) => [
          styles.oshiIconContainer,
          pressed && { opacity: 0.8, transform: [{ scale: 0.95 }] },
        ]}
      >
        <View
          style={[styles.oshiIconGlow, { backgroundColor: oshiColor + "30" }]}
        />
        <View style={[styles.oshiIconBorder, { borderColor: oshiColor }]}>
          {oshiImageExists && mainOshi?.image_url ? (
            <Image
              source={{ uri: mainOshi.image_url }}
              style={styles.oshiImage}
              contentFit="cover"
            />
          ) : (
            <View
              style={[
                styles.oshiImagePlaceholder,
                { backgroundColor: oshiColor + "20" },
              ]}
            >
              <Text
                style={[
                  styles.oshiInitial,
                  { color: oshiColor, fontFamily: Fonts.sans },
                ]}
              >
                {mainOshi?.name?.charAt(0) || "?"}
              </Text>
            </View>
          )}
          <View style={[styles.oshiEditBadge, { backgroundColor: oshiColor }]}>
            <Ionicons name="camera" size={12} color="#FFFFFF" />
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
  headerLeft: {
    flex: 1,
    gap: 4,
  },
  headerSubtitle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  headerSubtitleText: {
    fontSize: 11,
    fontWeight: "500",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  headerTitleAccent: {
    fontFamily: "monospace",
    fontWeight: "700",
  },
  headerOshi: {
    fontSize: 14,
  },
  oshiIconContainer: {
    position: "relative",
  },
  oshiIconGlow: {
    position: "absolute",
    top: -8,
    left: -8,
    right: -8,
    bottom: -8,
    borderRadius: 999,
    opacity: 0.5,
  },
  oshiIconBorder: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    padding: 4,
    backgroundColor: "#1E1E1E",
  },
  oshiImage: {
    width: "100%",
    height: "100%",
    borderRadius: 999,
  },
  oshiImagePlaceholder: {
    width: "100%",
    height: "100%",
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  oshiInitial: {
    fontSize: 24,
    fontWeight: "700",
  },
  oshiEditBadge: {
    position: "absolute",
    bottom: -2,
    right: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#1E1E1E",
  },
});
