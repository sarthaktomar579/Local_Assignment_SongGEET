import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { Song, PlaybackMode } from '../types';
import { audioService } from '../services/audioService';
import storage from '../utils/storage';

interface PlayerState {
  currentSong: Song | null;
  queue: Song[];
  currentIndex: number;
  isPlaying: boolean;
  position: number;
  duration: number;
  volume: number;
  playbackMode: PlaybackMode;
  isLoading: boolean;
  favorites: Song[];
  recentlyPlayed: Song[];
  
  // Actions
  setCurrentSong: (song: Song) => Promise<void>;
  play: () => Promise<void>;
  pause: () => Promise<void>;
  togglePlayPause: () => Promise<void>;
  seekTo: (position: number) => Promise<void>;
  next: () => Promise<void>;
  previous: () => Promise<void>;
  addToQueue: (song: Song) => void;
  removeFromQueue: (index: number) => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  setQueue: (songs: Song[], startIndex?: number) => Promise<void>;
  setPlaybackMode: (mode: PlaybackMode) => void;
  setVolume: (volume: number) => Promise<void>;
  updatePosition: (position: number) => void;
  updateDuration: (duration: number) => void;
  updatePlaybackStatus: (isPlaying: boolean) => void;
  toggleFavorite: (song: Song) => void;
  isFavorite: (songId: string) => boolean;
}

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set, get) => ({
      currentSong: null,
      queue: [],
      currentIndex: -1,
      isPlaying: false,
      position: 0,
      duration: 0,
      volume: 1.0,
      playbackMode: 'normal',
      isLoading: false,
      favorites: [],
      recentlyPlayed: [],

      setCurrentSong: async (song: Song) => {
        try {
          set({ isLoading: true });
          await audioService.loadSong(song, (status) => {
            if (status.isLoaded) {
              get().updatePosition(status.positionMillis || 0);
              get().updateDuration(status.durationMillis || 0);
              get().updatePlaybackStatus(status.isPlaying || false);
              
              if (status.didJustFinish) {
                get().next();
              }
            }
          });
          
          // Add to recently played (avoid duplicates, keep most recent first)
          const { recentlyPlayed } = get();
          const updatedRecentlyPlayed = [
            song,
            ...recentlyPlayed.filter(s => s.id !== song.id)
          ].slice(0, 50); // Keep last 50 songs
          
          set({ 
            currentSong: song, 
            isLoading: false,
            position: 0,
            duration: 0,
            recentlyPlayed: updatedRecentlyPlayed,
          });
        } catch (error) {
          console.error('Error setting current song:', error);
          set({ isLoading: false });
        }
      },

      play: async () => {
        try {
          const sound = await audioService.play();
          if (sound) {
            set({ isPlaying: true });
          }
        } catch (error) {
          console.error('Error playing:', error);
          set({ isPlaying: false });
        }
      },

      pause: async () => {
        try {
          await audioService.pause();
          set({ isPlaying: false });
        } catch (error) {
          console.error('Error pausing:', error);
        }
      },

      togglePlayPause: async () => {
        const { isPlaying, currentSong } = get();
        if (!currentSong) return;
        
        try {
          if (isPlaying) {
            await get().pause();
          } else {
            await get().play();
          }
        } catch (error) {
          console.error('Error toggling play/pause:', error);
        }
      },

      seekTo: async (position: number) => {
        try {
          // Ensure position is in milliseconds
          const positionMillis = Math.floor(position);
          await audioService.seekTo(positionMillis);
          set({ position: positionMillis });
        } catch (error) {
          console.error('Error seeking:', error);
        }
      },

      next: async () => {
        const { queue, currentIndex, playbackMode, currentSong } = get();
        
        if (queue.length === 0) return;

        let nextIndex: number;
        
        if (playbackMode === 'repeat-one' && currentSong) {
          // Repeat the same song
          await get().seekTo(0);
          await get().play();
          return;
        } else if (playbackMode === 'shuffle') {
          nextIndex = Math.floor(Math.random() * queue.length);
        } else {
          nextIndex = currentIndex + 1;
          if (nextIndex >= queue.length) {
            if (playbackMode === 'repeat') {
              nextIndex = 0;
            } else {
              return; // End of queue
            }
          }
        }

        const nextSong = queue[nextIndex];
        if (nextSong) {
          await get().setCurrentSong(nextSong);
          set({ currentIndex: nextIndex });
          await get().play();
        }
      },

      previous: async () => {
        const { queue, currentIndex, playbackMode } = get();
        
        if (queue.length === 0) return;

        let prevIndex: number;
        
        if (playbackMode === 'shuffle') {
          prevIndex = Math.floor(Math.random() * queue.length);
        } else {
          prevIndex = currentIndex - 1;
          if (prevIndex < 0) {
            if (playbackMode === 'repeat' || playbackMode === 'repeat-one') {
              prevIndex = queue.length - 1;
            } else {
              return; // Start of queue
            }
          }
        }

        const prevSong = queue[prevIndex];
        if (prevSong) {
          await get().setCurrentSong(prevSong);
          set({ currentIndex: prevIndex });
          await get().play();
        }
      },

      addToQueue: (song: Song) => {
        const { queue } = get();
        set({ queue: [...queue, song] });
      },

      removeFromQueue: (index: number) => {
        const { queue, currentIndex } = get();
        const newQueue = queue.filter((_, i) => i !== index);
        let newCurrentIndex = currentIndex;
        
        if (index < currentIndex) {
          newCurrentIndex = currentIndex - 1;
        } else if (index === currentIndex && newQueue.length > 0) {
          // If removing current song, play next one
          const nextIndex = Math.min(currentIndex, newQueue.length - 1);
          newCurrentIndex = nextIndex;
          if (newQueue[nextIndex]) {
            get().setCurrentSong(newQueue[nextIndex]);
          }
        }
        
        set({ queue: newQueue, currentIndex: newCurrentIndex });
      },

      reorderQueue: (fromIndex: number, toIndex: number) => {
        const { queue, currentIndex } = get();
        const newQueue = [...queue];
        const [removed] = newQueue.splice(fromIndex, 1);
        newQueue.splice(toIndex, 0, removed);
        
        let newCurrentIndex = currentIndex;
        if (fromIndex === currentIndex) {
          newCurrentIndex = toIndex;
        } else if (fromIndex < currentIndex && toIndex >= currentIndex) {
          newCurrentIndex = currentIndex - 1;
        } else if (fromIndex > currentIndex && toIndex <= currentIndex) {
          newCurrentIndex = currentIndex + 1;
        }
        
        set({ queue: newQueue, currentIndex: newCurrentIndex });
      },

      setQueue: async (songs: Song[], startIndex: number = 0) => {
        set({ queue: songs, currentIndex: startIndex });
        if (songs.length > 0 && songs[startIndex]) {
          await get().setCurrentSong(songs[startIndex]);
        }
      },

      setPlaybackMode: (mode: PlaybackMode) => {
        set({ playbackMode: mode });
      },

      setVolume: async (volume: number) => {
        try {
          await audioService.setVolume(volume);
          set({ volume });
        } catch (error) {
          console.error('Error setting volume:', error);
        }
      },

      updatePosition: (position: number) => {
        set({ position });
      },

      updateDuration: (duration: number) => {
        set({ duration });
      },

      updatePlaybackStatus: (isPlaying: boolean) => {
        set({ isPlaying });
      },

      toggleFavorite: (song: Song) => {
        const { favorites } = get();
        const isFav = favorites.some(f => f.id === song.id);
        if (isFav) {
          set({ favorites: favorites.filter(f => f.id !== song.id) });
        } else {
          set({ favorites: [...favorites, song] });
        }
      },

      isFavorite: (songId: string) => {
        return get().favorites.some(f => f.id === songId);
      },
    }),
    {
      name: 'player-storage',
      storage: createJSONStorage(() => storage),
      partialize: (state) => ({
        queue: state.queue,
        currentIndex: state.currentIndex,
        volume: state.volume,
        playbackMode: state.playbackMode,
        favorites: state.favorites,
        recentlyPlayed: state.recentlyPlayed,
      }),
    }
  )
);

