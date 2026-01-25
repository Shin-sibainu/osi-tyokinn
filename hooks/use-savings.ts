/**
 * 貯金記録（SavingsRecord）データ管理用カスタムフック
 * ローカルストレージ（AsyncStorage）を使用
 */

import { useState, useEffect, useCallback } from 'react';
import { localDb } from '@/lib/local-storage';
import {
  LocalSavingsRecord,
  LocalSavingsRecordWithGoal,
} from '@/types/local-database';

// 既存コードとの互換性のためにエイリアスを提供
export type SavingsRecord = LocalSavingsRecord;
export type SavingsRecordWithGoal = LocalSavingsRecordWithGoal;

export function useSavingsRecords(goalId?: string, oshiId?: string | null) {
  const [records, setRecords] = useState<LocalSavingsRecordWithGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRecords = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      let data: LocalSavingsRecordWithGoal[];
      if (goalId) {
        data = await localDb.savingsRecord.getByGoalId(goalId);
      } else {
        data = await localDb.savingsRecord.getAllWithGoal();
      }

      // 推しIDでフィルタリング（goal.oshi_id で判定）
      if (oshiId) {
        data = data.filter((record) => record.goal?.oshi_id === oshiId);
      }

      setRecords(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : '貯金記録の取得に失敗しました'
      );
    } finally {
      setLoading(false);
    }
  }, [goalId, oshiId]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  return { records, loading, error, refetch: fetchRecords };
}

export function useRecentSavings(limit: number = 10) {
  const [records, setRecords] = useState<LocalSavingsRecordWithGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRecords = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await localDb.savingsRecord.getRecent(limit);
      setRecords(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : '貯金記録の取得に失敗しました'
      );
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  return { records, loading, error, refetch: fetchRecords };
}

// 統計情報
export function useSavingsStats() {
  const [stats, setStats] = useState({
    totalSaved: 0,
    totalGoals: 0,
    completedGoals: 0,
    activeGoals: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await localDb.stats.getStats();
      setStats(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : '統計情報の取得に失敗しました'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return { stats, loading, error, refetch: fetchStats };
}

export function useSavingsMutations() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deleteSavingsRecord = async (id: string): Promise<boolean> => {
    try {
      setLoading(true);
      setError(null);

      // localDb.savingsRecord.deleteは目標の金額も自動的に調整する
      const result = await localDb.savingsRecord.delete(id);
      return result;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : '貯金記録の削除に失敗しました'
      );
      return false;
    } finally {
      setLoading(false);
    }
  };

  return {
    deleteSavingsRecord,
    loading,
    error,
  };
}
