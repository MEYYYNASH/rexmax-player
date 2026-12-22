import React, {useCallback, useEffect, useRef, useState} from 'react';
import Hls from 'hls.js';
import {
  AlertTriangle,
  ArrowLeft,
  Captions,
  Heart,
  ListPlus,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {MediaItem} from '../types/media';
import {formatDuration} from '../utils/url';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

interface DirectVideoPlayerProps {
  item: MediaItem;
  defaultSpeed: number;
  autoRotateFullscreen: boolean;
  onProgressUpdate: (itemId: string, positionSeconds: number, durationSeconds: number) => void;
  onToggleFavorite: (item: MediaItem) => void;
  onAddToPlaylist: (item: MediaItem) => void;
  onClose: () => void;
}

interface TrackOption {
  id: number;
  label: string;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export const DirectVideoPlayer: React.FC<DirectVideoPlayerProps> = ({
  item,
  defaultSpeed,
  autoRotateFullscreen,
  onProgressUpdate,
  onToggleFavorite,
  onAddToPlaylist,
  onClose,
}) => {
  const isOnline = useOnlineStatus();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const gestureRef = useRef<{startY: number; startVal: number; side: 'left' | 'right'} | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [currentTime, setCurrentTime] = useState(item.resumePositionSeconds || 0);
  const [duration, setDuration] = useState(item.durationSeconds || 0);
  const [playbackSpeed, setPlaybackSpeed] = useState(defaultSpeed);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [brightness, setBrightness] = useState(1);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const [hudLabel, setHudLabel] = useState<string | null>(null);

  const [qualityLevels, setQualityLevels] = useState<TrackOption[]>([]);
  const [activeQuality, setActiveQuality] = useState<number>(-1);
  const [subtitleTracks, setSubtitleTracks] = useState<TrackOption[]>([]);
  const [activeSubtitle, setActiveSubtitle] = useState<number>(-1);
  const [audioTracks, setAudioTracks] = useState<TrackOption[]>([]);
  const [activeAudio, setActiveAudio] = useState<number>(0);
  const [showSettingsDrawer, setShowSettingsDrawer] = useState(false);

  const persistProgress = useCallback(() => {
    const vid = videoRef.current;
    if (!vid || !Number.isFinite(vid.currentTime)) return;
    const dur = Number.isFinite(vid.duration) ? vid.duration : duration;
    onProgressUpdate(item.id, vid.currentTime, dur);
  }, [duration, item.id, onProgressUpdate]);

  const scheduleHideControls = useCallback(() => {
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    setControlsVisible(true);
    hideTimerRef.current = window.setTimeout(() => {
      if (!showSettingsDrawer && videoRef.current && !videoRef.current.paused) {
        setControlsVisible(false);
      }
    }, 3200);
  }, [showSettingsDrawer]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    setErrorMessage(null);
    setIsBuffering(true);
    setQualityLevels([]);
    setSubtitleTracks([]);
    setAudioTracks([]);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const isHlsSource = item.sourceUrl.toLowerCase().includes('.m3u8');

    if (isHlsSource && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
      });
      hlsRef.current = hls;
      hls.loadSource(item.sourceUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_evt, data) => {
        const levels: TrackOption[] = data.levels.map((lvl, idx) => ({
          id: idx,
          label: lvl.height ? `${lvl.height}p` : `Level ${idx + 1}`,
        }));
        setQualityLevels(levels);
        setActiveQuality(-1);

        if (hls.audioTracks && hls.audioTracks.length > 1) {
          setAudioTracks(
            hls.audioTracks.map((t, idx) => ({
              id: idx,
              label: t.name || t.lang || `Audio ${idx + 1}`,
            })),
          );
          setActiveAudio(hls.audioTrack);
        }

        if (hls.subtitleTracks && hls.subtitleTracks.length > 0) {
          setSubtitleTracks(
            hls.subtitleTracks.map((t, idx) => ({
              id: idx,
              label: t.name || t.lang || `Subtitle ${idx + 1}`,
            })),
          );
          setActiveSubtitle(hls.subtitleTrack);
        }

        video.playbackRate = playbackSpeed;
        void video.play().catch(() => {
          setIsBuffering(false);
        });
      });

      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal) {
          setIsBuffering(false);
          if (!navigator.onLine) {
            setErrorMessage('No internet connection. Reconnect and retry playback.');
          } else if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            setErrorMessage('Network error loading stream. The server may block cross-origin playback or be offline.');
          } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            setErrorMessage('Media decoding error or unsupported stream codec.');
          } else {
            setErrorMessage('Playback failed for this stream URL.');
          }
        }
      });
    } else {
      video.src = item.sourceUrl;
      video.playbackRate = playbackSpeed;
      void video.play().catch(() => {
        setIsBuffering(false);
      });
    }

    return () => {
      persistProgress();
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
  }, [item.sourceUrl, retryToken]);

  useEffect(() => {
    const vid = videoRef.current;
    if (vid) vid.playbackRate = playbackSpeed;
  }, [playbackSpeed]);

  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (active && autoRotateFullscreen && screen.orientation && 'lock' in screen.orientation) {
        void (screen.orientation as ScreenOrientation & {lock: (o: string) => Promise<void>})
          .lock('landscape')
          .catch(() => {});
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [autoRotateFullscreen]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (videoRef.current && !videoRef.current.paused) {
        persistProgress();
      }
    }, 3000);
    return () => window.clearInterval(id);
  }, [persistProgress]);

  const togglePlayPause = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      void vid.play();
    } else {
      vid.pause();
      persistProgress();
    }
    scheduleHideControls();
  };

  const seekBy = (delta: number) => {
    const vid = videoRef.current;
    if (!vid) return;
    const maxTime = Number.isFinite(vid.duration) ? vid.duration : duration;
    const next = Math.max(0, Math.min(maxTime || vid.currentTime + delta, vid.currentTime + delta));
    vid.currentTime = next;
    setCurrentTime(next);
    setHudLabel(delta > 0 ? `+${delta}s` : `${delta}s`);
    window.setTimeout(() => setHudLabel(null), 700);
    scheduleHideControls();
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen blocked by browser policy
    }
  };

  const handleQualityChange = (levelId: number) => {
    setActiveQuality(levelId);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelId;
    }
  };

  const handleSubtitleChange = (trackId: number) => {
    setActiveSubtitle(trackId);
    if (hlsRef.current) {
      hlsRef.current.subtitleTrack = trackId;
    }
    const vid = videoRef.current;
    if (vid && vid.textTracks) {
      for (let i = 0; i < vid.textTracks.length; i++) {
        vid.textTracks[i].mode = i === trackId ? 'showing' : 'disabled';
      }
    }
  };

  const handleAudioChange = (trackId: number) => {
    setActiveAudio(trackId);
    if (hlsRef.current) {
      hlsRef.current.audioTrack = trackId;
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input, select')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const isLeft = e.clientX - rect.left < rect.width / 2;
    gestureRef.current = {
      startY: e.clientY,
      startVal: isLeft ? brightness : volume,
      side: isLeft ? 'left' : 'right',
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g) return;
    const dy = g.startY - e.clientY;
    if (Math.abs(dy) < 10) return;
    const delta = dy / 220;
    const nextVal = Math.max(0.25, Math.min(1, g.startVal + delta));
    if (g.side === 'left') {
      setBrightness(nextVal);
      setHudLabel(`Brightness ${Math.round(nextVal * 100)}%`);
    } else {
      const vol = Math.max(0, Math.min(1, g.startVal + delta));
      setVolume(vol);
      setIsMuted(vol === 0);
      if (videoRef.current) {
        videoRef.current.volume = vol;
        videoRef.current.muted = vol === 0;
      }
      setHudLabel(`Volume ${Math.round(vol * 100)}%`);
    }
  };

  const handlePointerUp = () => {
    if (gestureRef.current) {
      gestureRef.current = null;
      window.setTimeout(() => setHudLabel(null), 650);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col animate-rm-enter">
      <div
        ref={containerRef}
        className="relative flex-1 bg-black flex items-center justify-center overflow-hidden select-none"
        onMouseMove={scheduleHideControls}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('button, input, select, [data-drawer]')) return;
          setControlsVisible((v) => !v);
        }}
      >
        <video
          ref={videoRef}
          playsInline
          crossOrigin="anonymous"
          className="h-full w-full object-contain transition-[filter] duration-100"
          style={{filter: `brightness(${brightness})`}}
          onLoadedMetadata={(e) => {
            const vid = e.currentTarget;
            if (Number.isFinite(vid.duration)) setDuration(vid.duration);
            if (item.resumePositionSeconds > 5 && (!vid.duration || item.resumePositionSeconds < vid.duration - 5)) {
              vid.currentTime = item.resumePositionSeconds;
            }
            if (vid.textTracks && vid.textTracks.length > 0 && subtitleTracks.length === 0) {
              const nativeSubs: TrackOption[] = [];
              for (let i = 0; i < vid.textTracks.length; i++) {
                nativeSubs.push({
                  id: i,
                  label: vid.textTracks[i].label || vid.textTracks[i].language || `Track ${i + 1}`,
                });
              }
              setSubtitleTracks(nativeSubs);
            }
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onPlay={() => {
            setIsPlaying(true);
            setIsBuffering(false);
            scheduleHideControls();
          }}
          onPause={() => {
            setIsPlaying(false);
            persistProgress();
          }}
          onWaiting={() => setIsBuffering(true)}
          onCanPlay={() => setIsBuffering(false)}
          onError={() => {
            setIsBuffering(false);
            setErrorMessage(
              !isOnline
                ? 'No internet connection. Connect to the internet and retry.'
                : 'Unsupported format, CORS restriction, or unreachable stream URL.',
            );
          }}
        />

        {isBuffering && !errorMessage && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="rounded-2xl bg-black/75 px-4 py-3 flex items-center gap-2.5 text-white text-sm">
              <Loader2 className="h-5 w-5 animate-spin text-[#36D6C5]" />
              <span>Buffering stream</span>
            </div>
          </div>
        )}

        {hudLabel && (
          <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 rounded-xl bg-black/80 px-4 py-2 text-sm font-semibold text-white font-mono-num">
            {hudLabel}
          </div>
        )}

        {errorMessage && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/85 p-6">
            <div className="max-w-sm w-full rounded-2xl border border-white/10 bg-[#121927] p-6 text-center text-white">
              <AlertTriangle className="h-9 w-9 mx-auto text-amber-400" />
              <h3 className="mt-3 font-display text-lg font-bold">Playback Error</h3>
              <p className="mt-2 text-sm text-[#929EAF]">{errorMessage}</p>
              <div className="mt-5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 min-h-[44px] rounded-xl border border-white/15 px-4 text-sm font-medium text-white"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => setRetryToken((t) => t + 1)}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#36D6C5] px-4 text-sm font-semibold text-[#061414]"
                >
                  Retry Playback
                </button>
              </div>
            </div>
          </div>
        )}

        <div
          className={`absolute inset-0 flex flex-col justify-between transition-opacity duration-200 ${
            controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div className="bg-gradient-to-b from-black/85 via-black/40 to-transparent px-3 sm:px-5 pt-safe pb-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => {
                  persistProgress();
                  onClose();
                }}
                aria-label="Back"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-white hover:bg-white/10"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-semibold text-white truncate">{item.title}</h2>
                <p className="text-xs text-white/70 truncate">Direct Stream</p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onToggleFavorite(item)}
                aria-label={item.isFavorite ? 'Remove favorite' : 'Add favorite'}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-white hover:bg-white/10"
              >
                <Heart className={`h-5 w-5 ${item.isFavorite ? 'fill-[#36D6C5] text-[#36D6C5]' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => onAddToPlaylist(item)}
                aria-label="Add to playlist"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-white hover:bg-white/10"
              >
                <ListPlus className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setShowSettingsDrawer((s) => !s)}
                aria-label="Track and speed settings"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-white hover:bg-white/10"
              >
                <SlidersHorizontal className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-center gap-6 sm:gap-10">
            <button
              type="button"
              onClick={() => seekBy(-10)}
              aria-label="Rewind 10 seconds"
              className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75"
            >
              <RotateCcw className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={togglePlayPause}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="h-16 w-16 flex items-center justify-center rounded-full bg-[#36D6C5] text-[#061414] shadow-lg active:scale-95 transition-transform"
            >
              {isPlaying ? <Pause className="h-7 w-7 fill-current" /> : <Play className="h-7 w-7 fill-current ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={() => seekBy(10)}
              aria-label="Forward 10 seconds"
              className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75"
            >
              <RotateCw className="h-5 w-5" />
            </button>
          </div>

          <div className="bg-gradient-to-t from-black/90 via-black/55 to-transparent px-4 sm:px-6 pt-6 pb-safe pb-4 space-y-2.5">
            <div className="flex items-center gap-3">
              <span className="text-xs text-white font-mono-num w-12 text-right">{formatDuration(currentTime)}</span>
              <input
                type="range"
                min={0}
                max={duration > 0 ? duration : Math.max(currentTime, 1)}
                step={0.5}
                value={currentTime}
                aria-label="Seek timeline"
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setCurrentTime(next);
                  if (videoRef.current) videoRef.current.currentTime = next;
                }}
                className="flex-1 accent-[#36D6C5] h-1.5 cursor-pointer"
              />
              <span className="text-xs text-white/75 font-mono-num w-12">
                {duration > 0 ? formatDuration(duration) : '--:--'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-white">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextMuted = !isMuted;
                    setIsMuted(nextMuted);
                    if (videoRef.current) videoRef.current.muted = nextMuted;
                  }}
                  aria-label={isMuted ? 'Unmute' : 'Mute'}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white/10"
                >
                  {isMuted || volume === 0 ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  aria-label="Volume"
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setVolume(v);
                    setIsMuted(v === 0);
                    if (videoRef.current) {
                      videoRef.current.volume = v;
                      videoRef.current.muted = v === 0;
                    }
                  }}
                  className="hidden sm:block w-20 accent-[#36D6C5] h-1"
                />
                <div className="hidden md:flex items-center gap-1.5 ml-2">
                  <Sun className="h-4 w-4 text-white/75" />
                  <input
                    type="range"
                    min={0.3}
                    max={1}
                    step={0.05}
                    value={brightness}
                    aria-label="Brightness"
                    onChange={(e) => setBrightness(Number(e.target.value))}
                    className="w-20 accent-[#36D6C5] h-1"
                  />
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const idx = SPEED_OPTIONS.indexOf(playbackSpeed);
                    const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
                    setPlaybackSpeed(next);
                  }}
                  className="min-h-[40px] px-2.5 rounded-lg bg-white/10 text-xs font-semibold font-mono-num hover:bg-white/20"
                >
                  {playbackSpeed}x
                </button>

                {subtitleTracks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowSettingsDrawer(true)}
                    aria-label="Subtitles"
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white/10"
                  >
                    <Captions className="h-5 w-5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void toggleFullscreen()}
                  aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white/10"
                >
                  {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {showSettingsDrawer && (
          <div
            data-drawer="true"
            className="absolute right-3 bottom-20 z-30 w-72 rounded-2xl border border-white/15 bg-[#121927]/95 backdrop-blur-md p-4 text-white shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold font-display">Playback Options</h3>
              <button
                type="button"
                onClick={() => setShowSettingsDrawer(false)}
                className="text-xs text-[#36D6C5] font-semibold px-2 py-1"
              >
                Done
              </button>
            </div>

            <div>
              <label className="block text-xs text-[#929EAF] mb-1">Speed</label>
              <div className="grid grid-cols-3 gap-1.5">
                {SPEED_OPTIONS.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setPlaybackSpeed(sp)}
                    className={`py-1.5 rounded-lg text-xs font-mono-num font-semibold ${
                      playbackSpeed === sp ? 'bg-[#36D6C5] text-[#061414]' : 'bg-white/10 text-white'
                    }`}
                  >
                    {sp}x
                  </button>
                ))}
              </div>
            </div>

            {qualityLevels.length > 0 && (
              <div>
                <label className="block text-xs text-[#929EAF] mb-1">Quality</label>
                <select
                  value={activeQuality}
                  onChange={(e) => handleQualityChange(Number(e.target.value))}
                  className="w-full rounded-lg bg-[#080B12] border border-white/15 px-2.5 py-2 text-xs text-white"
                >
                  <option value={-1}>Auto</option>
                  {qualityLevels.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {subtitleTracks.length > 0 && (
              <div>
                <label className="block text-xs text-[#929EAF] mb-1">Subtitles</label>
                <select
                  value={activeSubtitle}
                  onChange={(e) => handleSubtitleChange(Number(e.target.value))}
                  className="w-full rounded-lg bg-[#080B12] border border-white/15 px-2.5 py-2 text-xs text-white"
                >
                  <option value={-1}>Off</option>
                  {subtitleTracks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {audioTracks.length > 1 && (
              <div>
                <label className="block text-xs text-[#929EAF] mb-1">Audio Track</label>
                <select
                  value={activeAudio}
                  onChange={(e) => handleAudioChange(Number(e.target.value))}
                  className="w-full rounded-lg bg-[#080B12] border border-white/15 px-2.5 py-2 text-xs text-white"
                >
                  {audioTracks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs text-[#929EAF] mb-1 font-mono-num">
                Brightness ({Math.round(brightness * 100)}%)
              </label>
              <input
                type="range"
                min={0.3}
                max={1}
                step={0.05}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="w-full accent-[#36D6C5]"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
