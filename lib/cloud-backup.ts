/**
 * クラウドバックアップ機能
 * 有料プランかつ認証済みユーザー向けのSupabaseバックアップ・復元
 */

import {
  LocalGoal,
  LocalOshi,
  LocalSavingsRecord,
} from "@/types/local-database";
import { localDb, settingsStorage } from "./local-storage";
import { supabase } from "./supabase";

// バックアップの状態
export type BackupStatus =
  | "idle"
  | "backing_up"
  | "restoring"
  | "success"
  | "error";

export interface BackupResult {
  success: boolean;
  message: string;
  timestamp?: string;
  stats?: {
    oshis: number;
    goals: number;
    savingsRecords: number;
  };
}

export interface BackupInfo {
  lastBackupAt: string | null;
  hasCloudData: boolean;
  cloudStats?: {
    oshis: number;
    goals: number;
    savingsRecords: number;
  };
}

/**
 * 認証済みユーザーIDを取得
 * @returns ユーザーID、未認証の場合はnull
 */
async function getAuthenticatedUserId(): Promise<string | null> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.user) {
      return null;
    }

    // 匿名ユーザーは除外
    if (session.user.is_anonymous) {
      return null;
    }

    return session.user.id;
  } catch {
    return null;
  }
}

/**
 * クラウドバックアップ機能
 */
