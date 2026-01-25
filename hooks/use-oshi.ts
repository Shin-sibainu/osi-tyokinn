/**
 * 推し（Oshi）データ管理用カスタムフック
 * ローカルストレージ（AsyncStorage）を使用
 */

import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { localDb } from '@/lib/local-storage';
import { localImageStorage } from '@/lib/local-image-storage';
import {
  LocalOshi,
  LocalOshiInsert,
  LocalOshiUpdate,
} from '@/types/local-database';

const SELECTED_OSHI_KEY = 'selected_oshi_id';

// 既存コードとの互換性のためにエイリアスを提供
export type Oshi = LocalOshi;
export type OshiInsert = LocalOshiInsert;
export type OshiUpdate = LocalOshiUpdate;

export function useOshis() {
  const [oshis, setOshis] = useState<LocalOshi[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOshis = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await localDb.oshi.getAll();
      setOshis(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '推しの取得に失敗しました');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOshis();
  }, [fetchOshis]);

  return { oshis, loading, error, refetch: fetchOshis };
}

export function useOshi(id: string | undefined) {
  const [oshi, setOshi] = useState<LocalOshi | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOshi = useCallback(async () => {
    if (!id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await localDb.oshi.getById(id);
      setOshi(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '推しの取得に失敗しました');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOshi();
  }, [fetchOshi]);

  return { oshi, loading, error, refetch: fetchOshi };
}

export function useOshiMutations() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createOshi = async (data: LocalOshiInsert): Promise<LocalOshi | null> => {
    try {
      setLoading(true);
      setError(null);

      // 画像がある場合はローカルに保存
      let imageUrl = data.image_url;
      if (imageUrl && !localImageStorage.isLocalImage(imageUrl)) {
        const savedImageUrl = await localImageStorage.save(imageUrl, 'oshi');
        imageUrl = savedImageUrl;
      }

      const newOshi = await localDb.oshi.create({
        ...data,
        image_url: imageUrl,
      });

      return newOshi;
    } catch (err) {
      setError(err instanceof Error ? err.message : '推しの登録に失敗しました');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const updateOshi = async (
    id: string,
    data: LocalOshiUpdate
  ): Promise<LocalOshi | null> => {
    try {
      setLoading(true);
      setError(null);

      // 更新データを構築（image_urlは明示的に渡された場合のみ含める）
      const updateData: LocalOshiUpdate = { ...data };

      // 画像が明示的に変更された場合のみ処理
      if ('image_url' in data) {
        let imageUrl = data.image_url;

        // 古い画像を削除
        const oldOshi = await localDb.oshi.getById(id);
        if (oldOshi?.image_url && oldOshi.image_url !== imageUrl) {
          await localImageStorage.delete(oldOshi.image_url);
        }

        // 新しい画像をローカルに保存
        if (imageUrl && !localImageStorage.isLocalImage(imageUrl)) {
          const savedImageUrl = await localImageStorage.save(imageUrl, 'oshi');
          imageUrl = savedImageUrl;
        }

        updateData.image_url = imageUrl;
      } else {
        // image_urlが渡されていない場合は更新データから除外
        delete updateData.image_url;
      }

      const updatedOshi = await localDb.oshi.update(id, updateData);

      return updatedOshi;
    } catch (err) {
      setError(err instanceof Error ? err.message : '推しの更新に失敗しました');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const deleteOshi = async (id: string): Promise<boolean> => {
    try {
      setLoading(true);
      setError(null);

      // 画像を削除
      const oshi = await localDb.oshi.getById(id);
      if (oshi?.image_url) {
        await localImageStorage.delete(oshi.image_url);
      }

      const result = await localDb.oshi.delete(id);
      return result;
    } catch (err) {
      setError(err instanceof Error ? err.message : '推しの削除に失敗しました');
      return false;
    } finally {
      setLoading(false);
    }
  };

  return {
    createOshi,
    updateOshi,
    deleteOshi,
    loading,
    error,
  };
}

/**
 * 選択中の推しを管理するフック
 * アプリ全体で選択中の推しを同期するために使用
 */
export function useSelectedOshi() {
  const [selectedOshiId, setSelectedOshiIdState] = useState<string | null>(null);
  const [selectedOshi, setSelectedOshi] = useState<LocalOshi | null>(null);
  const [loading, setLoading] = useState(true);
  const { oshis, refetch: refetchOshis } = useOshis();

  // 選択中の推しIDを読み込み
  useEffect(() => {
    const loadSelectedOshiId = async () => {
      try {
        const storedId = await AsyncStorage.getItem(SELECTED_OSHI_KEY);
        if (storedId) {
          setSelectedOshiIdState(storedId);
        }
      } catch (error) {
        console.error('Failed to load selected oshi id:', error);
      } finally {
        setLoading(false);
      }
    };
    loadSelectedOshiId();
  }, []);

  // 選択中の推しIDが変更されたとき、または推し一覧が変更されたときに推し情報を更新
  useEffect(() => {
    if (oshis.length === 0) {
      setSelectedOshi(null);
      return;
    }

    // 選択中の推しを探す
    let found = selectedOshiId ? oshis.find(o => o.id === selectedOshiId) : null;
    
    // 見つからない場合は最初の推しを選択
    if (!found) {
      found = oshis[0];
      // 保存も更新
      setSelectedOshiId(found.id);
    }
    
    setSelectedOshi(found);
  }, [selectedOshiId, oshis]);

  // 選択中の推しIDを変更
  const setSelectedOshiId = useCallback(async (id: string) => {
    try {
      await AsyncStorage.setItem(SELECTED_OSHI_KEY, id);
      setSelectedOshiIdState(id);
    } catch (error) {
      console.error('Failed to save selected oshi id:', error);
    }
  }, []);

  return {
    selectedOshiId,
    selectedOshi,
    setSelectedOshiId,
    loading,
    oshis,
    refetchOshis,
  };
}
