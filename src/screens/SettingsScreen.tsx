import React, {useEffect, useState} from 'react';
import {CheckCircle2, HardDrive, Info, Moon, RotateCw, Shield, Smartphone, Sun, Trash2} from 'lucide-react';
import type {AppPreferences, ThemeMode} from '../types/media';
import {estimateLocalStorageBytes} from '../data/storage';
import {PWAInstallButton} from '../components/PWAInstallButton';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface SettingsScreenProps {
  preferences: AppPreferences;
  mediaCount: number;
  playlistCount: number;
  searchHistoryCount: number;
  onUpdatePreferences: (next: AppPreferences) => void;
  onClearSearchHistory: () => void;
  onClearWatchHistory: () => void;
}

const SPEED_CHOICES = [0.5, 0.75, 1, 1.25, 1.5, 2];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  preferences,
  mediaCount,
  playlistCount,
  searchHistoryCount,
  onUpdatePreferences,
  onClearSearchHistory,
  onClearWatchHistory,
}) => {
  const {isInstalled} = usePWAInstall();
  const [storageInfo, setStorageInfo] = useState<{usedBytes: number; quotaBytes: number | null} | null>(null);
  const [clearedNotice, setClearedNotice] = useState<string | null>(null);

  useEffect(() => {
    void estimateLocalStorageBytes().then(setStorageInfo);
  }, [mediaCount, playlistCount, searchHistoryCount]);

  const themes: Array<{id: ThemeMode; label: string; desc: string; icon: React.ReactNode}> = [
    {id: 'dark-navy', label: 'Dark Navy', desc: 'Deep navy & teal', icon: <Moon className="h-4 w-4" />},
    {id: 'amoled', label: 'AMOLED Black', desc: 'Pure black OLED', icon: <Smartphone className="h-4 w-4" />},
    {id: 'light', label: 'Light Mode', desc: 'Daylight contrast', icon: <Sun className="h-4 w-4" />},
  ];

  const triggerNotice = (msg: string) => {
    setClearedNotice(msg);
    window.setTimeout(() => setClearedNotice(null), 2200);
  };

  return (
    <div className="space-y-6 max-w-4xl animate-rm-enter">
      <div>
        <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-xs sm:text-sm mt-0.5" style={{color: 'var(--rm-text-muted)'}}>
          Customize appearance, playback defaults, and local device storage
        </p>
      </div>

      <section
        className="rounded-3xl border p-5 space-y-4"
        style={{backgroundColor: 'var(--rm-surface)', borderColor: 'var(--rm-border)'}}
      >
        <h2 className="font-display text-base font-bold">Theme</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {themes.map((t) => {
            const active = preferences.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onUpdatePreferences({...preferences, theme: t.id})}
                className="min-h-[60px] rounded-2xl border p-3.5 text-left flex items-center gap-3 transition-colors"
                style={{
                  backgroundColor: active ? 'var(--rm-surface-2)' : 'var(--rm-bg)',
                  borderColor: active ? 'var(--rm-accent)' : 'var(--rm-border)',
                }}
              >
                <span style={{color: active ? 'var(--rm-accent)' : 'var(--rm-text-muted)'}}>{t.icon}</span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{t.label}</p>
                  <p className="text-xs" style={{color: 'var(--rm-text-muted)'}}>
                    {t.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section
        className="rounded-3xl border p-5 space-y-5"
        style={{backgroundColor: 'var(--rm-surface)', borderColor: 'var(--rm-border)'}}
      >
        <div>
          <h2 className="font-display text-base font-bold">Playback Preferences</h2>
          <p className="text-xs mt-0.5" style={{color: 'var(--rm-text-muted)'}}>
            Applies to the native Direct Link Player
          </p>
        </div>

        <div>
          <span className="block text-xs font-semibold mb-2" style={{color: 'var(--rm-text-muted)'}}>
            Default Playback Speed
          </span>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {SPEED_CHOICES.map((spd) => {
              const active = preferences.defaultPlaybackSpeed === spd;
              return (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onUpdatePreferences({...preferences, defaultPlaybackSpeed: spd})}
                  className="min-h-[42px] rounded-xl border text-xs font-semibold font-mono-num"
                  style={{
                    backgroundColor: active ? 'var(--rm-accent)' : 'var(--rm-bg)',
                    borderColor: active ? 'var(--rm-accent)' : 'var(--rm-border)',
                    color: active ? 'var(--rm-accent-contrast)' : 'var(--rm-text)',
                  }}
                >
                  {spd}x
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 pt-2 border-t" style={{borderColor: 'var(--rm-border)'}}>
          <div className="flex items-center gap-3">
            <RotateCw className="h-4 w-4 shrink-0" style={{color: 'var(--rm-accent)'}} />
            <div>
              <p className="text-sm font-semibold">Auto-rotate in fullscreen</p>
              <p className="text-xs" style={{color: 'var(--rm-text-muted)'}}>
                Request landscape orientation when entering fullscreen playback
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.autoRotateFullscreen}
            onClick={() =>
              onUpdatePreferences({...preferences, autoRotateFullscreen: !preferences.autoRotateFullscreen})
            }
            className="relative h-7 w-12 rounded-full transition-colors shrink-0"
            style={{
              backgroundColor: preferences.autoRotateFullscreen ? 'var(--rm-accent)' : 'var(--rm-surface-2)',
            }}
          >
            <span
              className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                preferences.autoRotateFullscreen ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </section>

      <section
        className="rounded-3xl border p-5 space-y-4"
        style={{backgroundColor: 'var(--rm-surface)', borderColor: 'var(--rm-border)'}}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Smartphone className="h-4 w-4" style={{color: 'var(--rm-accent)'}} />
            <h2 className="font-display text-base font-bold">Mobile App Installation</h2>
          </div>
          {isInstalled && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{color: 'var(--rm-accent)'}}>
              <CheckCircle2 className="h-4 w-4" />
              Installed
            </span>
          )}
        </div>

        <p className="text-xs sm:text-sm" style={{color: 'var(--rm-text-muted)'}}>
          {isInstalled
            ? 'REX MAX is running in standalone app mode on your device.'
            : 'Install REX MAX to your home screen for full-screen standalone playback and offline library access.'}
        </p>

        {!isInstalled && <PWAInstallButton variant="card" />}
      </section>

      <section
        className="rounded-3xl border p-5 space-y-4"
        style={{backgroundColor: 'var(--rm-surface)', borderColor: 'var(--rm-border)'}}
      >
        <div className="flex items-center gap-2.5">
          <HardDrive className="h-4 w-4" style={{color: 'var(--rm-accent)'}} />
          <h2 className="font-display text-base font-bold">Local Storage & Data</h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCell label="Saved Items" value={String(mediaCount)} />
          <StatCell label="Playlists" value={String(playlistCount)} />
          <StatCell label="Search Terms" value={String(searchHistoryCount)} />
          <StatCell label="Disk Usage" value={storageInfo ? formatBytes(storageInfo.usedBytes) : '—'} />
        </div>

        {clearedNotice && (
          <p className="text-xs font-semibold" style={{color: 'var(--rm-accent)'}}>
            {clearedNotice}
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={() => {
              onClearSearchHistory();
              triggerNotice('Search history cleared.');
            }}
            className="min-h-[44px] flex-1 rounded-xl border px-4 text-xs font-semibold inline-flex items-center justify-center gap-2"
            style={{backgroundColor: 'var(--rm-bg)', borderColor: 'var(--rm-border)', color: 'var(--rm-text)'}}
          >
            <Trash2 className="h-4 w-4" />
            Clear Search History
          </button>
          <button
            type="button"
            onClick={() => {
              onClearWatchHistory();
              triggerNotice('Watch history cleared.');
            }}
            className="min-h-[44px] flex-1 rounded-xl border px-4 text-xs font-semibold inline-flex items-center justify-center gap-2"
            style={{backgroundColor: 'var(--rm-bg)', borderColor: 'var(--rm-border)', color: 'var(--rm-text)'}}
          >
            <Trash2 className="h-4 w-4" />
            Clear Watch History
          </button>
        </div>
      </section>

      <section
        className="rounded-3xl border p-5 space-y-3"
        style={{backgroundColor: 'var(--rm-surface)', borderColor: 'var(--rm-border)'}}
      >
        <div className="flex items-center gap-2.5">
          <Shield className="h-4 w-4" style={{color: 'var(--rm-accent)'}} />
          <h2 className="font-display text-base font-bold">Privacy & About REX MAX</h2>
        </div>
        <p className="text-xs sm:text-sm leading-relaxed" style={{color: 'var(--rm-text-muted)'}}>
          REX MAX stores all favorites, playlists, watch history, search history, and stream links strictly on your device using IndexedDB and localStorage. No accounts, no tracking, and no API keys are required. YouTube playback uses the official YouTube embedded player.
        </p>
        <div className="flex items-center justify-between pt-2 border-t text-xs" style={{borderColor: 'var(--rm-border)', color: 'var(--rm-text-muted)'}}>
          <span className="inline-flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5" />
            REX MAX Mobile PWA
          </span>
          <span className="font-mono-num">Version 1.0.0</span>
        </div>
      </section>
    </div>
  );
};

const StatCell: React.FC<{label: string; value: string}> = ({label, value}) => (
  <div className="rounded-2xl border p-3" style={{backgroundColor: 'var(--rm-bg)', borderColor: 'var(--rm-border)'}}>
    <p className="text-[11px]" style={{color: 'var(--rm-text-muted)'}}>
      {label}
    </p>
    <p className="mt-1 text-base font-bold font-mono-num">{value}</p>
  </div>
);