export const cloudBackup = {
  /**
   * ローカルデータをSupabaseにバックアップ
   * 認証済みユーザーのみ利用可能
   */
  async backup(): Promise<BackupResult> {
    try {
      const userId = await getAuthenticatedUserId();

      if (!userId) {
        return {
          success: false,
          message:
            "バックアップするにはアカウント登録が必要です。設定からアカウントを登録してください。",
        };
      }

      // ローカルデータを取得
      const oshis = await localDb.oshi.getAll();
      const goals = await localDb.goal.getAll();
      const savingsRecords = await localDb.savingsRecord.getAll();

      // 既存のバックアップデータを削除（ユーザーIDで絞り込み）
      await (supabase as any)
        .from("backup_oshi")
        .delete()
        .eq("user_id", userId);
      await (supabase as any)
        .from("backup_goal")
        .delete()
        .eq("user_id", userId);
      await (supabase as any)
        .from("backup_savings_record")
        .delete()
        .eq("user_id", userId);

      // 推しをバックアップ
      if (oshis.length > 0) {
        const oshiData = oshis.map((oshi) => ({
          ...oshi,
          user_id: userId,
          // ローカル画像URLはそのまま保存（将来的にはクラウドストレージにアップロード）
        }));

        const { error: oshiError } = await (supabase as any)
          .from("backup_oshi")
          .insert(oshiData);

        if (oshiError)
          throw new Error(`推しのバックアップに失敗: ${oshiError.message}`);
      }

      // 目標をバックアップ
      if (goals.length > 0) {
        const goalData = goals.map((goal) => ({
          ...goal,
          user_id: userId,
        }));

        const { error: goalError } = await (supabase as any)
          .from("backup_goal")
          .insert(goalData);

        if (goalError)
          throw new Error(`目標のバックアップに失敗: ${goalError.message}`);
      }

      // 貯金記録をバックアップ
      if (savingsRecords.length > 0) {
        const recordData = savingsRecords.map((record) => ({
          ...record,
          user_id: userId,
        }));

        const { error: recordError } = await (supabase as any)
          .from("backup_savings_record")
          .insert(recordData);

        if (recordError)
          throw new Error(
            `貯金記録のバックアップに失敗: ${recordError.message}`
          );
      }

      // バックアップ日時を更新
      const timestamp = new Date().toISOString();
      await settingsStorage.update({ lastBackupAt: timestamp });

      return {
        success: true,
        message: "バックアップが完了しました",
        timestamp,
        stats: {
          oshis: oshis.length,
          goals: goals.length,
          savingsRecords: savingsRecords.length,
        },
      };
    } catch (error) {
      console.error("[CloudBackup] Backup error:", error);
      return {
        success: false,
        message:
          error instanceof Error ? error.message : "バックアップに失敗しました",
      };
    }
  },

  /**
   * Supabaseからデータを復元
   * 認証済みユーザーのみ利用可能
   */
  async restore(): Promise<BackupResult> {
    try {
      const userId = await getAuthenticatedUserId();

      if (!userId) {
        return {
          success: false,
          message:
            "データを復元するにはログインが必要です。設定からログインしてください。",
        };
      }

      // クラウドからデータを取得
      const { data: oshis, error: oshiError } = await (supabase as any)
        .from("backup_oshi")
        .select("*")
        .eq("user_id", userId);

      if (oshiError) throw new Error(`推しの取得に失敗: ${oshiError.message}`);

      const { data: goals, error: goalError } = await (supabase as any)
        .from("backup_goal")
        .select("*")
        .eq("user_id", userId);

      if (goalError) throw new Error(`目標の取得に失敗: ${goalError.message}`);

      const { data: records, error: recordError } = await (supabase as any)
        .from("backup_savings_record")
        .select("*")
        .eq("user_id", userId);

      if (recordError)
        throw new Error(`貯金記録の取得に失敗: ${recordError.message}`);

      // データが存在しない場合
      if (
        (!oshis || oshis.length === 0) &&
        (!goals || goals.length === 0) &&
        (!records || records.length === 0)
      ) {
        return {
          success: false,
          message: "バックアップデータが見つかりません",
        };
      }

      // ローカルデータをクリア
      await localDb.data.clearAll();

      // データを復元（user_idを除去）
      const localOshis: LocalOshi[] = (oshis || []).map((item: any) => {
        const { user_id, ...rest } = item;
        return rest as LocalOshi;
      });
      const localGoals: LocalGoal[] = (goals || []).map((item: any) => {
        const { user_id, ...rest } = item;
        return rest as LocalGoal;
      });
      const localRecords: LocalSavingsRecord[] = (records || []).map(
        (item: any) => {
          const { user_id, ...rest } = item;
          return rest as LocalSavingsRecord;
        }
      );

      await localDb.oshi.saveAll(localOshis);
      await localDb.goal.saveAll(localGoals);
      await localDb.savingsRecord.saveAll(localRecords);

      return {
        success: true,
        message: "データを復元しました",
        stats: {
          oshis: localOshis.length,
          goals: localGoals.length,
          savingsRecords: localRecords.length,
        },
      };
    } catch (error) {
      console.error("[CloudBackup] Restore error:", error);
      return {
        success: false,
        message: error instanceof Error ? error.message : "復元に失敗しました",
      };
    }
  },

  /**
   * バックアップ情報を取得
   */
  async getBackupInfo(): Promise<BackupInfo> {
    try {
      const settings = await settingsStorage.get();
      const userId = await getAuthenticatedUserId();

      // 未認証の場合はローカル設定のみ返す
      if (!userId) {
        return {
          lastBackupAt: settings.lastBackupAt,
          hasCloudData: false,
        };
      }

      // クラウドのデータ数を取得
      const [oshiCount, goalCount, recordCount] = await Promise.all([
        (supabase as any)
          .from("backup_oshi")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId),
        (supabase as any)
          .from("backup_goal")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId),
        (supabase as any)
          .from("backup_savings_record")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId),
      ]);

      const hasCloudData =
        (oshiCount.count || 0) > 0 ||
        (goalCount.count || 0) > 0 ||
        (recordCount.count || 0) > 0;

      return {
        lastBackupAt: settings.lastBackupAt,
        hasCloudData,
        cloudStats: hasCloudData
          ? {
              oshis: oshiCount.count || 0,
              goals: goalCount.count || 0,
              savingsRecords: recordCount.count || 0,
            }
          : undefined,
      };
    } catch (error) {
      console.error("[CloudBackup] Get info error:", error);
      return {
        lastBackupAt: null,
        hasCloudData: false,
      };
    }
  },

  /**
   * クラウドのバックアップデータを削除
   */
  async deleteCloudData(): Promise<BackupResult> {
    try {
      const userId = await getAuthenticatedUserId();

      if (!userId) {
        return {
          success: false,
          message: "データを削除するにはログインが必要です。",
        };
      }

      await Promise.all([
        (supabase as any).from("backup_oshi").delete().eq("user_id", userId),
        (supabase as any).from("backup_goal").delete().eq("user_id", userId),
        (supabase as any)
          .from("backup_savings_record")
          .delete()
          .eq("user_id", userId),
      ]);

      await settingsStorage.update({ lastBackupAt: null });

      return {
        success: true,
        message: "クラウドのバックアップデータを削除しました",
      };
    } catch (error) {
      console.error("[CloudBackup] Delete error:", error);
      return {
        success: false,
        message: error instanceof Error ? error.message : "削除に失敗しました",
      };
    }
  },

  /**
   * 認証状態を確認
   */
  async isAuthenticated(): Promise<boolean> {
    const userId = await getAuthenticatedUserId();
    return userId !== null;
  },
};

export default cloudBackup;
