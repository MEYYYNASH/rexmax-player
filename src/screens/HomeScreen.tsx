import React, {useState} from 'react';
import {Compass, Film, Heart, History, Link2, Play, Search} from 'lucide-react';
import type {MediaItem, NavTab} from '../types/media';
import {MediaCard} from '../components/MediaCard';

interface HomeScreenProps {
  items: MediaItem[];
  onNavigate: (tab: NavTab) => void;
  onQuickDiscoverSearch: (query: string) => void;
  onPlayItem: (item: MediaItem) => void;
  onToggleFavorite: (item: MediaItem) => void;
  onAddToPlaylist: (item: MediaItem) => void;
}

const DISCOVERY_TOPICS = [
  '4K Nature Documentary',
  'Live Music Sessions',
  'Tech & Science Explainers',
  'Cinema Trailers',
  'Developer Talks',
  'Ambient Focus Streams',
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  items,
  onNavigate,
  onQuickDiscoverSearch,
  onPlayItem,
  onToggleFavorite,
  onAddToPlaylist,
}) => {
  const [searchInput, setSearchInput] = useState('');

  const continueWatching = items.filter((item) => item.resumePositionSeconds > 5 && item.lastPlayedAt > 0).slice(0, 8);
  const recentlyPlayed = items.filter((item) => item.lastPlayedAt > 0).slice(0, 8);
  const favorites = items.filter((item) => item.isFavorite).slice(0, 8);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) {
      onNavigate('discover');
      return;
    }
    onQuickDiscoverSearch(q);
    setSearchInput('');
  };

  return (
    <div className="space-y-8 animate-rm-enter">
      <section
        className="rounded-3xl border p-5 sm:p-7"
        style={{
          backgroundColor: 'var(--rm-surface)',
          borderColor: 'var(--rm-border)',
        }}
      >
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight" style={{textWrap: 'balance'}}>
            Stream YouTube and direct video links in one private hub.
          </h1>
          <p className="mt-2 text-sm leading-relaxed" style={{color: 'var(--rm-text-muted)'}}>
            Search YouTube without an API key, play MP4 and HLS streams with gesture controls, and keep your entire library on this device.
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="mt-5 flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4"
              style={{color: 'var(--rm-text-muted)'}}
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search YouTube or paste a YouTube link..."
              className="w-full min-h-[46px] rounded-xl border pl-10 pr-4 text-sm outline-none transition-colors"
              style={{
                backgroundColor: 'var(--rm-bg)',
                borderColor: 'var(--rm-border)',
                color: 'var(--rm-text)',
              }}
            />
          </div>
          <button
            type="submit"
            className="min-h-[46px] px-5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 active:scale-[0.98] transition-transform"
            style={{
              backgroundColor: 'var(--rm-accent)',
              color: 'var(--rm-accent-contrast)',
            }}
          >
            Search YouTube
          </button>
        </form>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="min-h-[60px] flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition-transform active:scale-[0.99]"
            style={{
              backgroundColor: 'var(--rm-surface-2)',
              borderColor: 'var(--rm-border)',
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
                style={{backgroundColor: 'var(--rm-bg)', color: 'var(--rm-accent)'}}
              >
                <Compass className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">YouTube Discovery</p>
                <p className="text-xs truncate" style={{color: 'var(--rm-text-muted)'}}>
                  Search videos & play official embeds
                </p>
              </div>
            </div>
            <Play className="h-4 w-4 shrink-0" style={{color: 'var(--rm-accent)'}} />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('link-player')}
            className="min-h-[60px] flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition-transform active:scale-[0.99]"
            style={{
              backgroundColor: 'var(--rm-surface-2)',
              borderColor: 'var(--rm-border)',
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
                style={{backgroundColor: 'var(--rm-bg)', color: 'var(--rm-accent)'}}
              >
                <Link2 className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">Direct Link Player</p>
                <p className="text-xs truncate" style={{color: 'var(--rm-text-muted)'}}>
                  Stream MP4 & HLS (.m3u8) URLs
                </p>
              </div>
            </div>
            <Play className="h-4 w-4 shrink-0" style={{color: 'var(--rm-accent)'}} />
          </button>
        </div>
      </section>

      {continueWatching.length > 0 && (
        <section className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold tracking-tight flex items-center gap-2">
              <Play className="h-4 w-4" style={{color: 'var(--rm-accent)'}} />
              Continue Watching
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="text-xs font-semibold min-h-[36px] px-2"
              style={{color: 'var(--rm-accent)'}}
            >
              View Library
            </button>
          </div>
          <div className="flex gap-3.5 overflow-x-auto pb-2 no-scrollbar md:grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:overflow-visible">
            {continueWatching.map((item) => (
              <div key={item.id} className="shrink-0 md:shrink">
                <MediaCard
                  item={item}
                  compact
                  onPlay={onPlayItem}
                  onToggleFavorite={onToggleFavorite}
                  onAddToPlaylist={onAddToPlaylist}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {recentlyPlayed.length > 0 && (
        <section className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold tracking-tight flex items-center gap-2">
              <History className="h-4 w-4" style={{color: 'var(--rm-accent)'}} />
              Recently Played
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="text-xs font-semibold min-h-[36px] px-2"
              style={{color: 'var(--rm-accent)'}}
            >
              All History
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {recentlyPlayed.map((item) => (
              <MediaCard
                key={item.id}
                item={item}
                onPlay={onPlayItem}
                onToggleFavorite={onToggleFavorite}
                onAddToPlaylist={onAddToPlaylist}
              />
            ))}
          </div>
        </section>
      )}

      {favorites.length > 0 && (
        <section className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold tracking-tight flex items-center gap-2">
              <Heart className="h-4 w-4" style={{color: 'var(--rm-accent)'}} />
              Favorite Videos
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {favorites.map((item) => (
              <MediaCard
                key={item.id}
                item={item}
                onPlay={onPlayItem}
                onToggleFavorite={onToggleFavorite}
                onAddToPlaylist={onAddToPlaylist}
              />
            ))}
          </div>
        </section>
      )}

      {recentlyPlayed.length === 0 && favorites.length === 0 && (
        <section
          className="rounded-3xl border p-8 text-center"
          style={{
            backgroundColor: 'var(--rm-surface)',
            borderColor: 'var(--rm-border)',
          }}
        >
          <Film className="h-9 w-9 mx-auto" style={{color: 'var(--rm-accent)'}} />
          <h2 className="mt-3 font-display text-lg font-bold">Your personal media shelf is ready</h2>
          <p className="mt-1.5 text-sm max-w-md mx-auto" style={{color: 'var(--rm-text-muted)'}}>
            Videos you watch, favorite, or save from YouTube and Direct Link Player appear here automatically—stored privately on your device.
          </p>
        </section>
      )}

      <section className="space-y-3">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight">Discovery Topics</h2>
          <p className="text-xs mt-0.5" style={{color: 'var(--rm-text-muted)'}}>
            Jump directly into YouTube search by category
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {DISCOVERY_TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => onQuickDiscoverSearch(topic)}
              className="min-h-[42px] rounded-xl border px-4 py-2 text-xs font-semibold transition-colors hover:opacity-90 whitespace-nowrap"
              style={{
                backgroundColor: 'var(--rm-surface)',
                borderColor: 'var(--rm-border)',
                color: 'var(--rm-text)',
              }}
            >
              {topic}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
