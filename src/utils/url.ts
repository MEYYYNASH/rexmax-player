export function extractYouTubeId(raw: string): string | null {
  const trimmed = raw.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const candidate = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
      return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live')) {
        return /^[a-zA-Z0-9_-]{11}$/.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export interface UrlValidationResult {
  valid: boolean;
  isHttps: boolean;
  format: 'hls' | 'mp4' | 'webm' | 'dash' | 'other';
  normalizedUrl: string;
  error?: string;
}

export function validateDirectVideoUrl(raw: string): UrlValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {valid: false, isHttps: false, format: 'other', normalizedUrl: '', error: 'Paste a video URL to play.'};
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      isHttps: false,
      format: 'other',
      normalizedUrl: trimmed,
      error: 'Invalid URL format. Enter a full address starting with https://',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      valid: false,
      isHttps: false,
      format: 'other',
      normalizedUrl: trimmed,
      error: 'Only HTTPS and HTTP streaming URLs are supported.',
    };
  }

  if (extractYouTubeId(trimmed)) {
    return {
      valid: false,
      isHttps: parsed.protocol === 'https:',
      format: 'other',
      normalizedUrl: trimmed,
      error: 'This looks like a YouTube link. Open it in Discover to play with the official YouTube player.',
    };
  }

  const lowerPath = parsed.pathname.toLowerCase();
  let format: UrlValidationResult['format'] = 'other';
  if (lowerPath.endsWith('.m3u8') || parsed.search.toLowerCase().includes('.m3u8')) {
    format = 'hls';
  } else if (lowerPath.endsWith('.mp4') || lowerPath.endsWith('.m4v')) {
    format = 'mp4';
  } else if (lowerPath.endsWith('.webm')) {
    format = 'webm';
  } else if (lowerPath.endsWith('.mpd')) {
    format = 'dash';
  }

  return {
    valid: true,
    isHttps: parsed.protocol === 'https:',
    format,
    normalizedUrl: parsed.toString(),
  };
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatRelativeTime(timestamp: number): string {
  if (!timestamp) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(timestamp).toLocaleDateString();
}
