import React, {useState} from 'react';
import {Film, Heart, ListPlus, Play} from 'lucide-react';
import type {MediaItem} from '../types/media';
import {formatDuration, formatRelativeTime} from '../utils/url';

interface MediaCardProps {
  item: MediaItem;
  onPlay: (item: MediaItem) => void;
  onToggleFavorite: (item: MediaItem) => void;
  onAddToPlaylist: (item: MediaItem) => void;
  compact?: boolean;
}

export const MediaCard: React.FC<MediaCardProps> = ({
  item,
  onPlay,
  onToggleFavorite,
  onAddToPlaylist,
  compact = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const progressRatio =
    item.durationSeconds && item.durationSeconds > 0 && item.resumePositionSeconds > 4
      ? Math.min(1, item.resumePositionSeconds / item.durationSeconds)
      : 0;

  const metaParts: string[] = [];
  if (item.channel) metaParts.push(item.channel);
  if (item.sourceType === 'direct') metaParts.push('Direct Stream');
  else metaParts.push('YouTube');
  if (item.lastPlayedAt > 0) metaParts.push(formatRelativeTime(item.lastPlayedAt));

  return (
    <article
      className={`group rounded-2xl border overflow-hidden transition-transform duration-150 ${
        compact ? 'w-64 shrink-0' : 'w-full'
      }`}
      style={{
        backgroundColor: 'var(--rm-surface)',
        borderColor: 'var(--rm-border)',
      }}
    >
      <button
        type="button"
        onClick={() => onPlay(item)}
        className="relative block w-full aspect-video overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{backgroundColor: 'var(--rm-surface-2)'}}
      >
        {item.thumbnailUrl && !imgFailed ? (
          <img
            src={item.thumbnailUrl}
            alt={item.title}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center gap-2 px-4 text-center bg-gradient-to-br from-[#0F1B2E] via-[#121927] to-[#0E2B2F]">
            <Film className="h-7 w-7" style={{color: 'var(--rm-accent)'}} />
            <span className="text-xs font-medium line-clamp-2 text-[#CBD5E1]">{item.title}</span>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />

        <span
          className="absolute bottom-2.5 left-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full shadow-md transition-transform group-hover:scale-105"
          style={{
            backgroundColor: 'var(--rm-accent)',
            color: 'var(--rm-accent-contrast)',
          }}
          aria-hidden="true"
        >
          <Play className="h-4 w-4 fill-current ml-0.5" />
        </span>

        {(item.durationText || (item.durationSeconds && item.durationSeconds > 0)) && (
          <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/80 px-1.5 py-0.5 text-[11px] font-medium text-white font-mono-num">
            {item.durationText || formatDuration(item.durationSeconds ?? 0)}
          </span>
        )}

        {progressRatio > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
            <div
              className="h-full"
              style={{
                width: `${Math.round(progressRatio * 100)}%`,
                backgroundColor: 'var(--rm-accent)',
              }}
            />
          </div>
        )}
      </button>

      <div className="p-3.5 flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onPlay(item)}
          className="min-w-0 flex-1 text-left focus-visible:outline-2"
        >
          <h3 className="text-sm font-semibold leading-snug line-clamp-2" style={{color: 'var(--rm-text)'}}>
            {item.title}
          </h3>
          <p className="mt-1 text-xs truncate" style={{color: 'var(--rm-text-muted)'}}>
            {metaParts.join(' · ')}
          </p>
          {item.resumePositionSeconds > 5 && (
            <p className="mt-1 text-[11px] font-medium font-mono-num" style={{color: 'var(--rm-accent)'}}>
              Resume at {formatDuration(item.resumePositionSeconds)}
            </p>
          )}
        </button>

        <div className="flex items-center shrink-0 -mr-1.5">
          <button
            type="button"
            onClick={() => onToggleFavorite(item)}
            aria-label={item.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors"
            style={{color: item.isFavorite ? 'var(--rm-accent)' : 'var(--rm-text-muted)'}}
          >
            <Heart className={`h-4 w-4 ${item.isFavorite ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => onAddToPlaylist(item)}
            aria-label="Add to playlist"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors"
            style={{color: 'var(--rm-text-muted)'}}
          >
            <ListPlus className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
};
