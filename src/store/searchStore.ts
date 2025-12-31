import { create } from 'zustand';
import { Song } from '../types';
import { apiService } from '../services/api';

interface SearchState {
  query: string;
  results: Song[];
  isLoading: boolean;
  error: string | null;
  page: number;
  hasMore: boolean;
  
  // Actions
  setQuery: (query: string) => void;
  search: (query: string, reset?: boolean) => Promise<void>;
  loadMore: () => Promise<void>;
  clearResults: () => void;
}

export const useSearchStore = create<SearchState>((set, get) => ({
  query: '',
  results: [],
  isLoading: false,
  error: null,
  page: 1,
  hasMore: true,

  setQuery: (query: string) => {
    set({ query });
  },

  search: async (query: string, reset: boolean = true) => {
    if (!query.trim()) {
      set({ results: [], error: null, page: 1, hasMore: true });
      return;
    }

    set({ isLoading: true, error: null, query });
    
    if (reset) {
      set({ page: 1, results: [] });
    }

    try {
      console.log('🔍 Searching for:', query);
      const response = await apiService.searchSongs(query, reset ? 1 : get().page, 20);
      console.log('📦 Search response:', JSON.stringify(response).substring(0, 500));
      
      // Handle different response formats
      let songs: Song[] = [];
      
      if (response && response.status === 'SUCCESS') {
        if (response.data?.results && Array.isArray(response.data.results)) {
          songs = response.data.results as Song[];
        } else if (response.data && Array.isArray(response.data)) {
          songs = response.data as Song[];
        }
      } else if (response && Array.isArray(response)) {
        songs = response as Song[];
      } else if (response?.data && Array.isArray(response.data)) {
        songs = response.data as Song[];
      }
      
      console.log('🎵 Parsed songs count:', songs.length);
      
      if (songs.length > 0) {
        const currentResults = reset ? [] : get().results;
        const newResults = [...currentResults, ...songs];
        
        set({
          results: newResults,
          isLoading: false,
          hasMore: songs.length === 20,
          page: reset ? 2 : get().page + 1,
          error: null,
        });
        console.log('✅ Search successful, showing', newResults.length, 'songs');
      } else {
        console.warn('⚠️ No songs found in response');
        set({ 
          isLoading: false, 
          hasMore: false,
          error: null,
        });
      }
    } catch (error: any) {
      console.error('❌ Search error:', error);
      set({ 
        error: null,
        isLoading: false,
        hasMore: false,
        results: [],
      });
    }
  },

  loadMore: async () => {
    const { query, isLoading, hasMore } = get();
    if (isLoading || !hasMore || !query.trim()) return;

    await get().search(query, false);
  },

  clearResults: () => {
    set({ results: [], query: '', page: 1, hasMore: true, error: null });
  },
}));

