import React, {useEffect, useState} from 'react';
import {
  AlertCircle,
  Clock,
  Compass,
  ExternalLink,
  Heart,
  ListPlus,
  Loader2,
  Play,
  Search,
  Trash2,
  WifiOff,
} from 'lucide-react';
import type {MediaItem, SearchHistoryEntry, YouTubeSearchResult} from '../types/media';
import {extractYouTubeId} from '../utils/url';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

interface DiscoverScreenProps {
  pendingQuery: string | null;
  onConsumePendingQuery: () => void;
  searchHistory: SearchHistoryEntry[];
  items: MediaItem[];
  onRecordSearch: (query: string) => void;
  onClearSearchHistory: () => void;
  onPlayYouTube: (video: {videoId: string; title: string; channel: string; thumbnailUrl: string; durationText?: string}) => void;
  onToggleFavoriteFromSearch: (video: {
    videoId: string;
    title: string;
    channel: string;
    thumbnailUrl: string;
    durationText?: string;
  }) => void;
  onAddToPlaylistFromSearch: (video: {
    videoId: string;
    title: string;
    channel: string;
    thumbnailUrl: string;
    durationText?: string;
  }) => void;
}

const SUGGESTIONS = ['4K Nature', 'Music Acoustic', 'Science Documentary', 'Android Jetpack', 'Lo-fi Radio', 'Space Exploration'];

