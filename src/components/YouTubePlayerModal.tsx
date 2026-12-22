import React, {useRef, useState} from 'react';
import {ArrowLeft, ExternalLink, Heart, ListPlus, Maximize, WifiOff} from 'lucide-react';
import type {MediaItem} from '../types/media';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

interface YouTubePlayerModalProps {
  item: MediaItem;
  autoRotateFullscreen: boolean;
  onToggleFavorite: (item: MediaItem) => void;
  onAddToPlaylist: (item: MediaItem) => void;
  onClose: () => void;
}

export const YouTubePlayerModal: React.FC<YouTubePlayerModalProps> = ({
  item,
  autoRotateFullscreen,
  onToggleFavorite,
  onAddToPlaylist,
  onClose,
}) => {
  const isOnline = useOnlineStatus();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [embedBlockedNotice, setEmbedBlockedNotice] = useState(false);

  const videoId = item.youtubeId || '';
  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;

  const requestLandscapeFullscreen = async () => {
    const el = stageRef.current;
    if (!el) return;
    try {
      await el.requestFullscreen();
      if (autoRotateFullscreen && screen.orientation && 'lock' in screen.orientation) {
        await (screen.orientation as ScreenOrientation & {lock: (o: string) => Promise<void>})
          .lock('landscape')
          .catch(() => {});
      }
    } catch {
      // Ignore if fullscreen denied
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col animate-rm-enter"
      style={{backgroundColor: 'var(--rm-bg)', color: 'var(--rm-text)'}}
    >
      <header
        className="flex items-center justify-between gap-3 px-3 sm:px-6 py-2.5 border-b pt-safe"
        style={{backgroundColor: 'var(--rm-surface)', borderColor: 'var(--rm-border)'}}
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close YouTube player"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-semibold truncate">{item.title}</h2>
            <p className="text-xs truncate" style={{color: 'var(--rm-text-muted)'}}>
              {item.channel} · Official YouTube Player
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onToggleFavorite(item)}
            aria-label={item.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl"
            style={{color: item.isFavorite ? 'var(--rm-accent)' : 'var(--rm-text-muted)'}}
          >
            <Heart className={`h-5 w-5 ${item.isFavorite ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => onAddToPlaylist(item)}
            aria-label="Add to playlist"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl"
            style={{color: 'var(--rm-text-muted)'}}
          >
            <ListPlus className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => void requestLandscapeFullscreen()}
            aria-label="Fullscreen player"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl"
            style={{color: 'var(--rm-text-muted)'}}
          >
            <Maximize className="h-5 w-5" />
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto flex flex-col items-center justify-start p-3 sm:p-6">
        <div ref={stageRef} className="w-full max-w-5xl aspect-video rounded-2xl overflow-hidden bg-black border" style={{borderColor: 'var(--rm-border)'}}>
          {!isOnline ? (
            <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center text-white">
              <WifiOff className="h-9 w-9 text-amber-400" />
              <p className="mt-3 font-display text-base font-bold">No Internet Connection</p>
              <p className="mt-1 text-sm text-[#929EAF]">YouTube streaming requires an active internet connection.</p>
            </div>
          ) : (
            <iframe
              title={item.title}
              src={embedUrl}
              className="h-full w-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
              onError={() => setEmbedBlockedNotice(true)}
            />
          )}
        </div>

        <div
          className="mt-4 w-full max-w-5xl rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{backgroundColor: 'var(--rm-surface)', borderColor: 'var(--rm-border)'}}
        >
          <div className="min-w-0">
            <h3 className="text-sm font-semibold">{item.title}</h3>
            <p className="text-xs mt-1" style={{color: 'var(--rm-text-muted)'}}>
              {embedBlockedNotice
                ? 'Embedding may be disabled by the video owner. Open directly on YouTube below.'
                : 'If the creator disabled embedded playback, you can watch this video directly on YouTube.'}
            </p>
          </div>
          <a
            href={watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
            style={{
              backgroundColor: 'var(--rm-surface-2)',
              color: 'var(--rm-accent)',
            }}
          >
            <ExternalLink className="h-4 w-4" />
            Watch on YouTube
          </a>
        </div>
      </main>
    </div>
  );
};
