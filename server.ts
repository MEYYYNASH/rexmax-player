import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface YouTubeSearchResultItem {
  videoId: string;
  title: string;
  channel: string;
  durationText: string;
  publishedText: string;
  viewsText: string;
  thumbnailUrl: string;
}

function extractYouTubeId(raw: string): string | null {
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

function readRunsText(obj: unknown): string {
  if (!obj || typeof obj !== 'object') {
    return '';
  }
  const record = obj as Record<string, unknown>;
  if (typeof record.simpleText === 'string') {
    return record.simpleText;
  }
  if (Array.isArray(record.runs)) {
    return record.runs
      .map((run) => (run && typeof run === 'object' && typeof (run as Record<string, unknown>).text === 'string' ? (run as Record<string, unknown>).text : ''))
      .join('');
  }
  return '';
}

function collectVideoRenderers(node: unknown, out: YouTubeSearchResultItem[], seen: Set<string>): void {
  if (!node || typeof node !== 'object' || out.length >= 24) {
    return;
  }
  if (Array.isArray(node)) {
    for (const item of node) {
      collectVideoRenderers(item, out, seen);
      if (out.length >= 24) break;
    }
    return;
  }

  const record = node as Record<string, unknown>;
  if (record.videoRenderer && typeof record.videoRenderer === 'object') {
    const vr = record.videoRenderer as Record<string, unknown>;
    const videoId = typeof vr.videoId === 'string' ? vr.videoId : '';
    if (videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId) && !seen.has(videoId)) {
      const title = readRunsText(vr.title);
      const channel = readRunsText(vr.ownerText) || readRunsText(vr.longBylineText) || readRunsText(vr.shortBylineText) || 'YouTube';
      const durationText = readRunsText(vr.lengthText);
      const publishedText = readRunsText(vr.publishedTimeText);
      const viewsText = readRunsText(vr.shortViewCountText) || readRunsText(vr.viewCountText);
      const thumbsObj = vr.thumbnail as {thumbnails?: Array<{url?: string}>} | undefined;
      const thumbs = Array.isArray(thumbsObj?.thumbnails) ? thumbsObj.thumbnails : [];
      const bestThumb = thumbs[thumbs.length - 1]?.url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

      if (title) {
        seen.add(videoId);
        out.push({
          videoId,
          title,
          channel,
          durationText,
          publishedText,
          viewsText,
          thumbnailUrl: bestThumb,
        });
      }
    }
  }

  for (const val of Object.values(record)) {
    if (val && typeof val === 'object') {
      collectVideoRenderers(val, out, seen);
      if (out.length >= 24) break;
    }
  }
}

function parseYtInitialData(html: string): unknown | null {
  const markers = ['var ytInitialData = ', 'window["ytInitialData"] = ', 'ytInitialData = '];
  for (const marker of markers) {
    const startIdx = html.indexOf(marker);
    if (startIdx === -1) continue;
    const jsonStart = html.indexOf('{', startIdx + marker.length);
    if (jsonStart === -1) continue;

    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = jsonStart; i < html.length; i++) {
      const ch = html[i];
      if (inString) {
        if (escaped) {
          escaped = false;
        } else if (ch === '\\') {
          escaped = true;
        } else if (ch === '"') {
          inString = false;
        }
        continue;
      }
      if (ch === '"') {
        inString = true;
      } else if (ch === '{') {
        depth++;
      } else if (ch === '}') {
        depth--;
        if (depth === 0) {
          try {
            return JSON.parse(html.slice(jsonStart, i + 1));
          } catch {
            return null;
          }
        }
      }
    }
  }
  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ok: true});
  });

  app.get('/api/youtube/search', async (req, res) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!rawQuery || rawQuery.length > 120) {
      res.status(400).json({error: 'Please enter a valid search query (1-120 characters).'});
      return;
    }

    const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(rawQuery)}&hl=en&gl=US`;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      const response = await fetch(searchUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
          Cookie: 'CONSENT=YES+cb.20210328-17-p0.en+FX+123',
        },
      });
      clearTimeout(timeout);

      if (!response.ok) {
        res.status(502).json({
          error: 'YouTube search is currently unavailable from this network.',
          fallbackUrl: searchUrl,
        });
        return;
      }

      const html = await response.text();
      const initialData = parseYtInitialData(html);
      if (!initialData) {
        res.status(502).json({
          error: 'Could not read YouTube search results page. You can open YouTube search directly or paste a video link.',
          fallbackUrl: searchUrl,
        });
        return;
      }

      const results: YouTubeSearchResultItem[] = [];
      collectVideoRenderers(initialData, results, new Set());
      res.json({
        query: rawQuery,
        results,
        fallbackUrl: searchUrl,
      });
    } catch {
      res.status(503).json({
        error: 'Unable to reach YouTube right now. Check your internet connection or open YouTube directly.',
        fallbackUrl: searchUrl,
      });
    }
  });

  app.get('/api/youtube/oembed', async (req, res) => {
    const rawInput = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    const videoId = extractYouTubeId(rawInput);
    if (!videoId) {
      res.status(400).json({error: 'Invalid YouTube URL or 11-character video ID.'});
      return;
    }

    const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);
      const response = await fetch(oembedUrl, {signal: controller.signal});
      clearTimeout(timeout);

      if (!response.ok) {
        res.json({
          videoId,
          title: `YouTube Video (${videoId})`,
          channel: 'YouTube',
          thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          embedRestrictedLikely: response.status === 401 || response.status === 403,
        });
        return;
      }

      const data = (await response.json()) as {
        title?: string;
        author_name?: string;
        thumbnail_url?: string;
      };
      res.json({
        videoId,
        title: data.title || `YouTube Video (${videoId})`,
        channel: data.author_name || 'YouTube',
        thumbnailUrl: data.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        embedRestrictedLikely: false,
      });
    } catch {
      res.json({
        videoId,
        title: `YouTube Video (${videoId})`,
        channel: 'YouTube',
        thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        embedRestrictedLikely: false,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`REX MAX server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
