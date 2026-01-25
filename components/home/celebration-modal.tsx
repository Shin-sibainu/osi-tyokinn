import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Dimensions, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  withDelay,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";

import { Fonts, Spacing } from "@/constants/theme";
import { ConfettiAnimation } from "@/hooks/use-confetti-animations";
import { LocalGoal } from "@/types/local-database";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

interface CelebrationModalProps {
  visible: boolean;
  onClose: () => void;
  mainGoal: LocalGoal | null;
  confettiAnimations: ConfettiAnimation[];
  colors: {
    primary: string;
  };
}

export function triggerConfettiAnimation(
  confettiAnimations: ConfettiAnimation[]
) {
  confettiAnimations.forEach((anim, index) => {
    const startX = Math.random() * SCREEN_WIDTH;
    const endX = startX + (Math.random() - 0.5) * 200;
    const delay = index * 50;

    anim.x.value = startX;
    anim.y.value = -50;
    anim.rotation.value = 0;
    anim.scale.value = Math.random() * 0.5 + 0.5;
    anim.opacity.value = 1;

    anim.x.value = withDelay(delay, withTiming(endX, { duration: 2500 }));
    anim.y.value = withDelay(
      delay,
      withTiming(600, { duration: 2500, easing: Easing.quad })
    );
    anim.rotation.value = withDelay(
      delay,
      withTiming(Math.random() * 720 - 360, { duration: 2500 })
    );
    anim.opacity.value = withDelay(
      delay + 2000,
      withTiming(0, { duration: 500 })
    );
  });
}

