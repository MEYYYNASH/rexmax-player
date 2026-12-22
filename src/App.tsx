import {useCallback, useEffect, useState} from 'react';
import {Compass, Home, Library, Link2, Settings} from 'lucide-react';
import type {AppPreferences, MediaItem, NavTab, Playlist, SearchHistoryEntry} from './types/media';
import {
  clearSearchHistoryInDb,
  clearWatchHistoryInDb,
  deleteMediaItem,
  deletePlaylistInDb,
  loadLibrarySnapshot,
  loadPreferences,
  savePreferences,
  upsertMediaItem,
  upsertPlaylist,
  upsertSearchEntry,
} from './data/storage';
import {RexMaxLogo} from './components/RexMaxLogo';
import {PWAInstallButton} from './components/PWAInstallButton';
import {OfflineIndicator} from './components/OfflineIndicator';
import {HomeScreen} from './screens/HomeScreen';
import {DiscoverScreen} from './screens/DiscoverScreen';
import {LinkPlayerScreen} from './screens/LinkPlayerScreen';
import {LibraryScreen} from './screens/LibraryScreen';
import {SettingsScreen} from './screens/SettingsScreen';
import {DirectVideoPlayer} from './components/DirectVideoPlayer';
import {YouTubePlayerModal} from './components/YouTubePlayerModal';
import {PlaylistPickerModal} from './components/PlaylistPickerModal';

