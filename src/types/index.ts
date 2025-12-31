export interface Song {
  id: string;
  name: string;
  duration: number;
  language: string;
  album: {
    id: string;
    name: string;
  };
  artists: {
    primary: Array<{
      id: string;
      name: string;
    }>;
    featured?: Array<{
      id: string;
      name: string;
    }>;
  };
  image: Array<{
    quality: string;
    url: string;
  }>;
  downloadUrl: Array<{
    quality: string;
    url: string;
  }>;
  playCount?: string;
  year?: string;
  label?: string;
  explicitContent?: number;
  hasLyrics?: string;
  url?: string;
  copyright?: string;
}

export interface Album {
  id: string;
  name: string;
  year?: string;
  image: Array<{
    quality: string;
    url: string;
  }>;
  url?: string;
}

export interface Artist {
  id: string;
  name: string;
  image?: Array<{
    quality: string;
    url: string;
  }>;
  url?: string;
}

export interface Playlist {
  id: string;
  name: string;
  image?: Array<{
    quality: string;
    url: string;
  }>;
  url?: string;
}

export interface SearchResponse {
  status: string;
  data: {
    results: Song[] | Album[] | Artist[] | Playlist[];
    total?: number;
    start?: number;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export type PlaybackMode = 'normal' | 'repeat' | 'repeat-one' | 'shuffle';

