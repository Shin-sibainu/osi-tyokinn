import { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet, Platform, Text } from 'react-native';
import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, router, useSegments, useRootNavigationState } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';

import { Colors } from '@/constants/theme';
import { ThemeProvider as AppThemeProvider } from '@/contexts/theme-context';
import { OnboardingProvider, useOnboarding } from '@/contexts/onboarding-context';
import { AuthProvider } from '@/contexts/auth-context';
import { SelectedOshiProvider } from '@/contexts/selected-oshi-context';
import { initializeRevenueCat } from '@/lib/revenue-cat';

// デバッグ用: 最小構成テスト
const MINIMAL_TEST = false;
// デバッグ用: RevenueCat を無効化
const SKIP_REVENUECAT = true;

export const unstable_settings = {
  anchor: '(tabs)',
};

// カスタムダークテーマ
const customTheme = {
  ...DarkTheme,
  dark: true,
  colors: {
    ...DarkTheme.colors,
    primary: Colors.dark.primary,
    background: Colors.dark.background,
    card: Colors.dark.card,
    text: Colors.dark.text,
    border: Colors.dark.border,
    notification: Colors.dark.primary,
  },
};

function RootLayoutNav() {
  const { isLoading: isOnboardingLoading, hasCompletedOnboarding } = useOnboarding();
  const segments = useSegments();
  const navigationState = useRootNavigationState();
  const [isNavigationReady, setIsNavigationReady] = useState(false);

  // 認証は不要なので、オンボーディングの読み込みのみ待機
  const isLoading = isOnboardingLoading;

  useEffect(() => {
    if (navigationState?.key) {
      setIsNavigationReady(true);
    }
  }, [navigationState?.key]);

  useEffect(() => {
    if (!isNavigationReady || isLoading) return;

    const inOnboarding = segments[0] === 'onboarding';

    if (!hasCompletedOnboarding && !inOnboarding) {
      // オンボーディング未完了でオンボーディング画面以外にいる場合
      router.replace('/onboarding');
    } else if (hasCompletedOnboarding && inOnboarding) {
      // オンボーディング完了済みでオンボーディング画面にいる場合
      router.replace('/(tabs)');
    }
  }, [isNavigationReady, isLoading, hasCompletedOnboarding, segments]);

  // ローディング中（認証とオンボーディング）
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.dark.primary} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        animation: 'slide_from_right',
        animationDuration: 250,
        gestureEnabled: true,
        gestureDirection: 'horizontal',
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="onboarding"
        options={{
          headerShown: false,
          animation: 'fade',
          animationDuration: 300,
        }}
      />
      <Stack.Screen
        name="goal/create"
        options={{
          presentation: 'modal',
          headerShown: false,
          animation: 'slide_from_bottom',
          animationDuration: 300,
        }}
      />
      <Stack.Screen
        name="goal/record"
        options={{
          presentation: 'modal',
          headerShown: false,
          animation: 'slide_from_bottom',
          animationDuration: 300,
        }}
      />
      <Stack.Screen
        name="goal/[id]"
        options={{
          headerShown: false,
          animation: 'slide_from_right',
          animationDuration: 250,
        }}
      />
      <Stack.Screen
        name="oshi/create"
        options={{
          presentation: 'modal',
          headerShown: false,
          animation: 'slide_from_bottom',
          animationDuration: 300,
        }}
      />
      <Stack.Screen
        name="oshi/[id]"
        options={{
          headerShown: false,
          animation: 'slide_from_right',
          animationDuration: 250,
        }}
      />
      <Stack.Screen
        name="modal"
        options={{
          presentation: 'modal',
          title: 'Modal',
          animation: 'slide_from_bottom',
        }}
      />
      <Stack.Screen
        name="paywall"
        options={{
          presentation: 'modal',
          headerShown: false,
          animation: 'slide_from_bottom',
          animationDuration: 300,
        }}
      />
      <Stack.Screen
        name="theme"
        options={{
          presentation: 'modal',
          headerShown: false,
          animation: 'slide_from_bottom',
          animationDuration: 300,
        }}
      />
      <Stack.Screen
        name="privacy"
        options={{
          headerShown: false,
          animation: 'slide_from_right',
          animationDuration: 250,
        }}
      />
      <Stack.Screen
        name="faq"
        options={{
          headerShown: false,
          animation: 'slide_from_right',
          animationDuration: 250,
        }}
      />
      <Stack.Screen
        name="terms"
        options={{
          headerShown: false,
          animation: 'slide_from_right',
          animationDuration: 250,
        }}
      />
      <Stack.Screen
        name="privacy-policy"
        options={{
          headerShown: false,
          animation: 'slide_from_right',
          animationDuration: 250,
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const [isRevenueCatReady, setIsRevenueCatReady] = useState(false);

  // デバッグ: 最小構成テスト
  if (MINIMAL_TEST) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={{ color: '#FFFFFF', fontSize: 24, marginBottom: 10 }}>
          TestFlight テスト
        </Text>
        <Text style={{ color: '#AAAAAA', fontSize: 14 }}>
          アプリが起動しました
        </Text>
      </View>
    );
  }

  // Initialize RevenueCat on app start
  useEffect(() => {
    const init = async () => {
      try {
        // デバッグ: RevenueCat をスキップ
        if (SKIP_REVENUECAT) {
          setIsRevenueCatReady(true);
          return;
        }
        // Only initialize on native platforms
        if (Platform.OS !== 'web') {
          await initializeRevenueCat();
        }
      } catch (error) {
        console.error('[RootLayout] RevenueCat initialization failed:', error);
      } finally {
        setIsRevenueCatReady(true);
      }
    };

    init();
  }, []);

  // Wait for RevenueCat to initialize on native platforms
  if (!isRevenueCatReady && Platform.OS !== 'web') {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.dark.primary} />
      </View>
    );
  }

  // デバッグ: Provider を外してテスト
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={customTheme}>
        <View style={styles.loadingContainer}>
          <Text style={{ color: '#FFFFFF', fontSize: 20 }}>Provider なしテスト</Text>
          <Text style={{ color: '#AAAAAA', fontSize: 14, marginTop: 10 }}>GestureHandler + ThemeProvider のみ</Text>
        </View>
        <StatusBar style="light" />
      </ThemeProvider>
    </GestureHandlerRootView>
  );

  /* 元のコード - 後で戻す
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <OnboardingProvider>
          <SelectedOshiProvider>
            <AppThemeProvider>
              <ThemeProvider value={customTheme}>
                <RootLayoutNav />
                <StatusBar style="light" />
              </ThemeProvider>
            </AppThemeProvider>
          </SelectedOshiProvider>
        </OnboardingProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
  */
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.dark.background,
  },
});
