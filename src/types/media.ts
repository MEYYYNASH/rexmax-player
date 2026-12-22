export type ThemeMode = 'dark-navy' | 'amoled' | 'light';

export type NavTab = 'home' | 'discover' | 'link-player' | 'library' | 'settings';

export type MediaSourceType = 'youtube' | 'direct';

export interface MediaItem {
  id: string;
  sourceType: MediaSourceType;
  title: string;
  channel: string;
  sourceUrl: string;
  youtubeId?: string;
  thumbnailUrl?: string;
  durationText?: string;
  durationSeconds?: number;
  resumePositionSeconds: number;
  isFavorite: boolean;
  isSavedLink: boolean;
  lastPlayedAt: number;
  createdAt: number;
}

export interface Playlist {
  id: string;
  name: string;
  itemIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface SearchHistoryEntry {
  query: string;
  searchedAt: number;
}

export interface AppPreferences {
  theme: ThemeMode;
  defaultPlaybackSpeed: number;
  autoRotateFullscreen: boolean;
}

export interface YouTubeSearchResult {
  videoId: string;
  title: string;
  channel: string;
  durationText: string;
  publishedText: string;
  viewsText: string;
  thumbnailUrl: string;
}

export interface LibrarySnapshot {
  items: MediaItem[];
  playlists: Playlist[];
  searchHistory: SearchHistoryEntry[];
}
