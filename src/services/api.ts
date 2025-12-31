import { Song, Album, Artist, Playlist, SearchResponse, ApiResponse } from '../types';

const BASE_URL = 'https://saavn.sumit.co';

class ApiService {
  private async fetchApi<T>(endpoint: string): Promise<T> {
    try {
      const url = `${BASE_URL}${endpoint}`;
      console.log('API Request:', url);
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
      });
      
      console.log('API Response Status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error Response:', errorText);
        throw new Error(`API Error: ${response.status}`);
      }
      
      const data = await response.json();
      console.log('API Response Data:', JSON.stringify(data).substring(0, 200));
      return data;
    } catch (error: any) {
      console.error('API Fetch Error:', error.message, endpoint);
      throw error;
    }
  }

  // Search APIs
  async search(query: string): Promise<SearchResponse> {
    return this.fetchApi<SearchResponse>(`/api/search?query=${encodeURIComponent(query)}`);
  }

  async searchSongs(query: string, page: number = 1, limit: number = 20): Promise<SearchResponse> {
    try {
      // Use songs-specific endpoint (it's working!)
      const response = await this.fetchApi<any>(
        `/api/search/songs?query=${encodeURIComponent(query)}`
      );
      
      // API returns: {success: true, data: {total: X, start: Y, results: [...]}}
      if (response.success && response.data && response.data.results) {
        const songs = response.data.results;
        if (Array.isArray(songs) && songs.length > 0) {
          // Map API response to our Song format
          const mappedSongs = songs.map((song: any) => ({
            id: song.id,
            name: song.name || song.title,
            duration: song.duration || 0,
            language: song.language || 'hindi',
            album: song.album || { id: song.albumId || '', name: song.albumName || song.album || '' },
            artists: song.artists || {
              primary: song.primaryArtists ? 
                song.primaryArtists.split(',').map((name: string) => ({ id: '', name: name.trim() })) :
                song.artist ? [{ id: '', name: song.artist }] :
                [{ id: '', name: 'Unknown' }]
            },
            image: song.image || [],
            downloadUrl: song.downloadUrl || (song.media_preview_url ? [{ quality: '320kbps', url: song.media_preview_url }] : []),
            playCount: song.playCount,
            year: song.year,
            label: song.label,
            explicitContent: song.explicitContent,
            hasLyrics: song.hasLyrics,
            url: song.url,
            copyright: song.copyright,
          }));
          return { status: 'SUCCESS', data: { results: mappedSongs } };
        }
      }
      
      return { status: 'SUCCESS', data: { results: [] } };
    } catch (error) {
      console.error('Search API error:', error);
      return { status: 'SUCCESS', data: { results: [] } };
    }
  }

  async searchAlbums(query: string): Promise<SearchResponse> {
    return this.fetchApi<SearchResponse>(`/api/search/albums?query=${encodeURIComponent(query)}`);
  }

  async searchArtists(query: string): Promise<SearchResponse> {
    try {
      const response = await this.fetchApi<any>(
        `/api/search/artists?query=${encodeURIComponent(query)}`
      );
      
      if (response.success && response.data && response.data.results) {
        const artists = response.data.results;
        if (Array.isArray(artists) && artists.length > 0) {
          return { status: 'SUCCESS', data: { results: artists } };
        }
      }
      
      // Fallback: try general search and filter for artists
      try {
        const generalResponse = await this.fetchApi<any>(
          `/api/search?query=${encodeURIComponent(query)}`
        );
        
        if (generalResponse.success && generalResponse.data) {
          if (generalResponse.data.results && Array.isArray(generalResponse.data.results)) {
            const artists = generalResponse.data.results.filter((item: any) => 
              item.type === 'artist' || item.type === 'artists'
            );
            if (artists.length > 0) {
              return { status: 'SUCCESS', data: { results: artists } };
            }
          }
        }
      } catch (e) {
        // Ignore
      }
      
      return { status: 'SUCCESS', data: { results: [] } };
    } catch (error) {
      console.error('Search artists error:', error);
      return { status: 'SUCCESS', data: { results: [] } };
    }
  }

  async searchPlaylists(query: string): Promise<SearchResponse> {
    return this.fetchApi<SearchResponse>(`/api/search/playlists?query=${encodeURIComponent(query)}`);
  }

  // Songs APIs
  async getSongs(page: number = 1, limit: number = 20): Promise<ApiResponse<Song[]>> {
    // The /api/songs endpoint might not exist or work without parameters
    // Return empty result instead of error to prevent app crash
    try {
      const response = await this.fetchApi<ApiResponse<Song[]>>(`/api/songs`);
      return response;
    } catch (error) {
      // If endpoint doesn't work, return empty array
      console.warn('getSongs endpoint not available, returning empty array');
      return { success: true, data: [] };
    }
  }

  async getSongById(id: string): Promise<ApiResponse<Song[]>> {
    return this.fetchApi<ApiResponse<Song[]>>(`/api/songs/${id}`);
  }

  async getSongSuggestions(id: string): Promise<ApiResponse<Song[]>> {
    return this.fetchApi<ApiResponse<Song[]>>(`/api/songs/${id}/suggestions`);
  }

  // Artists APIs
  async getArtists(page: number = 1, limit: number = 20): Promise<ApiResponse<Artist[]>> {
    return this.fetchApi<ApiResponse<Artist[]>>(`/api/artists?page=${page}&limit=${limit}`);
  }

  async getArtistById(id: string): Promise<ApiResponse<Artist[]>> {
    return this.fetchApi<ApiResponse<Artist[]>>(`/api/artists/${id}`);
  }

  async getArtistSongs(id: string): Promise<ApiResponse<Song[]>> {
    return this.fetchApi<ApiResponse<Song[]>>(`/api/artists/${id}/songs`);
  }

  async getArtistAlbums(id: string): Promise<ApiResponse<Album[]>> {
    return this.fetchApi<ApiResponse<Album[]>>(`/api/artists/${id}/albums`);
  }
}

export const apiService = new ApiService();

