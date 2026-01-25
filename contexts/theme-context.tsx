import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// テーマカラーの定義
export const THEME_COLORS = {
  pink: '#FF6B9D',
  purple: '#A78BFA',
  blue: '#60A5FA',
  green: '#34D399',
  orange: '#FB923C',
  red: '#F87171',
  cyan: '#22D3D8',
  yellow: '#FACC15',
} as const;

export type ThemeColorId = keyof typeof THEME_COLORS;

const THEME_STORAGE_KEY = '@oshi_chokin_theme_color';

interface ThemeContextType {
  themeColorId: ThemeColorId;
  themeColor: string;
  setThemeColor: (colorId: ThemeColorId) => Promise<void>;
  isLoading: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const [themeColorId, setThemeColorId] = useState<ThemeColorId>('pink');
  const [isLoading, setIsLoading] = useState(true);

  // アプリ起動時に保存されたテーマを読み込む
  useEffect(() => {
    loadTheme();
  }, []);

  const loadTheme = async () => {
    try {
      const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme && savedTheme in THEME_COLORS) {
        setThemeColorId(savedTheme as ThemeColorId);
      }
    } catch (error) {
      console.error('Failed to load theme:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const setThemeColor = async (colorId: ThemeColorId) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, colorId);
      setThemeColorId(colorId);
    } catch (error) {
      console.error('Failed to save theme:', error);
      throw error;
    }
  };

  const themeColor = THEME_COLORS[themeColorId];

  return (
    <ThemeContext.Provider value={{ themeColorId, themeColor, setThemeColor, isLoading }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useThemeContext() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useThemeContext must be used within a ThemeProvider');
  }
  return context;
}

// primaryLight カラーを生成するユーティリティ
export function getPrimaryLight(color: string): string {
  return `${color}26`; // 15% opacity
}
