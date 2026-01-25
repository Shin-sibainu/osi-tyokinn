/**
 * ローカルストレージ管理
 * AsyncStorageを使用した完全ローカルのデータ管理
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  LocalOshi,
  LocalOshiInsert,
  LocalOshiUpdate,
  LocalGoal,
  LocalGoalInsert,
  LocalGoalUpdate,
  LocalGoalWithOshi,
  LocalSavingsRecord,
  LocalSavingsRecordInsert,
  LocalSavingsRecordWithGoal,
  LocalAppSettings,
  STORAGE_KEYS,
} from '@/types/local-database';

// ========================================
// ユーティリティ関数
// ========================================

/**
 * UUID v4を生成
 */
function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * 現在のISO日時を取得
 */
function getCurrentTimestamp(): string {
  return new Date().toISOString();
}

// ========================================
// Oshi（推し）操作
// ========================================

export const oshiStorage = {
  /**
   * 全ての推しを取得
   */
  async getAll(): Promise<LocalOshi[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.OSHIS);
      if (!data) return [];
      const oshis: LocalOshi[] = JSON.parse(data);
      // created_at降順でソート
      return oshis.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    } catch (error) {
      console.error('[LocalStorage] Error getting oshis:', error);
      return [];
    }
  },

  /**
   * IDで推しを取得
   */
  async getById(id: string): Promise<LocalOshi | null> {
    try {
      const oshis = await this.getAll();
      return oshis.find((o) => o.id === id) || null;
    } catch (error) {
      console.error('[LocalStorage] Error getting oshi by id:', error);
      return null;
    }
  },

  /**
   * 推しを作成
   */
  async create(data: LocalOshiInsert): Promise<LocalOshi> {
    try {
      const oshis = await this.getAll();
      const now = getCurrentTimestamp();
      const newOshi: LocalOshi = {
        ...data,
        id: generateUUID(),
        created_at: now,
        updated_at: now,
      };
      oshis.push(newOshi);
      await AsyncStorage.setItem(STORAGE_KEYS.OSHIS, JSON.stringify(oshis));
      return newOshi;
    } catch (error) {
      console.error('[LocalStorage] Error creating oshi:', error);
      throw error;
    }
  },

  /**
   * 推しを更新
   */
  async update(id: string, data: LocalOshiUpdate): Promise<LocalOshi | null> {
    try {
      const oshis = await this.getAll();
      const index = oshis.findIndex((o) => o.id === id);
      if (index === -1) return null;

      const updatedOshi: LocalOshi = {
        ...oshis[index],
        ...data,
        updated_at: getCurrentTimestamp(),
      };
      oshis[index] = updatedOshi;
      await AsyncStorage.setItem(STORAGE_KEYS.OSHIS, JSON.stringify(oshis));
      return updatedOshi;
    } catch (error) {
      console.error('[LocalStorage] Error updating oshi:', error);
      throw error;
    }
  },

  /**
   * 推しを削除
   */
  async delete(id: string): Promise<boolean> {
    try {
      const oshis = await this.getAll();
      const filtered = oshis.filter((o) => o.id !== id);
      if (filtered.length === oshis.length) return false;
      await AsyncStorage.setItem(STORAGE_KEYS.OSHIS, JSON.stringify(filtered));
      return true;
    } catch (error) {
      console.error('[LocalStorage] Error deleting oshi:', error);
      throw error;
    }
  },

  /**
   * 全ての推しを保存（バルク操作用）
   */
  async saveAll(oshis: LocalOshi[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.OSHIS, JSON.stringify(oshis));
    } catch (error) {
      console.error('[LocalStorage] Error saving all oshis:', error);
      throw error;
    }
  },
};

// ========================================
// Goal（目標）操作
// ========================================

