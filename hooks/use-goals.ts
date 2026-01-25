/**
 * 貯金目標（Goal）データ管理用カスタムフック
 * ローカルストレージ（AsyncStorage）を使用
 */

import { useState, useEffect, useCallback } from 'react';
import { localDb } from '@/lib/local-storage';
import {
  LocalGoal,
  LocalGoalInsert,
  LocalGoalUpdate,
  LocalGoalWithOshi,
} from '@/types/local-database';

// 既存コードとの互換性のためにエイリアスを提供
export type Goal = LocalGoal;
export type GoalInsert = LocalGoalInsert;
export type GoalUpdate = LocalGoalUpdate;
export type GoalWithOshi = LocalGoalWithOshi;

export function useGoals(oshiId?: string) {
  const [goals, setGoals] = useState<LocalGoalWithOshi[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchGoals = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      let data: LocalGoalWithOshi[];
      if (oshiId) {
        data = await localDb.goal.getByOshiId(oshiId);
      } else {
        data = await localDb.goal.getAllWithOshi();
      }

      setGoals(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '目標の取得に失敗しました');
    } finally {
      setLoading(false);
    }
  }, [oshiId]);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  return { goals, loading, error, refetch: fetchGoals };
}

export function useActiveGoals(oshiId?: string | null) {
  const [goals, setGoals] = useState<LocalGoalWithOshi[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchGoals = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      let data = await localDb.goal.getActive();
      
      // 推しIDが指定されている場合はフィルタリング
      if (oshiId) {
        data = data.filter((g) => g.oshi_id === oshiId);
      }
      
      setGoals(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '目標の取得に失敗しました');
    } finally {
      setLoading(false);
    }
  }, [oshiId]);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  return { goals, loading, error, refetch: fetchGoals };
}

export function useGoal(id: string | undefined) {
  const [goal, setGoal] = useState<LocalGoalWithOshi | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchGoal = useCallback(async () => {
    if (!id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await localDb.goal.getByIdWithOshi(id);
      setGoal(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '目標の取得に失敗しました');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchGoal();
  }, [fetchGoal]);

  return { goal, loading, error, refetch: fetchGoal };
}

export function useGoalMutations() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createGoal = async (data: LocalGoalInsert): Promise<LocalGoal | null> => {
    try {
      setLoading(true);
      setError(null);

      const newGoal = await localDb.goal.create(data);
      return newGoal;
    } catch (err) {
      setError(err instanceof Error ? err.message : '目標の作成に失敗しました');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const updateGoal = async (
    id: string,
    data: LocalGoalUpdate
  ): Promise<LocalGoal | null> => {
    try {
      setLoading(true);
      setError(null);

      const updatedGoal = await localDb.goal.update(id, data);
      return updatedGoal;
    } catch (err) {
      setError(err instanceof Error ? err.message : '目標の更新に失敗しました');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const deleteGoal = async (id: string): Promise<boolean> => {
    try {
      setLoading(true);
      setError(null);

      const result = await localDb.goal.delete(id);
      return result;
    } catch (err) {
      setError(err instanceof Error ? err.message : '目標の削除に失敗しました');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const completeGoal = async (id: string): Promise<LocalGoal | null> => {
    return updateGoal(id, { status: 'completed' });
  };

  const cancelGoal = async (id: string): Promise<LocalGoal | null> => {
    return updateGoal(id, { status: 'cancelled' });
  };

  // 貯金額を追加して目標のcurrent_amountを更新
  const addSavings = async (
    goalId: string,
    amount: number,
    memo?: string,
    categoryId?: string
  ): Promise<boolean> => {
    try {
      setLoading(true);
      setError(null);

      // 貯金記録を追加（localDb.savingsRecord.createが目標の金額も自動更新する）
      await localDb.savingsRecord.create({
        goal_id: goalId,
        amount,
        memo: memo || null,
        category_id: categoryId || null,
      });

      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : '貯金の追加に失敗しました');
      return false;
    } finally {
      setLoading(false);
    }
  };

  return {
    createGoal,
    updateGoal,
    deleteGoal,
    completeGoal,
    cancelGoal,
    addSavings,
    loading,
    error,
  };
}
