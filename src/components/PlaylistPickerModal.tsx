import React, {useState} from 'react';
import {Check, FolderPlus, X} from 'lucide-react';
import type {MediaItem, Playlist} from '../types/media';

interface PlaylistPickerModalProps {
  item: MediaItem;
  playlists: Playlist[];
  onToggleItemInPlaylist: (playlistId: string, item: MediaItem) => void;
  onCreatePlaylist: (name: string, initialItem?: MediaItem) => void;
  onClose: () => void;
}

export const PlaylistPickerModal: React.FC<PlaylistPickerModalProps> = ({
  item,
  playlists,
  onToggleItemInPlaylist,
  onCreatePlaylist,
  onClose,
}) => {
  const [newName, setNewName] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onCreatePlaylist(trimmed, item);
    setNewName('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border shadow-2xl overflow-hidden animate-rm-enter"
        style={{
          backgroundColor: 'var(--rm-surface)',
          borderColor: 'var(--rm-border)',
          color: 'var(--rm-text)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="h-1.5 w-10 rounded-full bg-slate-500/40" />
        </div>

        <div className="flex items-center justify-between px-5 pt-3 pb-3 border-b" style={{borderColor: 'var(--rm-border)'}}>
          <div className="min-w-0 pr-3">
            <h2 className="font-display text-base font-bold">Save to Playlist</h2>
            <p className="text-xs truncate mt-0.5" style={{color: 'var(--rm-text-muted)'}}>
              {item.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close playlist modal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl shrink-0"
            style={{color: 'var(--rm-text-muted)'}}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-64 overflow-y-auto px-3 py-2">
          {playlists.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm" style={{color: 'var(--rm-text-muted)'}}>
              No playlists yet. Create your first playlist below.
            </p>
          ) : (
            playlists.map((pl) => {
              const included = pl.itemIds.includes(item.id);
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => onToggleItemInPlaylist(pl.id, item)}
                  className="w-full min-h-[48px] flex items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors"
                  style={{
                    backgroundColor: included ? 'var(--rm-surface-2)' : 'transparent',
                  }}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{pl.name}</p>
                    <p className="text-xs font-mono-num" style={{color: 'var(--rm-text-muted)'}}>
                      {pl.itemIds.length} {pl.itemIds.length === 1 ? 'video' : 'videos'}
                    </p>
                  </div>
                  <span
                    className="h-6 w-6 rounded-lg flex items-center justify-center border shrink-0"
                    style={{
                      borderColor: included ? 'var(--rm-accent)' : 'var(--rm-border)',
                      backgroundColor: included ? 'var(--rm-accent)' : 'transparent',
                      color: included ? 'var(--rm-accent-contrast)' : 'transparent',
                    }}
                  >
                    <Check className="h-4 w-4" />
                  </span>
                </button>
              );
            })
          )}
        </div>

        <form onSubmit={handleCreate} className="p-4 border-t flex items-center gap-2 pb-safe" style={{borderColor: 'var(--rm-border)'}}>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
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
            disabled={!newName.trim()}
            className="min-h-[44px] px-4 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 whitespace-nowrap shrink-0"
            style={{
              backgroundColor: 'var(--rm-accent)',
              color: 'var(--rm-accent-contrast)',
            }}
          >
            <FolderPlus className="h-4 w-4" />
            Create
          </button>
        </form>
      </div>
    </div>
  );
};
