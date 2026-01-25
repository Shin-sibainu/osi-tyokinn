/**
 * 選択中の推しを管理するContext
 * アプリ全体で選択中の推しを同期するために使用
 */

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { localDb } from '@/lib/local-storage';
import { LocalOshi } from '@/types/local-database';

const SELECTED_OSHI_KEY = 'selected_oshi_id';
const SELECTED_GOAL_KEY = 'selected_goal_id';

interface SelectedOshiContextType {
  selectedOshiId: string | null;
  selectedOshi: LocalOshi | null;
  setSelectedOshiId: (id: string) => void;
  selectedGoalId: string | null;
  setSelectedGoalId: (id: string | null) => void;
  oshis: LocalOshi[];
  loading: boolean;
  refetchOshis: () => Promise<void>;
}

const SelectedOshiContext = createContext<SelectedOshiContextType | undefined>(undefined);

export function SelectedOshiProvider({ children }: { children: ReactNode }) {
  const [selectedOshiId, setSelectedOshiIdState] = useState<string | null>(null);
  const [selectedGoalId, setSelectedGoalIdState] = useState<string | null>(null);
  const [oshis, setOshis] = useState<LocalOshi[]>([]);
  const [loading, setLoading] = useState(true);
  const initialized = useRef(false);

  // 推し一覧を取得
  const fetchOshis = useCallback(async () => {
    try {
      const data = await localDb.oshi.getAll();
      setOshis(data);
      return data;
    } catch (error) {
      console.error('Failed to fetch oshis:', error);
      return [];
    }
  }, []);

  // 初期化（一度だけ実行）
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const initialize = async () => {
      try {
        const oshiList = await fetchOshis();
        const storedId = await AsyncStorage.getItem(SELECTED_OSHI_KEY);
        
        if (storedId && oshiList.find(o => o.id === storedId)) {
          setSelectedOshiIdState(storedId);
        } else if (oshiList.length > 0) {
          setSelectedOshiIdState(oshiList[0].id);
          await AsyncStorage.setItem(SELECTED_OSHI_KEY, oshiList[0].id);
        }
      } catch (error) {
        console.error('Failed to initialize selected oshi:', error);
      } finally {
        setLoading(false);
      }
    };
    
    initialize();
  }, [fetchOshis]);

  // 選択中の推しを計算（メモ化）
  const selectedOshi = React.useMemo(() => {
    if (oshis.length === 0) return null;
    if (selectedOshiId) {
      return oshis.find(o => o.id === selectedOshiId) || oshis[0];
    }
    return oshis[0];
  }, [selectedOshiId, oshis]);

  // 選択中の推しIDを変更
  const setSelectedOshiId = useCallback((id: string) => {
    setSelectedOshiIdState((prevId) => {
      // 推しが変わった場合のみ目標をリセット
      if (prevId !== id) {
        setSelectedGoalIdState(null);
        AsyncStorage.removeItem(SELECTED_GOAL_KEY).catch(err => {
          console.error('Failed to clear selected goal id:', err);
        });
      }
      return id;
    });
    AsyncStorage.setItem(SELECTED_OSHI_KEY, id).catch(err => {
      console.error('Failed to save selected oshi id:', err);
    });
  }, []);

  // 選択中の目標IDを変更
  const setSelectedGoalId = useCallback((id: string | null) => {
    setSelectedGoalIdState(id);
    if (id) {
      AsyncStorage.setItem(SELECTED_GOAL_KEY, id).catch(err => {
        console.error('Failed to save selected goal id:', err);
      });
    } else {
      AsyncStorage.removeItem(SELECTED_GOAL_KEY).catch(err => {
        console.error('Failed to clear selected goal id:', err);
      });
    }
  }, []);

  // 推し一覧を再取得
  const refetchOshis = useCallback(async () => {
    await fetchOshis();
  }, [fetchOshis]);

  return (
    <SelectedOshiContext.Provider
      value={{
        selectedOshiId,
        selectedOshi,
        setSelectedOshiId,
        selectedGoalId,
        setSelectedGoalId,
        oshis,
        loading,
        refetchOshis,
      }}
    >
      {children}
    </SelectedOshiContext.Provider>
  );
}

export function useSelectedOshiContext() {
  const context = useContext(SelectedOshiContext);
  if (context === undefined) {
    throw new Error('useSelectedOshiContext must be used within a SelectedOshiProvider');
  }
  return context;
}