export const goalStorage = {
  /**
   * 全ての目標を取得
   */
  async getAll(): Promise<LocalGoal[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.GOALS);
      if (!data) return [];
      const goals: LocalGoal[] = JSON.parse(data);
      // created_at降順でソート
      return goals.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    } catch (error) {
      console.error('[LocalStorage] Error getting goals:', error);
      return [];
    }
  },

  /**
   * 推し情報を含む全ての目標を取得
   */
  async getAllWithOshi(): Promise<LocalGoalWithOshi[]> {
    try {
      const goals = await this.getAll();
      const oshis = await oshiStorage.getAll();

      return goals.map((goal) => ({
        ...goal,
        oshi: goal.oshi_id ? oshis.find((o) => o.id === goal.oshi_id) || null : null,
      }));
    } catch (error) {
      console.error('[LocalStorage] Error getting goals with oshi:', error);
      return [];
    }
  },

  /**
   * 推しIDで目標を取得
   */
  async getByOshiId(oshiId: string): Promise<LocalGoalWithOshi[]> {
    try {
      const goalsWithOshi = await this.getAllWithOshi();
      return goalsWithOshi.filter((g) => g.oshi_id === oshiId);
    } catch (error) {
      console.error('[LocalStorage] Error getting goals by oshi id:', error);
      return [];
    }
  },

  /**
   * アクティブな目標のみ取得
   */
  async getActive(): Promise<LocalGoalWithOshi[]> {
    try {
      const goalsWithOshi = await this.getAllWithOshi();
      return goalsWithOshi.filter((g) => g.status === 'active');
    } catch (error) {
      console.error('[LocalStorage] Error getting active goals:', error);
      return [];
    }
  },

  /**
   * IDで目標を取得
   */
  async getById(id: string): Promise<LocalGoal | null> {
    try {
      const goals = await this.getAll();
      return goals.find((g) => g.id === id) || null;
    } catch (error) {
      console.error('[LocalStorage] Error getting goal by id:', error);
      return null;
    }
  },

  /**
   * IDで目標を取得（推し情報付き）
   */
  async getByIdWithOshi(id: string): Promise<LocalGoalWithOshi | null> {
    try {
      const goal = await this.getById(id);
      if (!goal) return null;

      const oshi = goal.oshi_id ? await oshiStorage.getById(goal.oshi_id) : null;
      return { ...goal, oshi };
    } catch (error) {
      console.error('[LocalStorage] Error getting goal with oshi by id:', error);
      return null;
    }
  },

  /**
   * 目標を作成
   */
  async create(data: LocalGoalInsert): Promise<LocalGoal> {
    try {
      const goals = await this.getAll();
      const now = getCurrentTimestamp();
      const newGoal: LocalGoal = {
        ...data,
        id: generateUUID(),
        current_amount: 0,
        created_at: now,
        updated_at: now,
      };
      goals.push(newGoal);
      await AsyncStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(goals));
      return newGoal;
    } catch (error) {
      console.error('[LocalStorage] Error creating goal:', error);
      throw error;
    }
  },

  /**
   * 目標を更新
   */
  async update(id: string, data: LocalGoalUpdate): Promise<LocalGoal | null> {
    try {
      const goals = await this.getAll();
      const index = goals.findIndex((g) => g.id === id);
      if (index === -1) return null;

      const updatedGoal: LocalGoal = {
        ...goals[index],
        ...data,
        updated_at: getCurrentTimestamp(),
      };
      goals[index] = updatedGoal;
      await AsyncStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(goals));
      return updatedGoal;
    } catch (error) {
      console.error('[LocalStorage] Error updating goal:', error);
      throw error;
    }
  },

  /**
   * 目標の金額を直接更新（貯金追加時に使用）
   * ※ステータスは自動で変更しない（ユーザーが任意に新しい目標を作成できるようにするため）
   */
  async updateAmount(id: string, newAmount: number): Promise<LocalGoal | null> {
    try {
      const goal = await this.getById(id);
      if (!goal) return null;

      // ステータスは変更せず、金額のみ更新
      return this.update(id, { current_amount: newAmount } as LocalGoalUpdate);
    } catch (error) {
      console.error('[LocalStorage] Error updating goal amount:', error);
      throw error;
    }
  },

  /**
   * 目標を削除
   */
  async delete(id: string): Promise<boolean> {
    try {
      const goals = await this.getAll();
      const filtered = goals.filter((g) => g.id !== id);
      if (filtered.length === goals.length) return false;
      await AsyncStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(filtered));
      return true;
    } catch (error) {
      console.error('[LocalStorage] Error deleting goal:', error);
      throw error;
    }
  },

  /**
   * 目標を完了にする
   */
  async complete(id: string): Promise<LocalGoal | null> {
    return this.update(id, { status: 'completed' });
  },

  /**
   * 目標をキャンセルにする
   */
  async cancel(id: string): Promise<LocalGoal | null> {
    return this.update(id, { status: 'cancelled' });
  },

  /**
   * 全ての目標を保存（バルク操作用）
   */
  async saveAll(goals: LocalGoal[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(goals));
    } catch (error) {
      console.error('[LocalStorage] Error saving all goals:', error);
      throw error;
    }
  },
};

