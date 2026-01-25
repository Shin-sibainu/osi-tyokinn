/**
 * テーマカラーを取得するカスタムフック
 * 動的なプライマリカラーをサポート
 */

import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeContext, getPrimaryLight } from '@/contexts/theme-context';

export function useThemeColors() {
  const colorScheme = useColorScheme() ?? 'dark';
  const baseColors = Colors[colorScheme];
  
  // テーマコンテキストからプライマリカラーを取得
  let themeColor: string;
  try {
    const { themeColor: contextThemeColor } = useThemeContext();
    themeColor = contextThemeColor;
  } catch {
    // ThemeProviderの外で使用された場合はデフォルトカラーを使用
    themeColor = baseColors.primary;
  }
  
  // プライマリカラーを動的に上書き
  return {
    ...baseColors,
    primary: themeColor,
    primaryLight: getPrimaryLight(themeColor),
    tint: themeColor,
    tabIconSelected: themeColor,
    chart1: themeColor,
  };
}

export type ThemeColors = ReturnType<typeof useThemeColors>;
