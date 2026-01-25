/**
 * クラウドバックアップ用カスタムフック
 * 有料プランユーザー向けのバックアップ・復元機能
 */

import { useState, useEffect, useCallback } from 'react';
import { cloudBackup, BackupInfo, BackupResult, BackupStatus } from '@/lib/cloud-backup';

export function useBackup() {
  const [status, setStatus] = useState<BackupStatus>('idle');
  const [info, setInfo] = useState<BackupInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // バックアップ情報を取得
  const fetchInfo = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const backupInfo = await cloudBackup.getBackupInfo();
      setInfo(backupInfo);
    } catch (err) {
      setError(err instanceof Error ? err.message : '情報の取得に失敗しました');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInfo();
  }, [fetchInfo]);

  // バックアップを実行
  const backup = async (): Promise<BackupResult> => {
    try {
      setStatus('backing_up');
      setError(null);
      const result = await cloudBackup.backup();
      if (result.success) {
        setStatus('success');
        await fetchInfo(); // 情報を更新
      } else {
        setStatus('error');
        setError(result.message);
      }
      return result;
    } catch (err) {
      setStatus('error');
      const message = err instanceof Error ? err.message : 'バックアップに失敗しました';
      setError(message);
      return { success: false, message };
    }
  };

  // 復元を実行
  const restore = async (): Promise<BackupResult> => {
    try {
      setStatus('restoring');
      setError(null);
      const result = await cloudBackup.restore();
      if (result.success) {
        setStatus('success');
        await fetchInfo(); // 情報を更新
      } else {
        setStatus('error');
        setError(result.message);
      }
      return result;
    } catch (err) {
      setStatus('error');
      const message = err instanceof Error ? err.message : '復元に失敗しました';
      setError(message);
      return { success: false, message };
    }
  };

  // クラウドデータを削除
  const deleteCloudData = async (): Promise<BackupResult> => {
    try {
      setStatus('backing_up');
      setError(null);
      const result = await cloudBackup.deleteCloudData();
      if (result.success) {
        setStatus('success');
        await fetchInfo(); // 情報を更新
      } else {
        setStatus('error');
        setError(result.message);
      }
      return result;
    } catch (err) {
      setStatus('error');
      const message = err instanceof Error ? err.message : '削除に失敗しました';
      setError(message);
      return { success: false, message };
    }
  };

  // ステータスをリセット
  const resetStatus = () => {
    setStatus('idle');
    setError(null);
  };

  return {
    status,
    info,
    loading,
    error,
    backup,
    restore,
    deleteCloudData,
    refetch: fetchInfo,
    resetStatus,
  };
}
