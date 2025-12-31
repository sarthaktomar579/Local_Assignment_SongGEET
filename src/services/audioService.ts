import { Audio } from 'expo-av';
import { Song } from '../types';
import { downloadService } from './downloadService';

class AudioService {
  private sound: Audio.Sound | null = null;
  private currentSong: Song | null = null;
  private onPlaybackStatusUpdateCallback: ((status: any) => void) | null = null;

  async initialize() {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
    } catch (error) {
      console.error('Failed to initialize audio mode:', error);
    }
  }

  async loadSong(song: Song, onStatusUpdate?: (status: any) => void) {
    try {
      // Check if song is downloaded locally
      let audioUri: string;
      const localPath = await downloadService.getLocalPath(song.id);
      
      if (localPath) {
        // Use local file if available
        audioUri = localPath;
      } else {
        // Get the best quality download URL (prefer 320kbps, fallback to highest available)
        const downloadUrl = this.getBestQualityUrl(song.downloadUrl);
        
        if (!downloadUrl) {
          throw new Error('No download URL available for this song');
        }
        audioUri = downloadUrl;
      }

      // Unload previous sound if exists
      if (this.sound) {
        await this.sound.unloadAsync();
      }

      this.currentSong = song;
      this.onPlaybackStatusUpdateCallback = onStatusUpdate || null;

      const { sound } = await Audio.Sound.createAsync(
        { uri: audioUri },
        { shouldPlay: false },
        (status) => {
          if (this.onPlaybackStatusUpdateCallback) {
            this.onPlaybackStatusUpdateCallback(status);
          }
        }
      );

      this.sound = sound;
      return sound;
    } catch (error) {
      console.error('Error loading song:', error);
      throw error;
    }
  }

  async play() {
    if (this.sound) {
      await this.sound.playAsync();
      return this.sound;
    }
    return null;
  }

  async pause() {
    if (this.sound) {
      await this.sound.pauseAsync();
    }
  }

  async stop() {
    if (this.sound) {
      await this.sound.stopAsync();
    }
  }

  async seekTo(positionMillis: number) {
    if (this.sound) {
      await this.sound.setPositionAsync(positionMillis);
    }
  }

  async setVolume(volume: number) {
    if (this.sound) {
      await this.sound.setVolumeAsync(volume);
    }
  }

  async getStatus() {
    if (this.sound) {
      return await this.sound.getStatusAsync();
    }
    return null;
  }

  async unload() {
    if (this.sound) {
      await this.sound.unloadAsync();
      this.sound = null;
    }
    this.currentSong = null;
  }

  getCurrentSong(): Song | null {
    return this.currentSong;
  }

  private getBestQualityUrl(downloadUrls: Array<{ quality: string; url: string }>): string | null {
    if (!downloadUrls || downloadUrls.length === 0) return null;

    // Sort by quality preference: 320kbps > 160kbps > 96kbps > 48kbps > 12kbps
    const qualityOrder = ['320kbps', '160kbps', '96kbps', '48kbps', '12kbps'];
    
    const sorted = downloadUrls.sort((a, b) => {
      const aIndex = qualityOrder.indexOf(a.quality);
      const bIndex = qualityOrder.indexOf(b.quality);
      return (aIndex === -1 ? 999 : aIndex) - (bIndex === -1 ? 999 : bIndex);
    });

    return sorted[0].url;
  }
}

export const audioService = new AudioService();