const NAV_ITEMS: Array<{id: NavTab; label: string; icon: typeof Home}> = [
  {id: 'home', label: 'Home', icon: Home},
  {id: 'discover', label: 'Discover', icon: Compass},
  {id: 'link-player', label: 'Link Player', icon: Link2},
  {id: 'library', label: 'Library', icon: Library},
  {id: 'settings', label: 'Settings', icon: Settings},
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [preferences, setPreferences] = useState<AppPreferences>(() => loadPreferences());
  const [items, setItems] = useState<MediaItem[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryEntry[]>([]);
  const [pendingDiscoverQuery, setPendingDiscoverQuery] = useState<string | null>(null);
  const [activePlayerItem, setActivePlayerItem] = useState<MediaItem | null>(null);
  const [playlistPickerItem, setPlaylistPickerItem] = useState<MediaItem | null>(null);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowSplash(false), 450);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    void loadLibrarySnapshot().then((snapshot) => {
      setItems(snapshot.items);
      setPlaylists(snapshot.playlists);
      setSearchHistory(snapshot.searchHistory);
    });
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', preferences.theme);
    if (preferences.theme === 'light') {
      root.classList.remove('dark');
    } else {
      root.classList.add('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        preferences.theme === 'light' ? '#F3F6FA' : preferences.theme === 'amoled' ? '#000000' : '#080B12',
      );
    }
    savePreferences(preferences);
  }, [preferences]);

  const upsertAndSetItem = useCallback((nextItem: MediaItem) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.id === nextItem.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = nextItem;
        return copy.sort((a, b) => b.lastPlayedAt - a.lastPlayedAt);
      }
      return [nextItem, ...prev];
    });
    setActivePlayerItem((curr) => (curr && curr.id === nextItem.id ? nextItem : curr));
    setPlaylistPickerItem((curr) => (curr && curr.id === nextItem.id ? nextItem : curr));
    void upsertMediaItem(nextItem);
  }, []);

  const ensureMediaItem = useCallback(
    (partial: Omit<MediaItem, 'resumePositionSeconds' | 'isFavorite' | 'isSavedLink' | 'lastPlayedAt' | 'createdAt'> & {isSavedLink?: boolean}): MediaItem => {
      const existing = items.find((i) => i.id === partial.id);
      if (existing) {
        return {
          ...existing,
          title: partial.title || existing.title,
          channel: partial.channel || existing.channel,
          thumbnailUrl: partial.thumbnailUrl || existing.thumbnailUrl,
          durationText: partial.durationText || existing.durationText,
          isSavedLink: partial.isSavedLink ? true : existing.isSavedLink,
        };
      }
      return {
        ...partial,
        resumePositionSeconds: 0,
        isFavorite: false,
        isSavedLink: Boolean(partial.isSavedLink),
        lastPlayedAt: 0,
        createdAt: Date.now(),
      };
    },
    [items],
  );

  const handlePlayItem = useCallback(
    (item: MediaItem) => {
      const updated: MediaItem = {...item, lastPlayedAt: Date.now()};
      upsertAndSetItem(updated);
      setActivePlayerItem(updated);
    },
    [upsertAndSetItem],
  );

  const handlePlayYouTube = useCallback(
    (video: {videoId: string; title: string; channel: string; thumbnailUrl: string; durationText?: string}) => {
      const item = ensureMediaItem({
        id: `yt:${video.videoId}`,
        sourceType: 'youtube',
        youtubeId: video.videoId,
        sourceUrl: `https://www.youtube.com/watch?v=${video.videoId}`,
        title: video.title,
        channel: video.channel,
        thumbnailUrl: video.thumbnailUrl,
        durationText: video.durationText,
      });
      handlePlayItem(item);
    },
    [ensureMediaItem, handlePlayItem],
  );

  const handlePlayDirectUrl = useCallback(
    (url: string, title: string, saveToLibrary: boolean) => {
      const id = `direct:${url}`;
      const item = ensureMediaItem({
        id,
        sourceType: 'direct',
        sourceUrl: url,
        title,
        channel: 'Direct Stream',
        isSavedLink: saveToLibrary,
      });
      handlePlayItem(item);
    },
    [ensureMediaItem, handlePlayItem],
  );

  const handleSaveDirectLink = useCallback(
    (url: string, title: string) => {
      const item = ensureMediaItem({
        id: `direct:${url}`,
        sourceType: 'direct',
        sourceUrl: url,
        title,
        channel: 'Direct Stream',
        isSavedLink: true,
      });
      upsertAndSetItem(item);
    },
    [ensureMediaItem, upsertAndSetItem],
  );

  const handleDeleteSavedLink = useCallback(
    (id: string) => {
      const target = items.find((i) => i.id === id);
      if (!target) return;
      if (target.isFavorite || target.lastPlayedAt > 0) {
        upsertAndSetItem({...target, isSavedLink: false});
      } else {
        setItems((prev) => prev.filter((i) => i.id !== id));
        void deleteMediaItem(id);
      }
    },
    [items, upsertAndSetItem],
  );

  const handleToggleFavorite = useCallback(
    (item: MediaItem) => {
      upsertAndSetItem({...item, isFavorite: !item.isFavorite});
    },
    [upsertAndSetItem],
  );

  const handleProgressUpdate = useCallback(
    (itemId: string, positionSeconds: number, durationSeconds: number) => {
      setItems((prev) => {
        const idx = prev.findIndex((i) => i.id === itemId);
        if (idx < 0) return prev;
        const target = prev[idx];
        const next: MediaItem = {
          ...target,
          resumePositionSeconds: positionSeconds,
          durationSeconds: durationSeconds > 0 ? durationSeconds : target.durationSeconds,
        };
        const copy = [...prev];
        copy[idx] = next;
        void upsertMediaItem(next);
        return copy;
      });
    },
    [],
  );

  const handleRecordSearch = useCallback((query: string) => {
    const entry: SearchHistoryEntry = {query, searchedAt: Date.now()};
    setSearchHistory((prev) => [entry, ...prev.filter((s) => s.query !== query)].slice(0, 25));
    void upsertSearchEntry(entry);
  }, []);

  const handleClearSearchHistory = useCallback(() => {
    setSearchHistory([]);
    void clearSearchHistoryInDb();
  }, []);

  const handleClearWatchHistory = useCallback(() => {
    void clearWatchHistoryInDb(items).then((remaining) => {
      setItems(remaining);
    });
  }, [items]);

  const handleCreatePlaylist = useCallback(
    (name: string, initialItem?: MediaItem) => {
      const id = `pl:${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      if (initialItem) {
        upsertAndSetItem(initialItem);
      }
      const next: Playlist = {
        id,
        name,
        itemIds: initialItem ? [initialItem.id] : [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      setPlaylists((prev) => [next, ...prev]);
      void upsertPlaylist(next);
    },
    [upsertAndSetItem],
  );

  const handleRenamePlaylist = useCallback((playlistId: string, newName: string) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const updated = {...pl, name: newName, updatedAt: Date.now()};
        void upsertPlaylist(updated);
        return updated;
      }),
    );
  }, []);

  const handleDeletePlaylist = useCallback((playlistId: string) => {
    setPlaylists((prev) => prev.filter((pl) => pl.id !== playlistId));
    void deletePlaylistInDb(playlistId);
  }, []);

  const handleToggleItemInPlaylist = useCallback(
    (playlistId: string, item: MediaItem) => {
      upsertAndSetItem(item);
      setPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          const exists = pl.itemIds.includes(item.id);
          const updated: Playlist = {
            ...pl,
            itemIds: exists ? pl.itemIds.filter((id) => id !== item.id) : [...pl.itemIds, item.id],
            updatedAt: Date.now(),
          };
          void upsertPlaylist(updated);
          return updated;
        }),
      );
    },
    [upsertAndSetItem],
  );

  const handleRemoveFromPlaylist = useCallback((playlistId: string, itemId: string) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const updated: Playlist = {
          ...pl,
          itemIds: pl.itemIds.filter((id) => id !== itemId),
          updatedAt: Date.now(),
        };
        void upsertPlaylist(updated);
        return updated;
      }),
    );
  }, []);

  const handleQuickDiscoverSearch = useCallback((query: string) => {
    setPendingDiscoverQuery(query);
    setActiveTab('discover');
  }, []);

  const savedLinks = items.filter((i) => i.isSavedLink);

  return (
    <div className="min-h-dvh flex flex-col" style={{backgroundColor: 'var(--rm-bg)', color: 'var(--rm-text)'}}>
      {showSplash && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center transition-opacity duration-300 pointer-events-none"
          style={{backgroundColor: 'var(--rm-bg)'}}
          aria-hidden="true"
        >
          <div className="animate-rm-splash flex flex-col items-center gap-3">
            <RexMaxLogo size="lg" />
          </div>
        </div>
      )}

      <header
        className="sticky top-0 z-30 h-13 md:h-16 border-b backdrop-blur-md"
        style={{
          backgroundColor: preferences.theme === 'light' ? 'rgba(255,255,255,0.88)' : 'rgba(18, 25, 39, 0.88)',
          borderColor: 'var(--rm-border)',
        }}
      >
        <div className="mx-auto max-w-7xl h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button type="button" onClick={() => setActiveTab('home')} className="text-left focus-visible:outline-2">
            <RexMaxLogo size="md" />
          </button>

          <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
            {NAV_ITEMS.map((nav) => {
              const active = activeTab === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => setActiveTab(nav.id)}
                  className="text-sm font-semibold whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors"
                  style={{
                    color: active ? 'var(--rm-accent)' : 'var(--rm-text-muted)',
                    borderColor: active ? 'var(--rm-accent)' : 'transparent',
                  }}
                >
                  {nav.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="compact" />
          </div>
        </div>
      </header>

      <OfflineIndicator />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 pt-5 pb-24 md:pb-10">
        {activeTab === 'home' && (
          <HomeScreen
            items={items}
            onNavigate={setActiveTab}
            onQuickDiscoverSearch={handleQuickDiscoverSearch}
            onPlayItem={handlePlayItem}
            onToggleFavorite={handleToggleFavorite}
            onAddToPlaylist={setPlaylistPickerItem}
          />
        )}

        {activeTab === 'discover' && (
          <DiscoverScreen
            pendingQuery={pendingDiscoverQuery}
            onConsumePendingQuery={() => setPendingDiscoverQuery(null)}
            searchHistory={searchHistory}
            items={items}
            onRecordSearch={handleRecordSearch}
            onClearSearchHistory={handleClearSearchHistory}
            onPlayYouTube={handlePlayYouTube}
            onToggleFavoriteFromSearch={(video) => {
              const item = ensureMediaItem({
                id: `yt:${video.videoId}`,
                sourceType: 'youtube',
                youtubeId: video.videoId,
                sourceUrl: `https://www.youtube.com/watch?v=${video.videoId}`,
                title: video.title,
                channel: video.channel,
                thumbnailUrl: video.thumbnailUrl,
                durationText: video.durationText,
              });
              handleToggleFavorite(item);
            }}
            onAddToPlaylistFromSearch={(video) => {
              const item = ensureMediaItem({
                id: `yt:${video.videoId}`,
                sourceType: 'youtube',
                youtubeId: video.videoId,
                sourceUrl: `https://www.youtube.com/watch?v=${video.videoId}`,
                title: video.title,
                channel: video.channel,
                thumbnailUrl: video.thumbnailUrl,
                durationText: video.durationText,
              });
              setPlaylistPickerItem(item);
            }}
          />
        )}

        {activeTab === 'link-player' && (
          <LinkPlayerScreen
            savedLinks={savedLinks}
            onPlayDirectUrl={handlePlayDirectUrl}
            onSaveDirectLink={handleSaveDirectLink}
            onDeleteSavedLink={handleDeleteSavedLink}
            onPlayItem={handlePlayItem}
            onToggleFavorite={handleToggleFavorite}
            onAddToPlaylist={setPlaylistPickerItem}
          />
        )}

        {activeTab === 'library' && (
          <LibraryScreen
            items={items}
            playlists={playlists}
            onPlayItem={handlePlayItem}
            onToggleFavorite={handleToggleFavorite}
            onAddToPlaylist={setPlaylistPickerItem}
            onCreatePlaylist={(name) => handleCreatePlaylist(name)}
            onRenamePlaylist={handleRenamePlaylist}
            onDeletePlaylist={handleDeletePlaylist}
            onRemoveFromPlaylist={handleRemoveFromPlaylist}
            onClearWatchHistory={handleClearWatchHistory}
            onDeleteSavedLink={handleDeleteSavedLink}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsScreen
            preferences={preferences}
            mediaCount={items.length}
            playlistCount={playlists.length}
            searchHistoryCount={searchHistory.length}
            onUpdatePreferences={setPreferences}
            onClearSearchHistory={handleClearSearchHistory}
            onClearWatchHistory={handleClearWatchHistory}
          />
        )}
      </main>

      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t backdrop-blur-md pb-safe"
        style={{
          backgroundColor: preferences.theme === 'light' ? 'rgba(255,255,255,0.94)' : 'rgba(18, 25, 39, 0.94)',
          borderColor: 'var(--rm-border)',
        }}
      >
        <div className="grid grid-cols-5 h-15 items-center">
          {NAV_ITEMS.map((nav) => {
            const Icon = nav.icon;
            const active = activeTab === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => setActiveTab(nav.id)}
                className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors"
                style={{color: active ? 'var(--rm-accent)' : 'var(--rm-text-muted)'}}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.9} />
                <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">{nav.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {activePlayerItem && activePlayerItem.sourceType === 'direct' && (
        <DirectVideoPlayer
          item={activePlayerItem}
          defaultSpeed={preferences.defaultPlaybackSpeed}
          autoRotateFullscreen={preferences.autoRotateFullscreen}
          onProgressUpdate={handleProgressUpdate}
          onToggleFavorite={handleToggleFavorite}
          onAddToPlaylist={setPlaylistPickerItem}
          onClose={() => setActivePlayerItem(null)}
        />
      )}

      {activePlayerItem && activePlayerItem.sourceType === 'youtube' && (
        <YouTubePlayerModal
          item={activePlayerItem}
          autoRotateFullscreen={preferences.autoRotateFullscreen}
          onToggleFavorite={handleToggleFavorite}
          onAddToPlaylist={setPlaylistPickerItem}
          onClose={() => setActivePlayerItem(null)}
        />
      )}

      {playlistPickerItem && (
        <PlaylistPickerModal
          item={playlistPickerItem}
          playlists={playlists}
          onToggleItemInPlaylist={handleToggleItemInPlaylist}
          onCreatePlaylist={handleCreatePlaylist}
          onClose={() => setPlaylistPickerItem(null)}
        />
      )}
    </div>
  );
}
