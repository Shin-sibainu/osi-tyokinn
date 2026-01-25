import { forwardRef } from 'react';
import {
  Pressable,
  PressableProps,
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { BorderRadius, Spacing, Typography, Fonts } from '@/constants/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends Omit<PressableProps, 'children'> {
  children: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
}

export const Button = forwardRef<View, ButtonProps>(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      loading = false,
      icon,
      iconPosition = 'left',
      fullWidth = false,
      disabled,
      style,
      ...props
    },
    ref
  ) => {
    const colors = useThemeColors();
    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: scale.value }],
    }));

    const handlePressIn = () => {
      scale.value = withSpring(0.96, { damping: 15 });
    };

    const handlePressOut = () => {
      scale.value = withSpring(1, { damping: 15 });
    };

    const getVariantStyles = () => {
      const isDisabled = disabled || loading;
      
      switch (variant) {
        case 'primary':
          return {
            container: {
              backgroundColor: isDisabled ? colors.border : colors.primary,
            },
            text: {
              color: isDisabled ? colors.textTertiary : '#FFFFFF',
            },
          };
        case 'secondary':
          return {
            container: {
              backgroundColor: isDisabled ? colors.border : colors.primaryLight,
            },
            text: {
              color: isDisabled ? colors.textTertiary : colors.primary,
            },
          };
        case 'outline':
          return {
            container: {
              backgroundColor: 'transparent',
              borderWidth: 1.5,
              borderColor: isDisabled ? colors.border : colors.primary,
            },
            text: {
              color: isDisabled ? colors.textTertiary : colors.primary,
            },
          };
        case 'ghost':
          return {
            container: {
              backgroundColor: 'transparent',
            },
            text: {
              color: isDisabled ? colors.textTertiary : colors.primary,
            },
          };
      }
    };

    const getSizeStyles = () => {
      switch (size) {
        case 'sm':
          return {
            container: {
              paddingVertical: Spacing.xs,
              paddingHorizontal: Spacing.md,
              borderRadius: BorderRadius.md,
            },
            text: {
              fontSize: Typography.caption.fontSize,
            },
          };
        case 'md':
          return {
            container: {
              paddingVertical: Spacing.sm + 2,
              paddingHorizontal: Spacing.lg,
              borderRadius: BorderRadius.lg,
            },
            text: {
              fontSize: Typography.body.fontSize,
            },
          };
        case 'lg':
          return {
            container: {
              paddingVertical: Spacing.md,
              paddingHorizontal: Spacing.xl,
              borderRadius: BorderRadius.lg,
            },
            text: {
              fontSize: Typography.body.fontSize,
            },
          };
      }
    };

    const variantStyles = getVariantStyles();
    const sizeStyles = getSizeStyles();

    return (
      <AnimatedPressable
        ref={ref}
        style={[
          styles.container,
          sizeStyles.container,
          variantStyles.container,
          fullWidth && styles.fullWidth,
          animatedStyle,
          style,
        ]}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || loading}
        {...props}
      >
        {loading ? (
          <ActivityIndicator
            size="small"
            color={variantStyles.text.color}
          />
        ) : (
          <View style={styles.content}>
            {icon && iconPosition === 'left' && (
              <View style={styles.iconLeft}>{icon}</View>
            )}
            <Text
              style={[
                styles.text,
                sizeStyles.text,
                variantStyles.text,
                { fontFamily: Fonts.sans },
              ]}
            >
              {children}
            </Text>
            {icon && iconPosition === 'right' && (
              <View style={styles.iconRight}>{icon}</View>
            )}
          </View>
        )}
      </AnimatedPressable>
    );
  }
);

Button.displayName = 'Button';

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: {
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: '600',
  },
  iconLeft: {
    marginRight: Spacing.xs,
  },
  iconRight: {
    marginLeft: Spacing.xs,
  },
});
