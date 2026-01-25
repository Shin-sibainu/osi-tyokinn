import { useEffect } from 'react';
import { StyleSheet, View, Text, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { BorderRadius, Spacing, Typography, Fonts } from '@/constants/theme';

interface ProgressBarProps {
  progress: number; // 0-100
  height?: number;
  color?: string;
  showLabel?: boolean;
  labelPosition?: 'top' | 'inside' | 'bottom';
  animated?: boolean;
  style?: ViewStyle;
}

export function ProgressBar({
  progress,
  height = 12,
  color,
  showLabel = false,
  labelPosition = 'top',
  animated = true,
  style,
}: ProgressBarProps) {
  const colors = useThemeColors();
  const progressValue = useSharedValue(0);
  const clampedProgress = Math.min(100, Math.max(0, progress));

  useEffect(() => {
    if (animated) {
      progressValue.value = withSpring(clampedProgress, {
        damping: 15,
        stiffness: 100,
      });
    } else {
      progressValue.value = clampedProgress;
    }
  }, [clampedProgress, animated]);

  const animatedWidth = useAnimatedStyle(() => ({
    width: `${progressValue.value}%`,
  }));

  const progressColor = color || colors.primary;
  const isComplete = clampedProgress >= 100;

  return (
    <View style={[styles.container, style]}>
      {showLabel && labelPosition === 'top' && (
        <View style={styles.labelContainer}>
          <Text
            style={[
              styles.label,
              { color: colors.textSecondary, fontFamily: Fonts.sans },
            ]}
          >
            {Math.round(clampedProgress)}%
          </Text>
        </View>
      )}

      <View
        style={[
          styles.track,
          {
            height,
            backgroundColor: colors.backgroundSecondary,
            borderRadius: height / 2,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.fill,
            {
              height,
              backgroundColor: isComplete ? colors.success : progressColor,
              borderRadius: height / 2,
            },
            animatedWidth,
          ]}
        >
          {showLabel && labelPosition === 'inside' && height >= 16 && (
            <Text
              style={[
                styles.insideLabel,
                { fontFamily: Fonts.sans },
              ]}
            >
              {Math.round(clampedProgress)}%
            </Text>
          )}
        </Animated.View>
      </View>

      {showLabel && labelPosition === 'bottom' && (
        <View style={styles.labelContainer}>
          <Text
            style={[
              styles.label,
              { color: colors.textSecondary, fontFamily: Fonts.sans },
            ]}
          >
            {Math.round(clampedProgress)}%
          </Text>
        </View>
      )}
    </View>
  );
}

// 貯金進捗表示用のコンポーネント
interface SavingsProgressProps {
  current: number;
  target: number;
  color?: string;
  showAmounts?: boolean;
  style?: ViewStyle;
}

export function SavingsProgress({
  current,
  target,
  color,
  showAmounts = true,
  style,
}: SavingsProgressProps) {
  const colors = useThemeColors();
  const progress = target > 0 ? (current / target) * 100 : 0;
  const remaining = Math.max(0, target - current);

  const formatAmount = (amount: number) => {
    return `¥${amount.toLocaleString('ja-JP')}`;
  };

  return (
    <View style={[styles.savingsContainer, style]}>
      {showAmounts && (
        <View style={styles.amountsRow}>
          <View>
            <Text
              style={[
                styles.amountLabel,
                { color: colors.textSecondary, fontFamily: Fonts.sans },
              ]}
            >
              貯金額
            </Text>
            <Text
              style={[
                styles.currentAmount,
                { color: color || colors.primary, fontFamily: Fonts.sans },
              ]}
            >
              {formatAmount(current)}
            </Text>
          </View>
          <View style={styles.targetContainer}>
            <Text
              style={[
                styles.amountLabel,
                { color: colors.textSecondary, fontFamily: Fonts.sans },
              ]}
            >
              目標
            </Text>
            <Text
              style={[
                styles.targetAmount,
                { color: colors.text, fontFamily: Fonts.sans },
              ]}
            >
              {formatAmount(target)}
            </Text>
          </View>
        </View>
      )}

      <ProgressBar progress={progress} color={color} height={10} />

      {showAmounts && (
        <View style={styles.remainingRow}>
          <Text
            style={[
              styles.remainingText,
              { color: colors.textTertiary, fontFamily: Fonts.sans },
            ]}
          >
            あと {formatAmount(remaining)}
          </Text>
          <Text
            style={[
              styles.percentText,
              { color: colors.textSecondary, fontFamily: Fonts.sans },
            ]}
          >
            {Math.round(progress)}%
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  track: {
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  labelContainer: {
    marginVertical: Spacing.xs,
  },
  label: {
    ...Typography.caption,
    fontWeight: '500',
  },
  insideLabel: {
    ...Typography.small,
    color: '#FFFFFF',
    fontWeight: '600',
    paddingRight: Spacing.xs,
  },
  // Savings Progress styles
  savingsContainer: {
    width: '100%',
  },
  amountsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: Spacing.sm,
  },
  amountLabel: {
    ...Typography.small,
    marginBottom: 2,
  },
  currentAmount: {
    ...Typography.h3,
    fontWeight: '700',
  },
  targetContainer: {
    alignItems: 'flex-end',
  },
  targetAmount: {
    ...Typography.body,
    fontWeight: '600',
  },
  remainingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
  },
  remainingText: {
    ...Typography.small,
  },
  percentText: {
    ...Typography.small,
    fontWeight: '500',
  },
});
