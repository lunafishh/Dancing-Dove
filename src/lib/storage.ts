import type {
  BestScoreRecord,
  ChartData,
  SavedChartItem,
  SettingsState,
  ThemeMode,
  WallpaperInfo,
} from '../types/game';

const THEME_KEY = 'dancing-dove:theme';
const SETTINGS_KEY = 'dancing-dove:settings';
const SCORES_KEY = 'dancing-dove:best-scores';
const EDITOR_DRAFT_KEY = 'dancing-dove:editor-draft';
const SAVED_MAPS_KEY = 'dancing-dove:saved-maps';

const DB_NAME = 'dancing-dove-db';
const DB_VERSION = 2;
const WALLPAPER_STORE = 'wallpaper';
const WALLPAPER_KEY = 'active-wallpaper';
const AUDIO_STORE = 'map-audio';

export const DEFAULT_SETTINGS: SettingsState = {
  sfxEnabled: true,
  sfxVolume: 0.72,
  metronomeEnabled: false,
  metronomeBpm: 120,
  showTimingGuide: true,
  wallpaperOpacity: 0.55,
  wallpaperBlur: 6,
  audioOffsetMs: 0,
  keyboardLayout: 'azerty',
  language: 'fr',
};

export function loadTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (raw === 'light' || raw === 'dark') return raw;
  } catch {
    // ignore storage access issues
  }
  return 'dark';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function loadSettings(): SettingsState {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SettingsState>;
    return {
      sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : DEFAULT_SETTINGS.sfxEnabled,
      sfxVolume:
        typeof parsed.sfxVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.sfxVolume))
          : DEFAULT_SETTINGS.sfxVolume,
      metronomeEnabled:
        typeof parsed.metronomeEnabled === 'boolean'
          ? parsed.metronomeEnabled
          : DEFAULT_SETTINGS.metronomeEnabled,
      metronomeBpm:
        typeof parsed.metronomeBpm === 'number'
          ? Math.max(60, Math.min(180, Math.round(parsed.metronomeBpm)))
          : DEFAULT_SETTINGS.metronomeBpm,
      showTimingGuide:
        typeof parsed.showTimingGuide === 'boolean'
          ? parsed.showTimingGuide
          : DEFAULT_SETTINGS.showTimingGuide,
      wallpaperOpacity:
        typeof parsed.wallpaperOpacity === 'number'
          ? Math.max(0.05, Math.min(1, parsed.wallpaperOpacity))
          : DEFAULT_SETTINGS.wallpaperOpacity,
      wallpaperBlur:
        typeof parsed.wallpaperBlur === 'number'
          ? Math.max(0, Math.min(28, Math.round(parsed.wallpaperBlur)))
          : DEFAULT_SETTINGS.wallpaperBlur,
      audioOffsetMs:
        typeof parsed.audioOffsetMs === 'number'
          ? Math.max(-200, Math.min(200, Math.round(parsed.audioOffsetMs)))
          : DEFAULT_SETTINGS.audioOffsetMs,
      keyboardLayout:
        parsed.keyboardLayout === 'azerty' || parsed.keyboardLayout === 'qwerty'
          ? parsed.keyboardLayout
          : DEFAULT_SETTINGS.keyboardLayout,
      language:
        parsed.language === 'fr' || parsed.language === 'en' || parsed.language === 'nl'
          ? parsed.language
          : DEFAULT_SETTINGS.language,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: SettingsState): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadBestScores(): Record<string, BestScoreRecord> {
  try {
    const raw = localStorage.getItem(SCORES_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, BestScoreRecord>;
  } catch {
    return {};
  }
}

export function saveBestScore(key: string, record: BestScoreRecord): boolean {
  const scores = loadBestScores();
  const prev = scores[key];
  const isNewRecord = !prev || record.score > prev.score;
  if (isNewRecord) {
    scores[key] = record;
    try {
      localStorage.setItem(SCORES_KEY, JSON.stringify(scores));
    } catch {
      // ignore
    }
  }
  return isNewRecord;
}

export function clearBestScores(): void {
  try {
    localStorage.removeItem(SCORES_KEY);
  } catch {
    // ignore
  }
}

export function loadEditorDraft(): ChartData | null {
  try {
    const raw = localStorage.getItem(EDITOR_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ChartData;
    if (!parsed || !Array.isArray(parsed.notes)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveEditorDraft(chart: ChartData): void {
  try {
    localStorage.setItem(EDITOR_DRAFT_KEY, JSON.stringify(chart));
  } catch {
    // ignore
  }
}

export function loadSavedMaps(): SavedChartItem[] {
  try {
    const raw = localStorage.getItem(SAVED_MAPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedChartItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) => item && typeof item.id === 'string' && item.chart && Array.isArray(item.chart.notes)
    );
  } catch {
    return [];
  }
}

export function saveSavedMaps(items: SavedChartItem[]): void {
  try {
    localStorage.setItem(SAVED_MAPS_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export function clearAllLocalStorage(): void {
  try {
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem(SCORES_KEY);
    localStorage.removeItem(EDITOR_DRAFT_KEY);
    localStorage.removeItem(SAVED_MAPS_KEY);
  } catch {
    // ignore
  }
}

/* ---------------- IndexedDB for Custom Wallpaper ---------------- */

interface StoredWallpaperRecord {
  blob: Blob;
  name: string;
  type: string;
  size: number;
  updatedAt: number;
}

function openWallpaperDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponible'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(WALLPAPER_STORE)) {
        db.createObjectStore(WALLPAPER_STORE);
      }
      if (!db.objectStoreNames.contains(AUDIO_STORE)) {
        db.createObjectStore(AUDIO_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Erreur ouverture IndexedDB'));
  });
}

export async function saveWallpaperBlob(file: File): Promise<WallpaperInfo> {
  const db = await openWallpaperDb();
  const record: StoredWallpaperRecord = {
    blob: file,
    name: file.name,
    type: file.type,
    size: file.size,
    updatedAt: Date.now(),
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(WALLPAPER_STORE, 'readwrite');
    tx.objectStore(WALLPAPER_STORE).put(record, WALLPAPER_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Erreur écriture fond d’écran'));
  });

  db.close();
  return {
    url: URL.createObjectURL(file),
    name: record.name,
    type: record.type,
    size: record.size,
  };
}

export async function loadWallpaperFromDb(): Promise<WallpaperInfo | null> {
  try {
    const db = await openWallpaperDb();
    const record = await new Promise<StoredWallpaperRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(WALLPAPER_STORE, 'readonly');
      const req = tx.objectStore(WALLPAPER_STORE).get(WALLPAPER_KEY);
      req.onsuccess = () => resolve(req.result as StoredWallpaperRecord | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();

    if (!record || !record.blob) return null;
    return {
      url: URL.createObjectURL(record.blob),
      name: record.name,
      type: record.type,
      size: record.size,
    };
  } catch {
    return null;
  }
}

export async function deleteWallpaperFromDb(): Promise<void> {
  try {
    const db = await openWallpaperDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(WALLPAPER_STORE, 'readwrite');
      tx.objectStore(WALLPAPER_STORE).delete(WALLPAPER_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}

/* ---------------- IndexedDB for Map Audio Blobs ---------------- */

interface StoredAudioRecord {
  blob: Blob;
  name: string;
  type: string;
  updatedAt: number;
}

export async function saveMapAudioBlob(mapId: string, blob: Blob, name: string): Promise<void> {
  try {
    const db = await openWallpaperDb();
    const record: StoredAudioRecord = {
      blob,
      name,
      type: blob.type || 'audio/mpeg',
      updatedAt: Date.now(),
    };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(AUDIO_STORE, 'readwrite');
      tx.objectStore(AUDIO_STORE).put(record, mapId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Erreur sauvegarde audio'));
    });
    db.close();
  } catch {
    // ignore quota or IndexedDB errors
  }
}

export async function loadMapAudioFromDb(
  mapId: string
): Promise<{ url: string; name: string; type: string } | null> {
  try {
    const db = await openWallpaperDb();
    const record = await new Promise<StoredAudioRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(AUDIO_STORE, 'readonly');
      const req = tx.objectStore(AUDIO_STORE).get(mapId);
      req.onsuccess = () => resolve(req.result as StoredAudioRecord | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (!record || !record.blob) return null;
    return {
      url: URL.createObjectURL(record.blob),
      name: record.name,
      type: record.type,
    };
  } catch {
    return null;
  }
}

export async function deleteMapAudioFromDb(mapId: string): Promise<void> {
  try {
    const db = await openWallpaperDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(AUDIO_STORE, 'readwrite');
      tx.objectStore(AUDIO_STORE).delete(mapId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}

export async function clearAllMapAudioFromDb(): Promise<void> {
  try {
    const db = await openWallpaperDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(AUDIO_STORE, 'readwrite');
      tx.objectStore(AUDIO_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}
