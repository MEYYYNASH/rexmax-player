import React, {useState} from 'react';
import {ArrowLeft, Check, Edit3, FolderPlus, Heart, History, Link2, ListVideo, Trash2, X} from 'lucide-react';
import type {MediaItem, Playlist} from '../types/media';
import {MediaCard} from '../components/MediaCard';

type LibraryTab = 'favorites' | 'playlists' | 'history' | 'saved-links';

interface LibraryScreenProps {
  items: MediaItem[];
  playlists: Playlist[];
  onPlayItem: (item: MediaItem) => void;
  onToggleFavorite: (item: MediaItem) => void;
  onAddToPlaylist: (item: MediaItem) => void;
  onCreatePlaylist: (name: string) => void;
  onRenamePlaylist: (playlistId: string, newName: string) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onRemoveFromPlaylist: (playlistId: string, itemId: string) => void;
  onClearWatchHistory: () => void;
  onDeleteSavedLink: (id: string) => void;
}

export const LibraryScreen: React.FC<LibraryScreenProps> = ({
  items,
  playlists,
  onPlayItem,
  onToggleFavorite,
  onAddToPlaylist,
  onCreatePlaylist,
  onRenamePlaylist,
  onDeletePlaylist,
  onRemoveFromPlaylist,
  onClearWatchHistory,
  onDeleteSavedLink,
}) => {
  const [activeTab, setActiveTab] = useState<LibraryTab>('favorites');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);

  const favorites = items.filter((item) => item.isFavorite);
  const historyItems = items.filter((item) => item.lastPlayedAt > 0).sort((a, b) => b.lastPlayedAt - a.lastPlayedAt);
  const savedLinks = items.filter((item) => item.isSavedLink);

  const selectedPlaylist = playlists.find((p) => p.id === selectedPlaylistId) || null;
  const selectedPlaylistItems = selectedPlaylist
    ? selectedPlaylist.itemIds
        .map((id) => items.find((it) => it.id === id))
        .filter((it): it is MediaItem => Boolean(it))
    : [];

  const handleCreatePlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPlaylistName.trim();
    if (!trimmed) return;
    onCreatePlaylist(trimmed);
    setNewPlaylistName('');
  };

  const tabs: Array<{id: LibraryTab; label: string; count: number}> = [
    {id: 'favorites', label: 'Favorites', count: favorites.length},
    {id: 'playlists', label: 'Playlists', count: playlists.length},
    {id: 'history', label: 'History', count: historyItems.length},
    {id: 'saved-links', label: 'Saved Links', count: savedLinks.length},
  ];

  return (
    <div className="space-y-6 animate-rm-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight">Local Library</h1>
          <p className="text-xs sm:text-sm mt-0.5" style={{color: 'var(--rm-text-muted)'}}>
            Stored on this device and available offline
          </p>
        </div>

        <div
          className="flex items-center gap-1 p-1 rounded-xl border overflow-x-auto no-scrollbar"
          style={{backgroundColor: 'var(--rm-surface)', borderColor: 'var(--rm-border)'}}
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setSelectedPlaylistId(null);
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors shrink-0"
                style={{
                  backgroundColor: active ? 'var(--rm-accent)' : 'transparent',
                  color: active ? 'var(--rm-accent-contrast)' : 'var(--rm-text-muted)',
                }}
              >
                {tab.label} <span className="font-mono-num opacity-80">{tab.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'favorites' && (
        <div>
          {favorites.length === 0 ? (
            <EmptyBox
              icon={<Heart className="h-8 w-8" style={{color: 'var(--rm-accent)'}} />}
              title="No favorite videos yet"
              subtitle="Tap the heart icon on any YouTube video or direct stream to save it here."
            />
          ) : (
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
          )}
        </div>
      )}

      {activeTab === 'playlists' && !selectedPlaylist && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreatePlaylist}
            className="rounded-2xl border p-4 flex flex-col sm:flex-row gap-2.5"
            style={{backgroundColor: 'var(--rm-surface)', borderColor: 'var(--rm-border)'}}
          >
            <input
              type="text"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              placeholder="New playlist name"
              maxLength={48}
              className="flex-1 min-h-[44px] rounded-xl border px-3.5 text-sm outline-none"
              style={{
                backgroundColor: 'var(--rm-bg)',
                borderColor: 'var(--rm-border)',
                color: 'var(--rm-text)',
              }}
            />
            <button
              type="submit"
              disabled={!newPlaylistName.trim()}
              className="min-h-[44px] px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-45 whitespace-nowrap shrink-0"
              style={{
                backgroundColor: 'var(--rm-accent)',
                color: 'var(--rm-accent-contrast)',
              }}
            >
              <FolderPlus className="h-4 w-4" />
              Create Playlist
            </button>
          </form>

          {playlists.length === 0 ? (
            <EmptyBox
              icon={<ListVideo className="h-8 w-8" style={{color: 'var(--rm-accent)'}} />}
              title="No custom playlists"
              subtitle="Create a playlist above to organize your favorite streams and tutorials."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {playlists.map((pl) => (
                <div
                  key={pl.id}
                  className="rounded-2xl border p-4 flex flex-col justify-between gap-4"
                  style={{backgroundColor: 'var(--rm-surface)', borderColor: 'var(--rm-border)'}}
                >
                  {renamingId === pl.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (renameValue.trim()) {
                          onRenamePlaylist(pl.id, renameValue.trim());
                        }
                        setRenamingId(null);
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        autoFocus
                        className="flex-1 min-h-[40px] rounded-xl border px-3 text-sm outline-none"
                        style={{
                          backgroundColor: 'var(--rm-bg)',
                          borderColor: 'var(--rm-border)',
                          color: 'var(--rm-text)',
                        }}
                      />
                      <button
                        type="submit"
                        aria-label="Save playlist name"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl"
                        style={{backgroundColor: 'var(--rm-accent)', color: 'var(--rm-accent-contrast)'}}
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setRenamingId(null)}
                        aria-label="Cancel rename"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl"
                        style={{color: 'var(--rm-text-muted)'}}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedPlaylistId(pl.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <h3 className="font-display text-base font-bold truncate">{pl.name}</h3>
                        <p className="mt-1 text-xs font-mono-num" style={{color: 'var(--rm-text-muted)'}}>
                          {pl.itemIds.length} {pl.itemIds.length === 1 ? 'video' : 'videos'}
                        </p>
                      </button>
                      <div className="flex items-center shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(pl.id);
                            setRenameValue(pl.name);
                          }}
                          aria-label="Rename playlist"
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl"
                          style={{color: 'var(--rm-text-muted)'}}
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePlaylist(pl.id)}
                          aria-label="Delete playlist"
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:text-red-400"
                          style={{color: 'var(--rm-text-muted)'}}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedPlaylistId(pl.id)}
                    className="min-h-[40px] w-full rounded-xl text-xs font-semibold"
                    style={{backgroundColor: 'var(--rm-surface-2)', color: 'var(--rm-accent)'}}
                  >
                    Open Playlist
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'playlists' && selectedPlaylist && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSelectedPlaylistId(null)}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl px-3 text-sm font-semibold"
              style={{backgroundColor: 'var(--rm-surface)', color: 'var(--rm-text)'}}
            >
              <ArrowLeft className="h-4 w-4" />
              All Playlists
            </button>
            <h2 className="font-display text-lg font-bold truncate">{selectedPlaylist.name}</h2>
          </div>

          {selectedPlaylistItems.length === 0 ? (
            <EmptyBox
              icon={<ListVideo className="h-8 w-8" style={{color: 'var(--rm-accent)'}} />}
              title="This playlist is empty"
              subtitle="Use the + playlist button on any video card or player to add items here."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {selectedPlaylistItems.map((item) => (
                <div key={item.id} className="relative">
                  <MediaCard
                    item={item}
                    onPlay={onPlayItem}
                    onToggleFavorite={onToggleFavorite}
                    onAddToPlaylist={onAddToPlaylist}
                  />
                  <button
                    type="button"
                    onClick={() => onRemoveFromPlaylist(selectedPlaylist.id, item.id)}
                    aria-label="Remove from playlist"
                    className="absolute top-2.5 right-2.5 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl bg-black/75 text-white hover:bg-red-600 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-4">
          {historyItems.length > 0 && (
            <div className="flex items-center justify-end">
              {!confirmClearHistory ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearHistory(true)}
                  className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border px-4 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--rm-surface)',
                    borderColor: 'var(--rm-border)',
                    color: 'var(--rm-text)',
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear Watch History
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs" style={{color: 'var(--rm-text-muted)'}}>
                    Clear all watch history?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearWatchHistory();
                      setConfirmClearHistory(false);
                    }}
                    className="min-h-[38px] rounded-xl bg-red-600 px-3.5 text-xs font-semibold text-white"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearHistory(false)}
                    className="min-h-[38px] rounded-xl border px-3 text-xs font-semibold"
                    style={{borderColor: 'var(--rm-border)', color: 'var(--rm-text)'}}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}

          {historyItems.length === 0 ? (
            <EmptyBox
              icon={<History className="h-8 w-8" style={{color: 'var(--rm-accent)'}} />}
              title="No watch history"
              subtitle="Videos you play on REX MAX are logged locally here with resume positions."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {historyItems.map((item) => (
                <MediaCard
                  key={item.id}
                  item={item}
                  onPlay={onPlayItem}
                  onToggleFavorite={onToggleFavorite}
                  onAddToPlaylist={onAddToPlaylist}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'saved-links' && (
        <div>
          {savedLinks.length === 0 ? (
            <EmptyBox
              icon={<Link2 className="h-8 w-8" style={{color: 'var(--rm-accent)'}} />}
              title="No saved direct links"
              subtitle="Save direct MP4 or HLS (.m3u8) URLs from the Link Player screen."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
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
                    aria-label="Delete saved link"
                    className="absolute top-2.5 right-2.5 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl bg-black/75 text-white hover:bg-red-600 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const EmptyBox: React.FC<{icon: React.ReactNode; title: string; subtitle: string}> = ({icon, title, subtitle}) => (
  <div
    className="rounded-3xl border p-8 text-center animate-rm-enter"
    style={{backgroundColor: 'var(--rm-surface)', borderColor: 'var(--rm-border)'}}
  >
    <div className="flex justify-center">{icon}</div>
    <h2 className="mt-3 font-display text-base font-bold">{title}</h2>
    <p className="mt-1 text-sm max-w-md mx-auto" style={{color: 'var(--rm-text-muted)'}}>
      {subtitle}
    </p>
  </div>
);
