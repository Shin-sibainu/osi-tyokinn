/**
 * ローカル画像ストレージ
 * expo-file-systemを使用した画像のローカル保存
 */

import * as FileSystem from 'expo-file-system/legacy';

// 画像保存先のディレクトリ
const IMAGE_DIRECTORY = `${FileSystem.documentDirectory}images/`;

// サブフォルダ
const FOLDERS = {
  OSHI: 'oshi/',
  GOAL: 'goal/',
} as const;

/**
 * ディレクトリが存在するか確認し、なければ作成
 */
async function ensureDirectoryExists(path: string): Promise<void> {
  const info = await FileSystem.getInfoAsync(path);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(path, { intermediates: true });
  }
}

/**
 * ファイル名を生成（タイムスタンプ + ランダム文字列）
 */
function generateFileName(): string {
  const timestamp = Date.now();
  const randomStr = Math.random().toString(36).substring(7);
  return `${timestamp}-${randomStr}.jpg`;
}

/**
 * URIからファイル拡張子を取得
 */
function getFileExtension(uri: string): string {
  const match = uri.match(/\.([^.]+)$/);
  return match ? match[1].toLowerCase() : 'jpg';
}

export const localImageStorage = {
  /**
   * 画像をローカルに保存
   * @param uri 元画像のURI（カメラロールなど）
   * @param folder 保存先フォルダ（'oshi' or 'goal'）
   * @returns 保存された画像のローカルURI、失敗時はnull
   */
  async save(
    uri: string,
    folder: 'oshi' | 'goal' = 'oshi'
  ): Promise<string | null> {
    try {
      // ディレクトリの存在確認・作成
      const folderPath = `${IMAGE_DIRECTORY}${FOLDERS[folder.toUpperCase() as keyof typeof FOLDERS]}`;
      await ensureDirectoryExists(folderPath);

      // ファイル名を生成
      const extension = getFileExtension(uri);
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${extension}`;
      const destinationUri = `${folderPath}${fileName}`;

      // ファイルをコピー
      await FileSystem.copyAsync({
        from: uri,
        to: destinationUri,
      });

      console.log('[LocalImageStorage] Image saved:', destinationUri);
      return destinationUri;
    } catch (error) {
      console.error('[LocalImageStorage] Error saving image:', error);
      return null;
    }
  },

  /**
   * 画像を削除
   * @param uri ローカル画像のURI
   * @returns 成功時true、失敗時false
   */
  async delete(uri: string | null): Promise<boolean> {
    if (!uri) return false;

    try {
      // ローカル画像かどうかチェック
      if (!this.isLocalImage(uri)) {
        console.log('[LocalImageStorage] Not a local image, skipping delete');
        return false;
      }

      const info = await FileSystem.getInfoAsync(uri);
      if (!info.exists) {
        console.log('[LocalImageStorage] Image does not exist:', uri);
        return false;
      }

      await FileSystem.deleteAsync(uri);
      console.log('[LocalImageStorage] Image deleted:', uri);
      return true;
    } catch (error) {
      console.error('[LocalImageStorage] Error deleting image:', error);
      return false;
    }
  },

  /**
   * URIがローカル保存された画像かどうかを判定
   */
  isLocalImage(uri: string | null): boolean {
    if (!uri) return false;
    return uri.startsWith(FileSystem.documentDirectory || '');
  },

  /**
   * 画像が存在するか確認
   */
  async exists(uri: string | null): Promise<boolean> {
    if (!uri) return false;

    try {
      const info = await FileSystem.getInfoAsync(uri);
      return info.exists;
    } catch {
      return false;
    }
  },

  /**
   * 画像ディレクトリの合計サイズを取得（バイト単位）
   */
  async getTotalSize(): Promise<number> {
    try {
      await ensureDirectoryExists(IMAGE_DIRECTORY);
      
      let totalSize = 0;
      
      // 各サブフォルダをスキャン
      for (const folder of Object.values(FOLDERS)) {
        const folderPath = `${IMAGE_DIRECTORY}${folder}`;
        const folderInfo = await FileSystem.getInfoAsync(folderPath);
        
        if (folderInfo.exists) {
          const files = await FileSystem.readDirectoryAsync(folderPath);
          for (const file of files) {
            const fileInfo = await FileSystem.getInfoAsync(`${folderPath}${file}`);
            if (fileInfo.exists && 'size' in fileInfo) {
              totalSize += fileInfo.size || 0;
            }
          }
        }
      }
      
      return totalSize;
    } catch (error) {
      console.error('[LocalImageStorage] Error getting total size:', error);
      return 0;
    }
  },

  /**
   * 全ての画像を削除
   */
  async clearAll(): Promise<void> {
    try {
      const info = await FileSystem.getInfoAsync(IMAGE_DIRECTORY);
      if (info.exists) {
        await FileSystem.deleteAsync(IMAGE_DIRECTORY, { idempotent: true });
      }
      console.log('[LocalImageStorage] All images cleared');
    } catch (error) {
      console.error('[LocalImageStorage] Error clearing images:', error);
      throw error;
    }
  },

  /**
   * 画像ディレクトリの情報を取得
   */
  async getInfo(): Promise<{
    totalSize: number;
    totalSizeFormatted: string;
    oshiCount: number;
    goalCount: number;
  }> {
    try {
      await ensureDirectoryExists(IMAGE_DIRECTORY);
      
      let totalSize = 0;
      let oshiCount = 0;
      let goalCount = 0;
      
      // 推し画像フォルダ
      const oshiFolderPath = `${IMAGE_DIRECTORY}${FOLDERS.OSHI}`;
      const oshiFolderInfo = await FileSystem.getInfoAsync(oshiFolderPath);
      if (oshiFolderInfo.exists) {
        const oshiFiles = await FileSystem.readDirectoryAsync(oshiFolderPath);
        oshiCount = oshiFiles.length;
        for (const file of oshiFiles) {
          const fileInfo = await FileSystem.getInfoAsync(`${oshiFolderPath}${file}`);
          if (fileInfo.exists && 'size' in fileInfo) {
            totalSize += fileInfo.size || 0;
          }
        }
      }
      
      // 目標画像フォルダ
      const goalFolderPath = `${IMAGE_DIRECTORY}${FOLDERS.GOAL}`;
      const goalFolderInfo = await FileSystem.getInfoAsync(goalFolderPath);
      if (goalFolderInfo.exists) {
        const goalFiles = await FileSystem.readDirectoryAsync(goalFolderPath);
        goalCount = goalFiles.length;
        for (const file of goalFiles) {
          const fileInfo = await FileSystem.getInfoAsync(`${goalFolderPath}${file}`);
          if (fileInfo.exists && 'size' in fileInfo) {
            totalSize += fileInfo.size || 0;
          }
        }
      }
      
      // サイズをフォーマット
      let totalSizeFormatted: string;
      if (totalSize < 1024) {
        totalSizeFormatted = `${totalSize} B`;
      } else if (totalSize < 1024 * 1024) {
        totalSizeFormatted = `${(totalSize / 1024).toFixed(1)} KB`;
      } else {
        totalSizeFormatted = `${(totalSize / (1024 * 1024)).toFixed(1)} MB`;
      }
      
      return {
        totalSize,
        totalSizeFormatted,
        oshiCount,
        goalCount,
      };
    } catch (error) {
      console.error('[LocalImageStorage] Error getting info:', error);
      return {
        totalSize: 0,
        totalSizeFormatted: '0 B',
        oshiCount: 0,
        goalCount: 0,
      };
    }
  },
};

export default localImageStorage;
