import type {
  ChartData,
  ChartNote,
  Difficulty,
  DifficultyPreset,
  EmbeddedAudio,
  Grade,
  Language,
} from '../types/game';
import { tFor } from './i18n';

export const PERFECT_WINDOW = 0.08; // ±80ms
export const GOOD_WINDOW = 0.18; // ±180ms

export const DIFFICULTY_PRESETS: Record<Difficulty, DifficultyPreset> = {
  facile: {
    id: 'facile',
    label: 'Facile',
    description: 'Approche lente, lettres variées',
    duration: 45,
    approachTime: 1.8,
    spawnInterval: 1.15,
    keys: ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'E', 'R', 'I', 'O'],
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    description: 'Rythme soutenu, alphabet complet',
    duration: 45,
    approachTime: 1.2,
    spawnInterval: 0.72,
    keys: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
  },
  difficile: {
    id: 'difficile',
    label: 'Difficile',
    description: 'Approche rapide, alphabet varié',
    duration: 45,
    approachTime: 0.8,
    spawnInterval: 0.46,
    keys: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
  },
};

export const VALID_KEY_REGEX = /^[A-Z]$/;

export function makeNoteId(): string {
  return `n_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

export function normalizeKeyChar(raw: string): string | null {
  if (!raw || raw.length !== 1) return null;
  const upper = raw.toUpperCase();
  return VALID_KEY_REGEX.test(upper) ? upper : null;
}

export function clampCoord(v: number): number {
  return Math.round(Math.max(0.1, Math.min(0.9, v)) * 1000) / 1000;
}

export function calculateAccuracy(perfect: number, good: number, miss: number): number {
  const total = perfect + good + miss;
  if (total === 0) return 100;
  return Math.round((((perfect * 1 + good * 0.6) / total) * 100) * 10) / 10;
}

export function calculateGrade(accuracy: number): Grade {
  if (accuracy >= 95) return 'S';
  if (accuracy >= 88) return 'A';
  if (accuracy >= 75) return 'B';
  if (accuracy >= 60) return 'C';
  return 'D';
}

export function generateQuickChart(difficulty: Difficulty, lang: Language = 'fr'): ChartData {
  const preset = DIFFICULTY_PRESETS[difficulty];
  const tr = tFor(lang);
  const notes: ChartNote[] = [];
  const startDelay = 1.6;
  const endPadding = 1.0;

  let t = startDelay;
  const recentKeys: string[] = [];
  let bag: string[] = [];
  const refillBag = () => {
    bag = [...preset.keys];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
  };
  const recentWindow: Array<{ time: number; x: number; y: number }> = [];
  const maxRecent = Math.min(5, Math.max(2, preset.keys.length - 2));

  while (t <= preset.duration - endPadding) {
    // Choose a safe non-overlapping normalized position
    let bestX = 0.5;
    let bestY = 0.5;
    let bestMinDist = -1;

    const activeNeighbors = recentWindow.filter((p) => t - p.time < preset.approachTime + 0.35);

    for (let attempt = 0; attempt < 28; attempt++) {
      const cx = 0.14 + Math.random() * 0.72;
      const cy = 0.2 + Math.random() * 0.62;

      if (activeNeighbors.length === 0) {
        bestX = cx;
        bestY = cy;
        break;
      }

      let minDist = Infinity;
      for (const neighbor of activeNeighbors) {
        const d = Math.hypot(cx - neighbor.x, (cy - neighbor.y) * 0.75);
        if (d < minDist) minDist = d;
      }

      if (minDist >= 0.17) {
        bestX = cx;
        bestY = cy;
        break;
      }
      if (minDist > bestMinDist) {
        bestMinDist = minDist;
        bestX = cx;
        bestY = cy;
      }
    }

    // Draw from shuffled bag while avoiding recently used letters for maximum variation
    if (bag.length === 0) refillBag();
    let pickIdx = bag.findIndex((candidate) => !recentKeys.includes(candidate));
    if (pickIdx < 0) {
      refillBag();
      pickIdx = bag.findIndex((candidate) => candidate !== recentKeys[recentKeys.length - 1]);
      if (pickIdx < 0) pickIdx = 0;
    }
    const [key] = bag.splice(pickIdx, 1);
    recentKeys.push(key);
    if (recentKeys.length > maxRecent) recentKeys.shift();

    const noteTime = Math.round(t * 1000) / 1000;
    const x = clampCoord(bestX);
    const y = clampCoord(bestY);

    // Sprinkle occasional HOLD notes when enough session time remains
    let holdDuration: number | undefined;
    const holdChance = difficulty === 'facile' ? 0.2 : difficulty === 'normal' ? 0.18 : 0.14;
    if (Math.random() < holdChance && noteTime + 1.8 < preset.duration - endPadding) {
      const rawDur =
        difficulty === 'facile'
          ? 0.6 + Math.random() * 0.4
          : difficulty === 'normal'
            ? 0.5 + Math.random() * 0.35
            : 0.4 + Math.random() * 0.28;
      holdDuration = Math.round(rawDur * 1000) / 1000;
    }

    notes.push({
      id: makeNoteId(),
      time: noteTime,
      x,
      y,
      key,
      ...(holdDuration ? { duration: holdDuration } : {}),
    });
    recentWindow.push({ time: noteTime + (holdDuration ?? 0), x, y });

    // Natural rhythmic variation (syncopated beats & occasional rests)
    const r = Math.random();
    let step = preset.spawnInterval;
    if (difficulty === 'normal') {
      step = preset.spawnInterval * (r < 0.18 ? 0.78 : r > 0.86 ? 1.25 : 1) + (Math.random() - 0.5) * 0.06;
    } else if (difficulty === 'difficile') {
      step = preset.spawnInterval * (r < 0.22 ? 0.75 : r > 0.88 ? 1.3 : 1) + (Math.random() - 0.5) * 0.05;
    } else {
      step = preset.spawnInterval * (r > 0.85 ? 1.18 : 1);
    }
    t += (holdDuration ?? 0) + step;
  }

  return {
    title: tr.defaultQuickChartTitle(tr.difficulties[difficulty].label),
    approachTime: preset.approachTime,
    notes,
  };
}

export function createEmptyEditorChart(lang: Language = 'fr'): ChartData {
  return {
    title: tFor(lang).defaultNewChartTitle,
    difficulty: 3,
    approachTime: 1.2,
    notes: [],
  };
}

export interface ParsedChartResult {
  ok: true;
  chart: ChartData;
  audio?: EmbeddedAudio;
}
export interface ParsedChartError {
  ok: false;
  error: string;
}

export function parseAndValidateChart(
  rawJson: string,
  lang: Language = 'fr'
): ParsedChartResult | ParsedChartError {
  const t = tFor(lang);
  let data: unknown;
  try {
    data = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: t.chartErrInvalidJson };
  }

  let notesArray: unknown[] | null = null;
  let title = t.defaultImportedChartTitle;
  let artist: string | undefined;
  let bpm: number | undefined;
  let difficulty: number | undefined;
  let approachTime = 1.2;
  let embeddedAudio: EmbeddedAudio | undefined;

  if (Array.isArray(data)) {
    notesArray = data;
  } else if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if (typeof obj.title === 'string' && obj.title.trim()) {
      title = obj.title.trim().slice(0, 64);
    }
    if (typeof obj.artist === 'string' && obj.artist.trim()) {
      artist = obj.artist.trim().slice(0, 64);
    }
    if (typeof obj.bpm === 'number' && Number.isFinite(obj.bpm) && obj.bpm >= 40 && obj.bpm <= 260) {
      bpm = Math.round(obj.bpm);
    }
    const rawDiff =
      typeof obj.difficulty === 'number'
        ? obj.difficulty
        : typeof obj.stars === 'number'
          ? obj.stars
          : NaN;
    if (Number.isFinite(rawDiff)) {
      difficulty = Math.max(1, Math.min(5, Math.round(rawDiff)));
    }
    if (
      typeof obj.approachTime === 'number' &&
      Number.isFinite(obj.approachTime) &&
      obj.approachTime >= 0.4 &&
      obj.approachTime <= 3.5
    ) {
      approachTime = Math.round(obj.approachTime * 100) / 100;
    }
    if (Array.isArray(obj.notes)) {
      notesArray = obj.notes;
    }
    if (
      typeof obj.audioData === 'string' &&
      (obj.audioData.startsWith('data:audio/') ||
        obj.audioData.startsWith('data:application/octet-stream'))
    ) {
      const mimeMatch = obj.audioData.match(/^data:([^;]+);base64,/);
      const inferredType = mimeMatch ? mimeMatch[1] : 'audio/mpeg';
      embeddedAudio = {
        name:
          typeof obj.audioName === 'string' && obj.audioName.trim()
            ? obj.audioName.trim().slice(0, 120)
            : `${title}.mp3`,
        type:
          typeof obj.audioType === 'string' && obj.audioType.trim()
            ? obj.audioType.trim()
            : inferredType,
        dataUrl: obj.audioData,
      };
    }
  }

  if (!notesArray) {
    return {
      ok: false,
      error: t.chartErrUnrecognizedFormat,
    };
  }

  const parsedNotes: ChartNote[] = [];
  for (let i = 0; i < notesArray.length; i++) {
    const item = notesArray[i];
    if (!item || typeof item !== 'object') continue;
    const n = item as Record<string, unknown>;
    const time = typeof n.time === 'number' ? n.time : NaN;
    const x = typeof n.x === 'number' ? n.x : NaN;
    const y = typeof n.y === 'number' ? n.y : NaN;
    const key = typeof n.key === 'string' ? normalizeKeyChar(n.key.trim()) : null;

    if (!Number.isFinite(time) || time < 0 || !Number.isFinite(x) || !Number.isFinite(y) || !key) {
      continue;
    }

    const rawDuration = typeof n.duration === 'number' ? n.duration : NaN;
    const duration =
      Number.isFinite(rawDuration) && rawDuration > 0.1
        ? Math.round(Math.max(0.15, Math.min(8, rawDuration)) * 1000) / 1000
        : undefined;

    parsedNotes.push({
      id: typeof n.id === 'string' && n.id.length > 0 ? n.id : makeNoteId(),
      time: Math.round(time * 1000) / 1000,
      x: Math.round(Math.max(0.06, Math.min(0.94, x)) * 1000) / 1000,
      y: Math.round(Math.max(0.08, Math.min(0.92, y)) * 1000) / 1000,
      key,
      ...(duration ? { duration } : {}),
    });
  }

  if (parsedNotes.length === 0) {
    return {
      ok: false,
      error: t.chartErrNoValidNotes,
    };
  }

  parsedNotes.sort((a, b) => a.time - b.time);

  return {
    ok: true,
    chart: {
      title,
      artist,
      bpm,
      ...(difficulty ? { difficulty } : {}),
      approachTime,
      notes: parsedNotes,
    },
    ...(embeddedAudio ? { audio: embeddedAudio } : {}),
  };
}

export function serializeChart(chart: ChartData, audio?: EmbeddedAudio | null): string {
  const sortedNotes = [...chart.notes]
    .sort((a, b) => a.time - b.time)
    .map(({ time, x, y, key, duration }) => ({
      time: Math.round(time * 1000) / 1000,
      x: Math.round(x * 1000) / 1000,
      y: Math.round(y * 1000) / 1000,
      key: key.toUpperCase(),
      ...(duration && duration > 0.1
        ? { duration: Math.round(duration * 1000) / 1000 }
        : {}),
    }));

  const payload = {
    title: chart.title.trim() || 'Carte Dancing Dove',
    ...(chart.artist ? { artist: chart.artist.trim() } : {}),
    ...(chart.bpm ? { bpm: chart.bpm } : {}),
    ...(chart.difficulty
      ? { difficulty: Math.max(1, Math.min(5, Math.round(chart.difficulty))) }
      : {}),
    approachTime: chart.approachTime,
    ...(audio
      ? {
          audioName: audio.name,
          audioType: audio.type,
          audioData: audio.dataUrl,
        }
      : {}),
    notes: sortedNotes,
  };

  return JSON.stringify(payload, null, 2);
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Lecture audio impossible'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('Lecture audio impossible'));
    reader.readAsDataURL(blob);
  });
}

export async function encodeAudioFromUrl(
  url: string,
  fallbackName = 'musique.mp3'
): Promise<EmbeddedAudio | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    const rawDataUrl = await blobToDataUrl(blob);
    const dataUrl = rawDataUrl.startsWith('data:audio/')
      ? rawDataUrl
      : rawDataUrl.replace(/^data:[^;]*/, `data:${blob.type || 'audio/mpeg'}`);
    return {
      name: fallbackName,
      type: blob.type || 'audio/mpeg',
      dataUrl,
    };
  } catch {
    return null;
  }
}

export async function decodeEmbeddedAudio(
  audio: EmbeddedAudio
): Promise<{ url: string; blob: Blob; name: string }> {
  const res = await fetch(audio.dataUrl);
  const rawBlob = await res.blob();
  const blob =
    rawBlob.type && rawBlob.type.startsWith('audio/')
      ? rawBlob
      : new Blob([rawBlob], { type: audio.type || 'audio/mpeg' });
  const url = URL.createObjectURL(blob);
  return { url, blob, name: audio.name };
}

export async function exportChartBundleDownload(
  chart: ChartData,
  audioUrl?: string | null,
  audioName?: string | null
): Promise<boolean> {
  let embedded: EmbeddedAudio | null = null;
  if (audioUrl) {
    embedded = await encodeAudioFromUrl(audioUrl, audioName || `${chart.title || 'musique'}.mp3`);
  }
  const json = serializeChart(chart, embedded);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = (chart.title || 'carte-dancing-dove')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  a.href = url;
  a.download = `${safeName || 'carte'}.json`;
  a.click();
  URL.revokeObjectURL(url);
  return Boolean(embedded);
}

export function formatTime(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.floor((safe % 1) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
}

export function formatTimeShort(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