export const DiscoverScreen: React.FC<DiscoverScreenProps> = ({
  pendingQuery,
  onConsumePendingQuery,
  searchHistory,
  items,
  onRecordSearch,
  onClearSearchHistory,
  onPlayYouTube,
  onToggleFavoriteFromSearch,
  onAddToPlaylistFromSearch,
}) => {
  const isOnline = useOnlineStatus();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<YouTubeSearchResult[]>([]);
  const [activeSearchTerm, setActiveSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);

  const runSearch = async (rawInput: string) => {
    const trimmed = rawInput.trim();
    if (!trimmed) return;

    setQuery(trimmed);
    setErrorMsg(null);
    setFallbackUrl(null);

    if (!isOnline) {
      setErrorMsg('No internet connection. Connect to search YouTube or resolve video links.');
      return;
    }

    const directYtId = extractYouTubeId(trimmed);
    if (directYtId) {
      setLoading(true);
      try {
        const res = await fetch(`/api/youtube/oembed?url=${encodeURIComponent(trimmed)}`);
        const data = (await res.json()) as {
          videoId?: string;
          title?: string;
          channel?: string;
          thumbnailUrl?: string;
        };
        onRecordSearch(trimmed);
        onPlayYouTube({
          videoId: data.videoId || directYtId,
          title: data.title || `YouTube Video (${directYtId})`,
          channel: data.channel || 'YouTube',
          thumbnailUrl: data.thumbnailUrl || `https://i.ytimg.com/vi/${directYtId}/hqdefault.jpg`,
        });
      } catch {
        onPlayYouTube({
          videoId: directYtId,
          title: `YouTube Video (${directYtId})`,
          channel: 'YouTube',
          thumbnailUrl: `https://i.ytimg.com/vi/${directYtId}/hqdefault.jpg`,
        });
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    setActiveSearchTerm(trimmed);
    onRecordSearch(trimmed);

    try {
      const res = await fetch(`/api/youtube/search?q=${encodeURIComponent(trimmed)}`);
      const payload = (await res.json()) as {
        results?: YouTubeSearchResult[];
        error?: string;
        fallbackUrl?: string;
      };
      if (!res.ok) {
        setResults([]);
        setErrorMsg(payload.error || 'YouTube search is currently unavailable.');
        setFallbackUrl(payload.fallbackUrl || `https://www.youtube.com/results?search_query=${encodeURIComponent(trimmed)}`);
        return;
      }
      setResults(payload.results ?? []);
      setFallbackUrl(payload.fallbackUrl ?? null);
    } catch {
      setResults([]);
      setErrorMsg('Network error contacting YouTube search.');
      setFallbackUrl(`https://www.youtube.com/results?search_query=${encodeURIComponent(trimmed)}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (pendingQuery) {
      const q = pendingQuery;
      onConsumePendingQuery();
      void runSearch(q);
    }
  }, [pendingQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch(query);
  };

  const isVideoFav = (videoId: string) => items.some((it) => it.id === `yt:${videoId}` && it.isFavorite);

  return (
    <div className="space-y-6 animate-rm-enter">
      <section
        className="rounded-3xl border p-5 sm:p-6"
        style={{backgroundColor: 'var(--rm-surface)', borderColor: 'var(--rm-border)'}}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight">Discover on YouTube</h1>
            <p className="text-xs sm:text-sm mt-1" style={{color: 'var(--rm-text-muted)'}}>
              Search videos or paste any YouTube URL / video ID to open the official embedded player.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4"
              style={{color: 'var(--rm-text-muted)'}}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search YouTube or paste youtu.be / youtube.com link"
              className="w-full min-h-[46px] rounded-xl border pl-10 pr-4 text-sm outline-none"
              style={{
                backgroundColor: 'var(--rm-bg)',
                borderColor: 'var(--rm-border)',
                color: 'var(--rm-text)',
              }}
            />
          </div>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="min-h-[46px] px-5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 whitespace-nowrap shrink-0"
            style={{
              backgroundColor: 'var(--rm-accent)',
              color: 'var(--rm-accent-contrast)',
            }}
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Compass className="h-4 w-4" />}
            Search
          </button>
        </form>

        <div className="mt-4 space-y-3">
          {searchHistory.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium" style={{color: 'var(--rm-text-muted)'}}>
                  Recent Searches
                </span>
                <button
                  type="button"
                  onClick={onClearSearchHistory}
                  className="text-xs font-medium inline-flex items-center gap-1 min-h-[32px] px-2"
                  style={{color: 'var(--rm-text-muted)'}}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {searchHistory.slice(0, 8).map((entry) => (
                  <button
                    key={entry.query}
                    type="button"
                    onClick={() => void runSearch(entry.query)}
                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium whitespace-nowrap"
                    style={{
                      backgroundColor: 'var(--rm-bg)',
                      borderColor: 'var(--rm-border)',
                      color: 'var(--rm-text)',
                    }}
                  >
                    <Clock className="h-3.5 w-3.5" style={{color: 'var(--rm-text-muted)'}} />
                    {entry.query}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <span className="block text-xs font-medium mb-1.5" style={{color: 'var(--rm-text-muted)'}}>
              Suggestions
            </span>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => void runSearch(term)}
                  className="min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-medium whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--rm-surface-2)',
                    borderColor: 'var(--rm-border)',
                    color: 'var(--rm-text)',
                  }}
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {!isOnline && (
        <div
          className="rounded-2xl border p-6 text-center"
          style={{backgroundColor: 'var(--rm-surface)', borderColor: 'var(--rm-border)'}}
        >
          <WifiOff className="h-8 w-8 mx-auto" style={{color: 'var(--rm-warning)'}} />
          <h2 className="mt-3 font-display text-base font-bold">You are offline</h2>
          <p className="mt-1 text-sm" style={{color: 'var(--rm-text-muted)'}}>
            YouTube discovery requires an internet connection. Your local Library remains available.
          </p>
        </div>
      )}

      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="rounded-2xl border overflow-hidden animate-pulse"
              style={{backgroundColor: 'var(--rm-surface)', borderColor: 'var(--rm-border)'}}
            >
              <div className="aspect-video" style={{backgroundColor: 'var(--rm-surface-2)'}} />
              <div className="p-4 space-y-2">
                <div className="h-4 w-4/5 rounded" style={{backgroundColor: 'var(--rm-surface-2)'}} />
                <div className="h-3 w-1/2 rounded" style={{backgroundColor: 'var(--rm-surface-2)'}} />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && errorMsg && (
        <div
          className="rounded-2xl border p-6 text-center space-y-3"
          style={{backgroundColor: 'var(--rm-surface)', borderColor: 'var(--rm-border)'}}
        >
          <AlertCircle className="h-8 w-8 mx-auto" style={{color: 'var(--rm-warning)'}} />
          <h2 className="font-display text-base font-bold">YouTube Search Notice</h2>
          <p className="text-sm max-w-md mx-auto" style={{color: 'var(--rm-text-muted)'}}>
            {errorMsg}
          </p>
          {fallbackUrl && (
            <a
              href={fallbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--rm-accent)',
                color: 'var(--rm-accent-contrast)',
              }}
            >
              <ExternalLink className="h-4 w-4" />
              Open Search on YouTube
            </a>
          )}
        </div>
      )}

      {!loading && !errorMsg && activeSearchTerm && results.length === 0 && (
        <div
          className="rounded-2xl border p-8 text-center"
          style={{backgroundColor: 'var(--rm-surface)', borderColor: 'var(--rm-border)'}}
        >
          <Search className="h-8 w-8 mx-auto" style={{color: 'var(--rm-text-muted)'}} />
          <h2 className="mt-3 font-display text-base font-bold">No matching videos found</h2>
          <p className="mt-1 text-sm" style={{color: 'var(--rm-text-muted)'}}>
            Try different keywords for &ldquo;{activeSearchTerm}&rdquo; or paste a direct YouTube link.
          </p>
        </div>
      )}

      {!loading && results.length > 0 && (
        <section className="space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base sm:text-lg font-bold truncate">
              Results for &ldquo;{activeSearchTerm}&rdquo;
            </h2>
            {fallbackUrl && (
              <a
                href={fallbackUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                style={{color: 'var(--rm-accent)'}}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open on YouTube
              </a>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {results.map((video) => {
              const fav = isVideoFav(video.videoId);
              const metaParts = [video.channel, video.viewsText, video.publishedText].filter(Boolean);
              return (
                <article
                  key={video.videoId}
                  className="group rounded-2xl border overflow-hidden"
                  style={{backgroundColor: 'var(--rm-surface)', borderColor: 'var(--rm-border)'}}
                >
                  <button
                    type="button"
                    onClick={() => onPlayYouTube(video)}
                    className="relative block w-full aspect-video overflow-hidden text-left"
                    style={{backgroundColor: 'var(--rm-surface-2)'}}
                  >
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                    <span
                      className="absolute bottom-2.5 left-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full shadow-md"
                      style={{
                        backgroundColor: 'var(--rm-accent)',
                        color: 'var(--rm-accent-contrast)',
                      }}
                    >
                      <Play className="h-4 w-4 fill-current ml-0.5" />
                    </span>
                    {video.durationText && (
                      <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/80 px-1.5 py-0.5 text-[11px] font-medium text-white font-mono-num">
                        {video.durationText}
                      </span>
                    )}
                  </button>

                  <div className="p-3.5 flex items-start justify-between gap-2">
                    <button type="button" onClick={() => onPlayYouTube(video)} className="min-w-0 flex-1 text-left">
                      <h3 className="text-sm font-semibold leading-snug line-clamp-2">{video.title}</h3>
                      <p className="mt-1 text-xs truncate" style={{color: 'var(--rm-text-muted)'}}>
                        {metaParts.join(' · ')}
                      </p>
                    </button>

                    <div className="flex items-center shrink-0 -mr-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleFavoriteFromSearch(video)}
                        aria-label={fav ? 'Remove from favorites' : 'Add to favorites'}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl"
                        style={{color: fav ? 'var(--rm-accent)' : 'var(--rm-text-muted)'}}
                      >
                        <Heart className={`h-4 w-4 ${fav ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onAddToPlaylistFromSearch(video)}
                        aria-label="Add to playlist"
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl"
                        style={{color: 'var(--rm-text-muted)'}}
                      >
                        <ListPlus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
