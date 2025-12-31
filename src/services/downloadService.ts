import { Platform } from 'react-native';
import { Song } from '../types';
import storage from '../utils/storage';

// Conditionally import FileSystem only on native
let FileSystem: any = null;
if (Platform.OS !== 'web') {
  try {
    FileSystem = require('expo-file-system');
  } catch (e) {
    console.warn('expo-file-system not available');
  }
}

const DOWNLOADS_KEY = 'downloaded_songs';

interface DownloadedSong extends Song {
  localPath: string;
  downloadedAt: number;
}

class DownloadService {
  private downloadsDir = FileSystem ? `${FileSystem.documentDirectory}downloads/` : '';

  async initialize() {
    if (Platform.OS === 'web' || !FileSystem) {
      // Web doesn't support file system operations the same way
      return;
    }
    const dirInfo = await FileSystem.getInfoAsync(this.downloadsDir);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(this.downloadsDir, { intermediates: true });
    }
  }

  async downloadSong(song: Song): Promise<string> {
    if (Platform.OS === 'web' || !FileSystem) {
      throw new Error('Downloads are not supported on web platform');
    }
    
    try {
      await this.initialize();
      
      const downloadUrl = this.getBestQualityUrl(song.downloadUrl);
      if (!downloadUrl) {
        throw new Error('No download URL available');
      }

      const fileName = `${song.id}.mp4`;
      const fileUri = `${this.downloadsDir}${fileName}`;

      const downloadResult = await FileSystem.downloadAsync(downloadUrl, fileUri);
      
      if (downloadResult.status === 200) {
        const downloadedSong: DownloadedSong = {
          ...song,
          localPath: downloadResult.uri,
          downloadedAt: Date.now(),
        };
        
        await this.saveDownloadedSong(downloadedSong);
        return downloadResult.uri;
      } else {
        throw new Error('Download failed');
      }
    } catch (error) {
      console.error('Error downloading song:', error);
      throw error;
    }
  }

  async deleteDownload(songId: string): Promise<void> {
    if (Platform.OS === 'web' || !FileSystem) {
      const downloadedSongs = await this.getDownloadedSongs();
      const updatedSongs = downloadedSongs.filter(s => s.id !== songId);
      await storage.setItem(DOWNLOADS_KEY, JSON.stringify(updatedSongs));
      return;
    }
    
    try {
      const downloadedSongs = await this.getDownloadedSongs();
      const song = downloadedSongs.find(s => s.id === songId);
      
      if (song && song.localPath) {
        const fileInfo = await FileSystem.getInfoAsync(song.localPath);
        if (fileInfo.exists) {
          await FileSystem.deleteAsync(song.localPath, { idempotent: true });
        }
      }

      const updatedSongs = downloadedSongs.filter(s => s.id !== songId);
      await storage.setItem(DOWNLOADS_KEY, JSON.stringify(updatedSongs));
    } catch (error) {
      console.error('Error deleting download:', error);
      throw error;
    }
  }

  async isDownloaded(songId: string): Promise<boolean> {
    const downloadedSongs = await this.getDownloadedSongs();
    return downloadedSongs.some(s => s.id === songId);
  }

  async getDownloadedSongs(): Promise<DownloadedSong[]> {
    try {
      const data = await storage.getItem(DOWNLOADS_KEY);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting downloaded songs:', error);
      return [];
    }
  }

  async getLocalPath(songId: string): Promise<string | null> {
    const downloadedSongs = await this.getDownloadedSongs();
    const song = downloadedSongs.find(s => s.id === songId);
    return song?.localPath || null;
  }

  private async saveDownloadedSong(song: DownloadedSong): Promise<void> {
    const downloadedSongs = await this.getDownloadedSongs();
    const existingIndex = downloadedSongs.findIndex(s => s.id === song.id);
    
    if (existingIndex >= 0) {
      downloadedSongs[existingIndex] = song;
    } else {
      downloadedSongs.push(song);
    }
    
    await storage.setItem(DOWNLOADS_KEY, JSON.stringify(downloadedSongs));
  }

  private getBestQualityUrl(downloadUrls: Array<{ quality: string; url: string }>): string | null {
    if (!downloadUrls || downloadUrls.length === 0) return null;

    const qualityOrder = ['320kbps', '160kbps', '96kbps', '48kbps', '12kbps'];
    
    const sorted = downloadUrls.sort((a, b) => {
      const aIndex = qualityOrder.indexOf(a.quality);
      const bIndex = qualityOrder.indexOf(b.quality);
      return (aIndex === -1 ? 999 : aIndex) - (bIndex === -1 ? 999 : bIndex);
    });

    return sorted[0].url;
  }
}

export const downloadService = new DownloadService();

