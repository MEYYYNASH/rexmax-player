import React, {useMemo, useState} from 'react';
import {AlertTriangle, BookmarkPlus, CheckCircle2, Link2, Play, ShieldCheck, Trash2} from 'lucide-react';
import type {MediaItem} from '../types/media';
import {validateDirectVideoUrl} from '../utils/url';
import {MediaCard} from '../components/MediaCard';

interface LinkPlayerScreenProps {
  savedLinks: MediaItem[];
  onPlayDirectUrl: (url: string, title: string, saveToLibrary: boolean) => void;
  onSaveDirectLink: (url: string, title: string) => void;
  onDeleteSavedLink: (id: string) => void;
  onPlayItem: (item: MediaItem) => void;
  onToggleFavorite: (item: MediaItem) => void;
  onAddToPlaylist: (item: MediaItem) => void;
}

export const LinkPlayerScreen: React.FC<LinkPlayerScreenProps> = ({
  savedLinks,
  onPlayDirectUrl,
  onSaveDirectLink,
  onDeleteSavedLink,
  onPlayItem,
  onToggleFavorite,
  onAddToPlaylist,
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [touched, setTouched] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const validation = useMemo(() => validateDirectVideoUrl(urlInput), [urlInput]);

  const deriveTitle = () => {
    if (titleInput.trim()) return titleInput.trim();
    try {
      const parsed = new URL(validation.normalizedUrl);
      const filePart = parsed.pathname.split('/').filter(Boolean).pop();
      return filePart ? decodeURIComponent(filePart) : parsed.hostname;
    } catch {
      return 'Direct Stream';
    }
  };

  const handlePlay = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!validation.valid) return;
    onPlayDirectUrl(validation.normalizedUrl, deriveTitle(), false);
  };

  const handleSave = () => {
    setTouched(true);
    if (!validation.valid) return;
    onSaveDirectLink(validation.normalizedUrl, deriveTitle());
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 1800);
  };

  return (
    <div className="space-y-6 animate-rm-enter">
      <section
        className="rounded-3xl border p-5 sm:p-7"
        style={{backgroundColor: 'var(--rm-surface)', borderColor: 'var(--rm-border)'}}
      >
        <div className="max-w-2xl">
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight">Direct Link Player</h1>
          <p className="mt-1 text-xs sm:text-sm" style={{color: 'var(--rm-text-muted)'}}>
            Stream compatible HTTPS MP4, HLS (.m3u8), or WebM video URLs you are authorized to access, with gesture brightness/volume, speed, subtitle, and resume support.
          </p>
        </div>

        <form onSubmit={handlePlay} className="mt-5 space-y-3.5">
          <div>
            <label htmlFor="direct-url-input" className="block text-xs font-semibold mb-1.5" style={{color: 'var(--rm-text-muted)'}}>
              Video Stream URL
            </label>
            <div className="relative">
              <Link2
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4"
                style={{color: 'var(--rm-text-muted)'}}
              />
              <input
                id="direct-url-input"
                type="url"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  if (!touched) setTouched(true);
                }}
                placeholder="https://example.com/stream/video.m3u8 or .mp4"
                className="w-full min-h-[46px] rounded-xl border pl-10 pr-4 text-sm outline-none font-mono-num"
                style={{
                  backgroundColor: 'var(--rm-bg)',
                  borderColor: touched && urlInput && !validation.valid ? 'var(--rm-danger)' : 'var(--rm-border)',
                  color: 'var(--rm-text)',
                }}
              />
            </div>

            {touched && urlInput.trim() && !validation.valid && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium" style={{color: 'var(--rm-danger)'}}>
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                {validation.error}
              </p>
            )}

            {validation.valid && !validation.isHttps && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium" style={{color: 'var(--rm-warning)'}}>
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                HTTP stream detected. HTTPS URLs are strongly recommended for secure playback inside PWAs.
              </p>
            )}

            {validation.valid && validation.isHttps && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium" style={{color: 'var(--rm-accent)'}}>
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                Valid HTTPS URL · Detected format: {validation.format.toUpperCase()}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="direct-title-input" className="block text-xs font-semibold mb-1.5" style={{color: 'var(--rm-text-muted)'}}>
              Title (Optional)
            </label>
            <input
              id="direct-title-input"
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              placeholder="Give this stream a memorable name"
              maxLength={80}
              className="w-full min-h-[46px] rounded-xl border px-3.5 text-sm outline-none"
              style={{
                backgroundColor: 'var(--rm-bg)',
                borderColor: 'var(--rm-border)',
                color: 'var(--rm-text)',
              }}
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="submit"
              disabled={!validation.valid}
              className="min-h-[46px] flex-1 sm:flex-initial px-6 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-45 active:scale-[0.98] transition-transform whitespace-nowrap"
              style={{
                backgroundColor: 'var(--rm-accent)',
                color: 'var(--rm-accent-contrast)',
              }}
            >
              <Play className="h-4 w-4 fill-current" />
              Play Stream
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={!validation.valid}
              className="min-h-[46px] px-5 rounded-xl border text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-45 whitespace-nowrap"
              style={{
                backgroundColor: 'var(--rm-surface-2)',
                borderColor: 'var(--rm-border)',
                color: 'var(--rm-text)',
              }}
            >
              {savedFeedback ? <CheckCircle2 className="h-4 w-4" style={{color: 'var(--rm-accent)'}} /> : <BookmarkPlus className="h-4 w-4" />}
              {savedFeedback ? 'Saved to Library' : 'Save Link'}
            </button>
          </div>
        </form>
      </section>

      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold tracking-tight">Saved Direct Links</h2>
          <span className="text-xs font-mono-num" style={{color: 'var(--rm-text-muted)'}}>
            {savedLinks.length} {savedLinks.length === 1 ? 'link' : 'links'}
          </span>
        </div>

        {savedLinks.length === 0 ? (
          <div
            className="rounded-2xl border p-7 text-center"
            style={{backgroundColor: 'var(--rm-surface)', borderColor: 'var(--rm-border)'}}
          >
            <Link2 className="h-8 w-8 mx-auto" style={{color: 'var(--rm-text-muted)'}} />
            <p className="mt-2.5 text-sm font-semibold">No saved stream links yet</p>
            <p className="mt-1 text-xs" style={{color: 'var(--rm-text-muted)'}}>
              Paste any direct MP4 or HLS (.m3u8) URL above and tap Save Link for quick access.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedLinks.map((item) => (
              <div key={item.id} className="relative">
                <MediaCard
                  item={item}
                  onPlay={onPlayItem}
                  onToggleFavorite={onToggleFavorite}
                  onAddToPlaylist={onAddToPlaylist}
                />
                <button
                  type="button"
                  onClick={() => onDeleteSavedLink(item.id)}
                  aria-label="Remove saved link"
                  className="absolute top-2.5 right-2.5 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl bg-black/75 text-white hover:bg-red-600 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
