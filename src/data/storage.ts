import type {AppPreferences, LibrarySnapshot, MediaItem, Playlist, SearchHistoryEntry} from '../types/media';

const DB_NAME = 'rexmax-local-db';
const DB_VERSION = 1;
const STORE_MEDIA = 'mediaItems';
const STORE_PLAYLISTS = 'playlists';
const STORE_SEARCH = 'searchHistory';
const PREFS_KEY = 'rexmax_preferences_v1';
const FALLBACK_KEY = 'rexmax_library_fallback_v1';

export const DEFAULT_PREFERENCES: AppPreferences = {
  theme: 'dark-navy',
  defaultPlaybackSpeed: 1,
  autoRotateFullscreen: true,
};

export function loadPreferences(): AppPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<AppPreferences>;
    return {
      theme: parsed.theme === 'amoled' || parsed.theme === 'light' || parsed.theme === 'dark-navy' ? parsed.theme : 'dark-navy',
      defaultPlaybackSpeed:
        typeof parsed.defaultPlaybackSpeed === 'number' && parsed.defaultPlaybackSpeed >= 0.5 && parsed.defaultPlaybackSpeed <= 2
          ? parsed.defaultPlaybackSpeed
          : 1,
      autoRotateFullscreen: typeof parsed.autoRotateFullscreen === 'boolean' ? parsed.autoRotateFullscreen : true,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: AppPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_MEDIA)) {
        db.createObjectStore(STORE_MEDIA, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_PLAYLISTS)) {
        db.createObjectStore(STORE_PLAYLISTS, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_SEARCH)) {
        db.createObjectStore(STORE_SEARCH, {keyPath: 'query'});
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

async function readAllFromStore<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

function loadFallbackSnapshot(): LibrarySnapshot {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    if (!raw) return {items: [], playlists: [], searchHistory: []};
    const parsed = JSON.parse(raw) as Partial<LibrarySnapshot>;
    return {
      items: Array.isArray(parsed.items) ? parsed.items : [],
      playlists: Array.isArray(parsed.playlists) ? parsed.playlists : [],
      searchHistory: Array.isArray(parsed.searchHistory) ? parsed.searchHistory : [],
    };
  } catch {
    return {items: [], playlists: [], searchHistory: []};
  }
}

function saveFallbackSnapshot(snapshot: LibrarySnapshot): void {
  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors
  }
}

export async function loadLibrarySnapshot(): Promise<LibrarySnapshot> {
  try {
    const db = await openDatabase();
    const [items, playlists, searchHistory] = await Promise.all([
      readAllFromStore<MediaItem>(db, STORE_MEDIA),
      readAllFromStore<Playlist>(db, STORE_PLAYLISTS),
      readAllFromStore<SearchHistoryEntry>(db, STORE_SEARCH),
    ]);
    db.close();
    return {
      items: items.sort((a, b) => b.lastPlayedAt - a.lastPlayedAt),
      playlists: playlists.sort((a, b) => b.updatedAt - a.updatedAt),
      searchHistory: searchHistory.sort((a, b) => b.searchedAt - a.searchedAt).slice(0, 25),
    };
  } catch {
    return loadFallbackSnapshot();
  }
}

export async function upsertMediaItem(item: MediaItem): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_MEDIA, 'readwrite');
      tx.objectStore(STORE_MEDIA).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    const snap = loadFallbackSnapshot();
    const idx = snap.items.findIndex((x) => x.id === item.id);
    if (idx >= 0) snap.items[idx] = item;
    else snap.items.unshift(item);
    saveFallbackSnapshot(snap);
  }
}

export async function deleteMediaItem(id: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_MEDIA, 'readwrite');
      tx.objectStore(STORE_MEDIA).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    const snap = loadFallbackSnapshot();
    snap.items = snap.items.filter((x) => x.id !== id);
    saveFallbackSnapshot(snap);
  }
}

export async function clearWatchHistoryInDb(items: MediaItem[]): Promise<MediaItem[]> {
  const updated: MediaItem[] = [];
  for (const item of items) {
    if (item.isFavorite || item.isSavedLink) {
      const resetItem: MediaItem = {...item, lastPlayedAt: 0, resumePositionSeconds: 0};
      updated.push(resetItem);
      await upsertMediaItem(resetItem);
    } else {
      await deleteMediaItem(item.id);
    }
  }
  return updated;
}

export async function upsertPlaylist(playlist: Playlist): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PLAYLISTS, 'readwrite');
      tx.objectStore(STORE_PLAYLISTS).put(playlist);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    const snap = loadFallbackSnapshot();
    const idx = snap.playlists.findIndex((x) => x.id === playlist.id);
    if (idx >= 0) snap.playlists[idx] = playlist;
    else snap.playlists.unshift(playlist);
    saveFallbackSnapshot(snap);
  }
}

export async function deletePlaylistInDb(id: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PLAYLISTS, 'readwrite');
      tx.objectStore(STORE_PLAYLISTS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    const snap = loadFallbackSnapshot();
    snap.playlists = snap.playlists.filter((x) => x.id !== id);
    saveFallbackSnapshot(snap);
  }
}

export async function upsertSearchEntry(entry: SearchHistoryEntry): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SEARCH, 'readwrite');
      tx.objectStore(STORE_SEARCH).put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    const snap = loadFallbackSnapshot();
    snap.searchHistory = [entry, ...snap.searchHistory.filter((s) => s.query !== entry.query)].slice(0, 25);
    saveFallbackSnapshot(snap);
  }
}

export async function clearSearchHistoryInDb(): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SEARCH, 'readwrite');
      tx.objectStore(STORE_SEARCH).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    const snap = loadFallbackSnapshot();
    snap.searchHistory = [];
    saveFallbackSnapshot(snap);
  }
}

export async function estimateLocalStorageBytes(): Promise<{usedBytes: number; quotaBytes: number | null}> {
  if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
    try {
      const estimate = await navigator.storage.estimate();
      return {
        usedBytes: estimate.usage ?? 0,
        quotaBytes: estimate.quota ?? null,
      };
    } catch {
      // Fallback below
    }
  }
  let total = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i) ?? '';
      total += (key.length + (localStorage.getItem(key)?.length ?? 0)) * 2;
    }
  } catch {
    // Ignore
  }
  return {usedBytes: total, quotaBytes: null};
}