// ========================================
// SavingsRecord（貯金記録）操作
// ========================================

export const savingsRecordStorage = {
  /**
   * 全ての貯金記録を取得
   */
  async getAll(): Promise<LocalSavingsRecord[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.SAVINGS_RECORDS);
      if (!data) return [];
      const records: LocalSavingsRecord[] = JSON.parse(data);
      // created_at降順でソート
      return records.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    } catch (error) {
      console.error('[LocalStorage] Error getting savings records:', error);
      return [];
    }
  },

  /**
   * 目標情報を含む全ての貯金記録を取得
   */
  async getAllWithGoal(): Promise<LocalSavingsRecordWithGoal[]> {
    try {
      const records = await this.getAll();
      const goals = await goalStorage.getAll();

      return records.map((record) => ({
        ...record,
        goal: record.goal_id ? goals.find((g) => g.id === record.goal_id) || null : null,
      }));
    } catch (error) {
      console.error('[LocalStorage] Error getting records with goal:', error);
      return [];
    }
  },

  /**
   * 目標IDで貯金記録を取得
   */
  async getByGoalId(goalId: string): Promise<LocalSavingsRecordWithGoal[]> {
    try {
      const recordsWithGoal = await this.getAllWithGoal();
      return recordsWithGoal.filter((r) => r.goal_id === goalId);
    } catch (error) {
      console.error('[LocalStorage] Error getting records by goal id:', error);
      return [];
    }
  },

  /**
   * 最近の貯金記録を取得
   */
  async getRecent(limit: number = 10): Promise<LocalSavingsRecordWithGoal[]> {
    try {
      const recordsWithGoal = await this.getAllWithGoal();
      return recordsWithGoal.slice(0, limit);
    } catch (error) {
      console.error('[LocalStorage] Error getting recent records:', error);
      return [];
    }
  },

  /**
   * IDで貯金記録を取得
   */
  async getById(id: string): Promise<LocalSavingsRecord | null> {
    try {
      const records = await this.getAll();
      return records.find((r) => r.id === id) || null;
    } catch (error) {
      console.error('[LocalStorage] Error getting record by id:', error);
      return null;
    }
  },

  /**
   * 貯金記録を作成（目標の金額も自動更新）
   */
  async create(data: LocalSavingsRecordInsert): Promise<LocalSavingsRecord> {
    try {
      const records = await this.getAll();
      const newRecord: LocalSavingsRecord = {
        ...data,
        id: generateUUID(),
        created_at: getCurrentTimestamp(),
      };
      records.push(newRecord);
      await AsyncStorage.setItem(STORAGE_KEYS.SAVINGS_RECORDS, JSON.stringify(records));

      // 目標の金額を更新
      if (data.goal_id) {
        const goal = await goalStorage.getById(data.goal_id);
        if (goal) {
          const newAmount = (goal.current_amount || 0) + data.amount;
          await goalStorage.updateAmount(data.goal_id, newAmount);
        }
      }

      return newRecord;
    } catch (error) {
      console.error('[LocalStorage] Error creating savings record:', error);
      throw error;
    }
  },

  /**
   * 貯金記録を削除（目標の金額も自動更新）
   */
  async delete(id: string): Promise<boolean> {
    try {
      const record = await this.getById(id);
      if (!record) return false;

      const records = await this.getAll();
      const filtered = records.filter((r) => r.id !== id);
      await AsyncStorage.setItem(STORAGE_KEYS.SAVINGS_RECORDS, JSON.stringify(filtered));

      // 目標の金額を更新
      if (record.goal_id) {
        const goal = await goalStorage.getById(record.goal_id);
        if (goal) {
          const newAmount = Math.max(0, (goal.current_amount || 0) - record.amount);
          await goalStorage.update(record.goal_id, {
            current_amount: newAmount,
            status: 'active',
          } as LocalGoalUpdate);
        }
      }

      return true;
    } catch (error) {
      console.error('[LocalStorage] Error deleting savings record:', error);
      throw error;
    }
  },

  /**
   * 全ての貯金記録を保存（バルク操作用）
   */
  async saveAll(records: LocalSavingsRecord[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.SAVINGS_RECORDS, JSON.stringify(records));
    } catch (error) {
      console.error('[LocalStorage] Error saving all records:', error);
      throw error;
    }
  },
};

