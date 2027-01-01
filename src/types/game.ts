export type ThemeMode = 'dark' | 'light';

export type PlayTab = 'quick' | 'custom' | 'editor';

export type Difficulty = 'facile' | 'normal' | 'difficile';

export type Judgment = 'parfait' | 'bien' | 'rate';

export type Grade = 'S' | 'A' | 'B' | 'C' | 'D';

export type GamePhase = 'idle' | 'playing' | 'paused' | 'results';

export type SessionOrigin = 'quick' | 'custom' | 'editor';

export type SettingsTab = 'general' | 'data' | 'guide';

export interface ChartNote {
  id: string;
  time: number; // seconds
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  key: string; // single uppercase A-Z
  duration?: number; // hold duration in seconds (> 0 for HOLD notes)
}

export interface ChartData {
  title: string;
  artist?: string;
  bpm?: number;
  difficulty?: number; // 1..5 stars
  approachTime: number; // seconds
  notes: ChartNote[];
}

export interface DifficultyPreset {
  id: Difficulty;
  label: string;
  description: string;
  duration: number; // seconds
  approachTime: number; // seconds
  spawnInterval: number; // seconds
  keys: string[];
}

export interface LiveHudState {
  score: number;
  combo: number;
  maxCombo: number;
  accuracy: number;
  perfectCount: number;
  goodCount: number;
  missCount: number;
  currentTime: number;
  totalDuration: number;
  remainingNotes: number;
}

export interface SessionResults {
  origin: SessionOrigin;
  label: string;
  score: number;
  maxCombo: number;
  accuracy: number;
  grade: Grade;
  perfectCount: number;
  goodCount: number;
  missCount: number;
  totalNotes: number;
  isNewRecord: boolean;
  difficulty?: Difficulty;
}

export interface BestScoreRecord {
  score: number;
  accuracy: number;
  grade: Grade;
  maxCombo: number;
  date: number;
}

export type KeyboardLayout = 'azerty' | 'qwerty';

export type Language = 'fr' | 'en' | 'nl';

export interface EmbeddedAudio {
  name: string;
  type: string;
  dataUrl: string;
}

export interface SavedChartItem {
  id: string;
  chart: ChartData;
  audioName?: string | null;
  source?: 'saved' | 'imported';
  updatedAt: number;
}

export interface SettingsState {
  sfxEnabled: boolean;
  sfxVolume: number; // 0..1
  metronomeEnabled: boolean;
  metronomeBpm: number; // 60..180
  showTimingGuide: boolean;
  wallpaperOpacity: number; // 0.05..1
  wallpaperBlur: number; // 0..28 px
  audioOffsetMs: number; // -200..200 ms
  keyboardLayout: KeyboardLayout;
  language: Language;
}

export interface WallpaperInfo {
  url: string;
  name: string;
  type: string;
  size: number;
}

export interface ToastItem {
  id: string;
  message: string;
  tone: 'neutral' | 'success' | 'warning' | 'danger';
}

export interface ConfirmDialogConfig {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}
