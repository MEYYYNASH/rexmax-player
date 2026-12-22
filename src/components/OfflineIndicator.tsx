import React from 'react';
import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-4 mt-2 flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium animate-rm-enter"
      style={{
        backgroundColor: 'var(--rm-surface-2)',
        borderColor: 'rgba(251, 191, 36, 0.35)',
        color: 'var(--rm-text)',
      }}
    >
      <WifiOff className="h-4 w-4 shrink-0" style={{color: 'var(--rm-warning)'}} />
      <span>Offline Mode — Your saved library and playlists remain accessible on this device.</span>
    </div>
  );
};
