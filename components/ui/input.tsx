import { forwardRef, useState } from 'react';
import {
  TextInput,
  TextInputProps,
  StyleSheet,
  View,
  Text,
  ViewStyle,
  Pressable,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useThemeColors } from '@/hooks/use-theme-colors';
import {
  BorderRadius,
  Spacing,
  Typography,
  Animation,
  Fonts,
} from '@/constants/theme';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  onRightIconPress?: () => void;
  containerStyle?: ViewStyle;
}

const AnimatedView = Animated.createAnimatedComponent(View);

export const Input = forwardRef<TextInput, InputProps>(
  (
    {
      label,
      error,
      hint,
      leftIcon,
      rightIcon,
      onRightIconPress,
      containerStyle,
      style,
      onFocus,
      onBlur,
      ...props
    },
    ref
  ) => {
    const colors = useThemeColors();
    const [isFocused, setIsFocused] = useState(false);
    const borderColor = useSharedValue(colors.border);

    const animatedBorderStyle = useAnimatedStyle(() => ({
      borderColor: borderColor.value,
    }));

    const handleFocus = (e: any) => {
      setIsFocused(true);
      borderColor.value = withTiming(
        error ? colors.error : colors.primary,
        { duration: Animation.fast }
      );
      onFocus?.(e);
    };

    const handleBlur = (e: any) => {
      setIsFocused(false);
      borderColor.value = withTiming(
        error ? colors.error : colors.border,
        { duration: Animation.fast }
      );
      onBlur?.(e);
    };

    return (
      <View style={[styles.container, containerStyle]}>
        {label && (
          <Text
            style={[
              styles.label,
              {
                color: error ? colors.error : colors.text,
                fontFamily: Fonts.sans,
              },
            ]}
          >
            {label}
          </Text>
        )}

        <AnimatedView
          style={[
            styles.inputContainer,
            {
              backgroundColor: colors.backgroundSecondary,
              borderColor: error ? colors.error : colors.border,
            },
            animatedBorderStyle,
          ]}
        >
          {leftIcon && <View style={styles.leftIcon}>{leftIcon}</View>}

          <TextInput
            ref={ref}
            style={[
              styles.input,
              {
                color: colors.text,
                fontFamily: Fonts.sans,
              },
              leftIcon && styles.inputWithLeftIcon,
              rightIcon && styles.inputWithRightIcon,
              style,
            ]}
            placeholderTextColor={colors.textTertiary}
            onFocus={handleFocus}
            onBlur={handleBlur}
            {...props}
          />

          {rightIcon && (
            <Pressable
              onPress={onRightIconPress}
              style={styles.rightIcon}
              hitSlop={8}
            >
              {rightIcon}
            </Pressable>
          )}
        </AnimatedView>

        {(error || hint) && (
          <Text
            style={[
              styles.helperText,
              {
                color: error ? colors.error : colors.textTertiary,
                fontFamily: Fonts.sans,
              },
            ]}
          >
            {error || hint}
          </Text>
        )}
      </View>
    );
  }
);

Input.displayName = 'Input';

// 金額入力用の特殊コンポーネント
interface AmountInputProps extends Omit<InputProps, 'keyboardType'> {
  value: string;
  onChangeValue: (value: string) => void;
  currency?: string;
}

export function AmountInput({
  value,
  onChangeValue,
  currency = '¥',
  ...props
}: AmountInputProps) {
  const colors = useThemeColors();

  const handleChange = (text: string) => {
    // 数字のみ許可
    const numericValue = text.replace(/[^0-9]/g, '');
    onChangeValue(numericValue);
  };

  const formatValue = (val: string) => {
    if (!val) return '';
    return Number(val).toLocaleString('ja-JP');
  };

  return (
    <Input
      {...props}
      value={formatValue(value)}
      onChangeText={handleChange}
      keyboardType="numeric"
      leftIcon={
        <Text
          style={[
            styles.currency,
            { color: colors.textSecondary, fontFamily: Fonts.sans },
          ]}
        >
          {currency}
        </Text>
      }
    />
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  label: {
    ...Typography.caption,
    fontWeight: '500',
    marginBottom: Spacing.xs,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: BorderRadius.lg,
    minHeight: 48,
  },
  input: {
    flex: 1,
    ...Typography.body,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  inputWithLeftIcon: {
    paddingLeft: Spacing.xs,
  },
  inputWithRightIcon: {
    paddingRight: Spacing.xs,
  },
  leftIcon: {
    paddingLeft: Spacing.md,
  },
  rightIcon: {
    paddingRight: Spacing.md,
  },
  helperText: {
    ...Typography.small,
    marginTop: Spacing.xs,
  },
  currency: {
    ...Typography.body,
    fontWeight: '600',
  },
});