export function CelebrationModal({
  visible,
  onClose,
  mainGoal,
  confettiAnimations,
  colors,
}: CelebrationModalProps) {
  const confettiColors = [
    "#FF6B6B",
    "#4ECDC4",
    "#45B7D1",
    "#96CEB4",
    "#FFEAA7",
    "#DDA0DD",
    "#FF7BA8",
    "#FFD700",
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.celebrationOverlay}>
        {/* 紙吹雪 */}
        {confettiAnimations.map((anim, index) => {
          const confettiStyle = useAnimatedStyle(() => ({
            position: "absolute",
            left: anim.x.value,
            top: anim.y.value,
            opacity: anim.opacity.value,
            transform: [
              { rotate: `${anim.rotation.value}deg` },
              { scale: anim.scale.value },
            ],
          }));

          return (
            <Animated.View key={index} style={confettiStyle}>
              <View
                style={[
                  styles.confetti,
                  { backgroundColor: confettiColors[index % confettiColors.length] },
                ]}
              />
            </Animated.View>
          );
        })}

        <Animated.View
          entering={ZoomIn.delay(200).springify()}
          style={styles.celebrationModal}
        >
          <LinearGradient
            colors={["#1E1E1E", "#2D2D2D"]}
            style={styles.celebrationGradient}
          >
            {/* 閉じるボタン */}
            <Pressable onPress={onClose} style={styles.celebrationClose}>
              <Ionicons name="close" size={24} color="rgba(255,255,255,0.5)" />
            </Pressable>

            {/* お祝いアイコン */}
            <Animated.View
              entering={ZoomIn.delay(400).springify()}
              style={styles.celebrationIconContainer}
            >
              <LinearGradient
                colors={[colors.primary, "#FF7BA8", "#FFD700"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.celebrationIconBg}
              >
                <Text style={styles.celebrationEmoji}>🎉</Text>
              </LinearGradient>
            </Animated.View>

            {/* タイトル */}
            <Animated.Text
              entering={FadeInDown.delay(500).duration(400)}
              style={styles.celebrationTitle}
            >
              目標達成！
            </Animated.Text>
            <Animated.Text
              entering={FadeInDown.delay(600).duration(400)}
              style={styles.celebrationSubtitle}
            >
              GOAL ACHIEVED
            </Animated.Text>

            {/* 達成情報 */}
            <Animated.View
              entering={FadeInDown.delay(700).duration(400)}
              style={styles.celebrationInfo}
            >
              <Text style={styles.celebrationGoalTitle}>{mainGoal?.title}</Text>
              <Text style={styles.celebrationAmount}>
                ¥{mainGoal?.target_amount.toLocaleString()}
              </Text>
              <Text style={styles.celebrationDays}>
                {mainGoal?.created_at
                  ? `${Math.ceil(
                      (Date.now() - new Date(mainGoal.created_at).getTime()) /
                        (1000 * 60 * 60 * 24)
                    )}日間で達成しました！`
                  : "達成しました！"}
              </Text>
            </Animated.View>

            {/* メッセージ */}
            <Animated.View
              entering={FadeInDown.delay(800).duration(400)}
              style={styles.celebrationMessage}
            >
              <Text style={styles.celebrationMessageText}>
                推しのために頑張った成果です✨
              </Text>
            </Animated.View>

            {/* 閉じるボタン */}
            <Animated.View
              entering={FadeInDown.delay(900).duration(400)}
              style={styles.celebrationButtons}
            >
              <Pressable
                onPress={onClose}
                style={({ pressed }) => [
                  styles.closeButtonMain,
                  pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
                ]}
              >
                <LinearGradient
                  colors={[colors.primary, "#FF7BA8"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.closeButtonGradient}
                >
                  <Text style={styles.closeButtonText}>ホームに戻る</Text>
                </LinearGradient>
              </Pressable>
            </Animated.View>

            {/* 星の装飾 */}
            <Animated.View
              entering={ZoomIn.delay(600).springify()}
              style={[styles.celebrationStar, styles.starTopLeft]}
            >
              <Ionicons name="star" size={24} color="#FFD700" />
            </Animated.View>
            <Animated.View
              entering={ZoomIn.delay(700).springify()}
              style={[styles.celebrationStar, styles.starTopRight]}
            >
              <Ionicons name="sparkles" size={20} color="#FF7BA8" />
            </Animated.View>
            <Animated.View
              entering={ZoomIn.delay(800).springify()}
              style={[styles.celebrationStar, styles.starBottomLeft]}
            >
              <Ionicons name="sparkles" size={16} color="#4ECDC4" />
            </Animated.View>
            <Animated.View
              entering={ZoomIn.delay(900).springify()}
              style={[styles.celebrationStar, styles.starBottomRight]}
            >
              <Ionicons name="star" size={18} color="#FFD700" />
            </Animated.View>
          </LinearGradient>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  celebrationOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.85)",
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.lg,
  },
  celebrationModal: {
    width: "100%",
    maxWidth: 340,
    borderRadius: 32,
    overflow: "hidden",
  },
  celebrationGradient: {
    padding: Spacing.xl,
    alignItems: "center",
    position: "relative",
  },
  celebrationClose: {
    position: "absolute",
    top: 16,
    right: 16,
    padding: 4,
    zIndex: 10,
  },
  celebrationIconContainer: {
    marginBottom: Spacing.lg,
  },
  celebrationIconBg: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#FF7BA8",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 15,
  },
  celebrationEmoji: {
    fontSize: 48,
  },
  celebrationTitle: {
    fontSize: 32,
    fontWeight: "900",
    color: "#FFFFFF",
    fontFamily: Fonts.sans,
    marginBottom: 4,
  },
  celebrationSubtitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "rgba(255,255,255,0.5)",
    letterSpacing: 4,
    marginBottom: Spacing.lg,
  },
  celebrationInfo: {
    width: "100%",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 20,
    padding: Spacing.lg,
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  celebrationGoalTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "rgba(255,255,255,0.8)",
    fontFamily: Fonts.sans,
    marginBottom: 8,
  },
  celebrationAmount: {
    fontSize: 32,
    fontWeight: "800",
    color: "#FFFFFF",
    fontFamily: "monospace",
  },
  celebrationDays: {
    fontSize: 14,
    color: "rgba(255,255,255,0.6)",
    fontFamily: Fonts.sans,
  },
  celebrationMessage: {
    marginBottom: Spacing.lg,
  },
  celebrationMessageText: {
    fontSize: 14,
    color: "rgba(255,255,255,0.7)",
    textAlign: "center",
    lineHeight: 22,
    fontFamily: Fonts.sans,
  },
  celebrationButtons: {
    width: "100%",
  },
  closeButtonMain: {
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#FF4D8D",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  closeButtonGradient: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#FFFFFF",
    fontFamily: Fonts.sans,
  },
  celebrationStar: {
    position: "absolute",
  },
  starTopLeft: {
    top: 20,
    left: 20,
  },
  starTopRight: {
    top: 40,
    right: 30,
  },
  starBottomLeft: {
    bottom: 100,
    left: 25,
  },
  starBottomRight: {
    bottom: 80,
    right: 20,
  },
  confetti: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
});