// ========================================
// 統計情報
// ========================================

export const statsStorage = {
  /**
   * 統計情報を取得
   */
  async getStats(): Promise<{
    totalSaved: number;
    totalGoals: number;
    completedGoals: number;
    activeGoals: number;
  }> {
    try {
      const records = await savingsRecordStorage.getAll();
      const goals = await goalStorage.getAll();

      const totalSaved = records.reduce((sum, r) => sum + r.amount, 0);
      const totalGoals = goals.length;
      const completedGoals = goals.filter((g) => g.status === 'completed').length;
      const activeGoals = goals.filter((g) => g.status === 'active').length;

      return {
        totalSaved,
        totalGoals,
        completedGoals,
        activeGoals,
      };
    } catch (error) {
      console.error('[LocalStorage] Error getting stats:', error);
      return {
        totalSaved: 0,
        totalGoals: 0,
        completedGoals: 0,
        activeGoals: 0,
      };
    }
  },
};

// ========================================
// アプリ設定
// ========================================

export const settingsStorage = {
  /**
   * 設定を取得
   */
  async get(): Promise<LocalAppSettings> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.APP_SETTINGS);
      if (!data) {
        return {
          theme: 'system',
          hasCompletedOnboarding: false,
          lastBackupAt: null,
        };
      }
      return JSON.parse(data);
    } catch (error) {
      console.error('[LocalStorage] Error getting settings:', error);
      return {
        theme: 'system',
        hasCompletedOnboarding: false,
        lastBackupAt: null,
      };
    }
  },

  /**
   * 設定を更新
   */
  async update(data: Partial<LocalAppSettings>): Promise<LocalAppSettings> {
    try {
      const current = await this.get();
      const updated = { ...current, ...data };
      await AsyncStorage.setItem(STORAGE_KEYS.APP_SETTINGS, JSON.stringify(updated));
      return updated;
    } catch (error) {
      console.error('[LocalStorage] Error updating settings:', error);
      throw error;
    }
  },
};

// ========================================
// データ管理（バックアップ・リストア用）
// ========================================

export const dataManagement = {
  /**
   * 全データをエクスポート
   */
  async exportAll(): Promise<{
    oshis: LocalOshi[];
    goals: LocalGoal[];
    savingsRecords: LocalSavingsRecord[];
    settings: LocalAppSettings;
    exportedAt: string;
  }> {
    try {
      const oshis = await oshiStorage.getAll();
      const goals = await goalStorage.getAll();
      const savingsRecords = await savingsRecordStorage.getAll();
      const settings = await settingsStorage.get();

      return {
        oshis,
        goals,
        savingsRecords,
        settings,
        exportedAt: getCurrentTimestamp(),
      };
    } catch (error) {
      console.error('[LocalStorage] Error exporting data:', error);
      throw error;
    }
  },

  /**
   * 全データをインポート（既存データを上書き）
   */
  async importAll(data: {
    oshis: LocalOshi[];
    goals: LocalGoal[];
    savingsRecords: LocalSavingsRecord[];
    settings?: LocalAppSettings;
  }): Promise<void> {
    try {
      await oshiStorage.saveAll(data.oshis);
      await goalStorage.saveAll(data.goals);
      await savingsRecordStorage.saveAll(data.savingsRecords);
      if (data.settings) {
        await settingsStorage.update(data.settings);
      }
    } catch (error) {
      console.error('[LocalStorage] Error importing data:', error);
      throw error;
    }
  },

  /**
   * 全データをクリア
   */
  async clearAll(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.OSHIS,
        STORAGE_KEYS.GOALS,
        STORAGE_KEYS.SAVINGS_RECORDS,
        STORAGE_KEYS.APP_SETTINGS,
      ]);
    } catch (error) {
      console.error('[LocalStorage] Error clearing data:', error);
      throw error;
    }
  },
};

// デフォルトエクスポート
export const localDb = {
  oshi: oshiStorage,
  goal: goalStorage,
  savingsRecord: savingsRecordStorage,
  stats: statsStorage,
  settings: settingsStorage,
  data: dataManagement,
};

export default localDb;
