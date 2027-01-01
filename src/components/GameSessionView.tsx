import { Pause } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { audioEngine } from '../lib/audio';
import {
  calculateAccuracy,
  calculateGrade,
  formatTimeShort,
  GOOD_WINDOW,
  normalizeKeyChar,
  PERFECT_WINDOW,
} from '../lib/charts';
import { KEYBOARD_ROW_OFFSETS, KEYBOARD_ROWS } from '../lib/keyboardLayouts';
import { LOCALE_BY_LANG, tFor } from '../lib/i18n';
import type {
  ChartData,
  ChartNote,
  Difficulty,
  Judgment,
  KeyboardLayout,
  SessionOrigin,
  SessionResults,
  SettingsState,
  ThemeMode,
} from '../types/game';

interface GameSessionViewProps {
  chart: ChartData;
  audioUrl: string | null;
  origin: SessionOrigin;
  difficulty?: Difficulty;
  paused: boolean;
  disableEscape?: boolean;
  onTogglePause: () => void;
  onFinish: (results: SessionResults) => void;
  onSaveRecord: (key: string, results: SessionResults) => boolean;
  settings: SettingsState;
  onUpdateSettings: (patch: Partial<SettingsState>) => void;
  theme: ThemeMode;
  sessionKey: number;
}

interface ActiveNote extends ChartNote {
  status: 'pending' | 'holding' | 'hit' | 'miss';
  resolvedAt?: number;
  judgment?: Judgment;
  holdStartTime?: number;
  lastHoldTick?: number;
  initialJudgment?: 'parfait' | 'bien';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

interface RingFlare {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface HudSnapshot {
  score: number;
  combo: number;
  accuracy: number;
  currentTime: number;
  totalDuration: number;
  progress: number;
}

function getComboMultiplier(combo: number): number {
  return 1 + Math.min(4, Math.floor(combo / 10) * 0.5);
}

interface KeyRect {
  key: string;
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
}

function computeKeyboardLayout(
  width: number,
  height: number,
  layout: KeyboardLayout
): {
  rects: KeyRect[];
  byKey: Map<string, KeyRect>;
  topY: number;
  bottomY: number;
  keySize: number;
  gapX: number;
  gapY: number;
} {
  const rows = KEYBOARD_ROWS[layout];
  const offsets = KEYBOARD_ROW_OFFSETS[layout];
  const maxRowCols = Math.max(
    ...rows.map((row, idx) => (offsets[idx] ?? 0) + row.length)
  );

  // Generous proportional gaps on desktop; tighter gaps on narrow phones for bigger touch targets
  const isCompactWidth = width < 640;
  const gapXRatio = isCompactWidth ? 0.16 : 0.36;
  const gapYRatio = isCompactWidth ? 0.34 : 0.46;
  const horizontalUnits = maxRowCols + (maxRowCols - 1) * gapXRatio;
  const verticalUnits = rows.length + (rows.length - 1) * gapYRatio;

  const sidePad = isCompactWidth ? 14 : 44;
  const maxW = Math.min(width - sidePad, 1120);
  const maxH = Math.min(height * 0.56, 360);
  const keySize = Math.max(24, Math.min(62, Math.min(maxW / horizontalUnits, maxH / verticalUnits)));
  const gapX = keySize * gapXRatio;
  const gapY = keySize * gapYRatio;

  const totalH = rows.length * keySize + (rows.length - 1) * gapY;
  // Keep generous vertical room above the keyboard for the Guitar Hero falling highway
  const minTopRoom = Math.max(120, height * 0.36);
  const startY = Math.max(minTopRoom, Math.min(height - totalH - 22, (height - totalH) * 0.72));
  const blockW = horizontalUnits * keySize;
  const startX = (width - blockW) / 2;

  const rects: KeyRect[] = [];
  const byKey = new Map<string, KeyRect>();

  rows.forEach((row, rIdx) => {
    const rowOff = offsets[rIdx] ?? 0;
    const y = startY + rIdx * (keySize + gapY);
    row.forEach((k, cIdx) => {
      const x = startX + (rowOff + cIdx) * (keySize + gapX);
      const rect: KeyRect = {
        key: k,
        x,
        y,
        w: keySize,
        h: keySize,
        cx: x + keySize / 2,
        cy: y + keySize / 2,
      };
      rects.push(rect);
      byKey.set(k, rect);
    });
  });

  return { rects, byKey, topY: startY, bottomY: startY + totalH, keySize, gapX, gapY };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function evalQuadBezier(
  p0x: number,
  p0y: number,
  cpx: number,
  cpy: number,
  p1x: number,
  p1y: number,
  t: number
): { x: number; y: number } {
  const inv = 1 - t;
  return {
    x: inv * inv * p0x + 2 * inv * t * cpx + t * t * p1x,
    y: inv * inv * p0y + 2 * inv * t * cpy + t * t * p1y,
  };
}

function getGuideControlPoint(
  ax: number,
  ay: number,
  bx: number,
  by: number
): { cpx: number; cpy: number } {
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  const dx = bx - ax;
  const dy = by - ay;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return { cpx: mx, cpy: my - 28 };
  const bend = Math.min(54, dist * 0.22);
  // Gently lift arc upward so the gaze glides cleanly over neighboring letters
  const nx = -dy / dist;
  const ny = dx / dist;
  const sign = ny <= 0 ? 1 : -1;
  return {
    cpx: mx + nx * bend * sign,
    cpy: my + ny * bend * sign - 8,
  };
}

function drawLightGuide(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  progress: number,
  isDark: boolean,
  isImminent: boolean,
  subtle = false
) {
  const dist = Math.hypot(bx - ax, by - ay);
  if (dist < 4) return;

  const { cpx, cpy } = getGuideControlPoint(ax, ay, bx, by);
  const clamped = Math.max(0, Math.min(1, progress));
  // Smooth ease-in-out glide
  const u = clamped < 0.5 ? 2 * clamped * clamped : 1 - Math.pow(-2 * clamped + 2, 2) / 2;

  ctx.save();
  ctx.lineCap = 'round';

  // Soft faint base path showing the eye trajectory from A -> B
  const pathGrad = ctx.createLinearGradient(ax, ay, bx, by);
  if (subtle) {
    pathGrad.addColorStop(0, isDark ? 'rgba(74, 222, 128, 0.05)' : 'rgba(21, 128, 61, 0.05)');
    pathGrad.addColorStop(1, isDark ? 'rgba(74, 222, 128, 0.18)' : 'rgba(21, 128, 61, 0.16)');
  } else {
    pathGrad.addColorStop(0, isDark ? 'rgba(74, 222, 128, 0.08)' : 'rgba(21, 128, 61, 0.08)');
    pathGrad.addColorStop(
      0.55,
      isImminent
        ? isDark
          ? 'rgba(251, 191, 36, 0.34)'
          : 'rgba(217, 119, 6, 0.28)'
        : isDark
          ? 'rgba(74, 222, 128, 0.3)'
          : 'rgba(21, 128, 61, 0.26)'
    );
    pathGrad.addColorStop(
      1,
      isImminent
        ? isDark
          ? 'rgba(251, 191, 36, 0.55)'
          : 'rgba(217, 119, 6, 0.45)'
        : isDark
          ? 'rgba(74, 222, 128, 0.48)'
          : 'rgba(21, 128, 61, 0.4)'
    );
  }
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.quadraticCurveTo(cpx, cpy, bx, by);
  ctx.strokeStyle = pathGrad;
  ctx.lineWidth = subtle ? 1.6 : 2.6;
  ctx.stroke();

  if (subtle) {
    ctx.restore();
    return;
  }

  // Tapered luminous comet tail sweeping behind the moving orb
  const tailLen = 0.28;
  const segments = 12;
  for (let i = 0; i < segments; i++) {
    const t0 = Math.max(0, u - tailLen + (tailLen * i) / segments);
    const t1 = Math.max(0, u - tailLen + (tailLen * (i + 1)) / segments);
    if (t1 <= t0 + 0.001) continue;
    const p0 = evalQuadBezier(ax, ay, cpx, cpy, bx, by, t0);
    const p1 = evalQuadBezier(ax, ay, cpx, cpy, bx, by, t1);
    const ratio = (i + 1) / segments;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.strokeStyle = isImminent
      ? isDark
        ? `rgba(251, 191, 36, ${ratio * 0.85})`
        : `rgba(217, 119, 6, ${ratio * 0.8})`
      : isDark
        ? `rgba(74, 222, 128, ${ratio * 0.82})`
        : `rgba(21, 128, 61, ${ratio * 0.78})`;
    ctx.lineWidth = 1.5 + ratio * 4.5;
    ctx.stroke();
  }

  // Bright moving light orb leading the eye right into the next key
  const head = evalQuadBezier(ax, ay, cpx, cpy, bx, by, u);
  const orbR = 16;
  const glow = ctx.createRadialGradient(head.x, head.y, 1, head.x, head.y, orbR);
  if (isImminent) {
    glow.addColorStop(0, isDark ? 'rgba(254, 243, 199, 0.98)' : 'rgba(217, 119, 6, 0.95)');
    glow.addColorStop(0.35, isDark ? 'rgba(251, 191, 36, 0.85)' : 'rgba(245, 158, 11, 0.65)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  } else {
    glow.addColorStop(0, isDark ? 'rgba(220, 252, 231, 0.98)' : 'rgba(21, 128, 61, 0.95)');
    glow.addColorStop(0.35, isDark ? 'rgba(74, 222, 128, 0.82)' : 'rgba(34, 197, 94, 0.62)');
    glow.addColorStop(1, 'rgba(74, 222, 128, 0)');
  }
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(head.x, head.y, orbR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(head.x, head.y, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function GameSessionView({
  chart,
  audioUrl,
  origin,
  difficulty,
  paused,
  disableEscape = false,
  onTogglePause,
  onFinish,
  onSaveRecord,
  settings,
  onUpdateSettings,
  theme,
  sessionKey,
}: GameSessionViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const bufferRef = useRef<AudioBuffer | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const musicGainRef = useRef<GainNode | null>(null);
  const webAudioRef = useRef({
    active: false,
    startedAtCtx: 0,
    pausedOffset: 0,
    ended: false,
  });

  const notesRef = useRef<ActiveNote[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const flaresRef = useRef<RingFlare[]>([]);
  const textsRef = useRef<FloatingText[]>([]);
  const keyFlashRef = useRef<Map<string, { ts: number; tone: 'neutral' | Judgment }>>(new Map());
  const heldKeysRef = useRef<Set<string>>(new Set());
  const pointerToKeyRef = useRef<Map<number, string>>(new Map());
  const lastResolvedRef = useRef<{ key: string; time: number } | null>(null);

  const clockRef = useRef({
    elapsed: 0,
    lastFrameTs: 0,
    audioEnded: false,
    lastBeatIndex: -1,
  });

  const statsRef = useRef({
    score: 0,
    combo: 0,
    maxCombo: 0,
    perfect: 0,
    good: 0,
    miss: 0,
  });

  const finishedRef = useRef(false);
  const pausedRef = useRef(paused);
  const disableEscapeRef = useRef(disableEscape);
  const settingsRef = useRef(settings);
  const themeRef = useRef(theme);
  const onFinishRef = useRef(onFinish);
  const onSaveRecordRef = useRef(onSaveRecord);

  pausedRef.current = paused;
  disableEscapeRef.current = disableEscape;
  settingsRef.current = settings;
  themeRef.current = theme;
  onFinishRef.current = onFinish;
  onSaveRecordRef.current = onSaveRecord;

  const lastNoteEnd =
    chart.notes.length > 0
      ? Math.max(...chart.notes.map((n) => n.time + (n.duration ?? 0)))
      : 5;
  const fallbackDuration = Math.max(lastNoteEnd + 1.6, 5);
  const durationRef = useRef<number>(fallbackDuration);

  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    combo: 0,
    accuracy: 100,
    currentTime: 0,
    totalDuration: fallbackDuration,
    progress: 0,
  });

  const [readyAudio, setReadyAudio] = useState(!audioUrl);

  const stopSourceNode = useCallback(() => {
    const src = sourceNodeRef.current;
    if (src) {
      src.onended = null;
      try {
        src.stop();
      } catch {
        // already stopped
      }
      try {
        src.disconnect();
      } catch {
        // ignore
      }
      sourceNodeRef.current = null;
    }
  }, []);

  const startWebAudioAt = useCallback(
    (offsetSec: number) => {
      const ctx = audioEngine.getContext();
      const buffer = bufferRef.current;
      if (!ctx || !buffer) return;

      stopSourceNode();
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      if (!musicGainRef.current) {
        const gain = ctx.createGain();
        gain.gain.value = 0.85;
        gain.connect(ctx.destination);
        musicGainRef.current = gain;
      }

      const safeOffset = Math.max(0, Math.min(buffer.duration, offsetSec));
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(musicGainRef.current);

      const startAt = ctx.currentTime + 0.025;
      webAudioRef.current.active = true;
      webAudioRef.current.pausedOffset = safeOffset;
      webAudioRef.current.startedAtCtx = startAt - safeOffset;
      webAudioRef.current.ended = false;

      src.onended = () => {
        if (!pausedRef.current && sourceNodeRef.current === src) {
          webAudioRef.current.ended = true;
          clockRef.current.audioEnded = true;
        }
      };

      src.start(startAt, safeOffset);
      sourceNodeRef.current = src;
    },
    [stopSourceNode]
  );

  const getRawSongTime = useCallback((): number => {
    if (bufferRef.current) {
      if (pausedRef.current) return webAudioRef.current.pausedOffset;
      const ctx = audioEngine.getContext();
      if (ctx && webAudioRef.current.active) {
        const raw = ctx.currentTime - webAudioRef.current.startedAtCtx;
        const latency = audioEngine.getOutputLatency();
        return Math.max(0, raw - latency);
      }
      return webAudioRef.current.pausedOffset;
    }
    const audio = audioRef.current;
    if (audio) return audio.currentTime;
    return clockRef.current.elapsed;
  }, []);

  const completeSession = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;

    stopSourceNode();
    webAudioRef.current.active = false;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
    }

    const s = statsRef.current;
    const accuracy = calculateAccuracy(s.perfect, s.good, s.miss);
    const grade = calculateGrade(accuracy);

    const results: SessionResults = {
      origin,
      label: chart.title,
      score: s.score,
      maxCombo: s.maxCombo,
      accuracy,
      grade,
      perfectCount: s.perfect,
      goodCount: s.good,
      missCount: s.miss,
      totalNotes: notesRef.current.length,
      isNewRecord: false,
      difficulty,
    };

    const recordKey =
      origin === 'quick' && difficulty
        ? `quick:${difficulty}`
        : `chart:${chart.title.toLowerCase().trim()}`;

    if (origin !== 'editor') {
      results.isNewRecord = onSaveRecordRef.current(recordKey, results);
    }

    if (settingsRef.current.sfxEnabled) {
      audioEngine.playFinish(settingsRef.current.sfxVolume);
    }

    onFinishRef.current(results);
  }, [chart.title, difficulty, origin]);

  const spawnBurst = useCallback(
    (
      x: number,
      y: number,
      judgment: Judgment,
      baseRadius: number,
      labelOverride?: string
    ) => {
      const isDark = true;
      const tr = tFor(settingsRef.current.language);

      if (judgment === 'parfait') {
        const emerald = isDark ? '#4ADE80' : '#16A34A';
        const amber = isDark ? '#FBBF24' : '#D97706';

        flaresRef.current.push({
          x,
          y,
          radius: baseRadius * 0.9,
          maxRadius: baseRadius * 2.25,
          life: 0,
          maxLife: 0.42,
          color: emerald,
          lineWidth: 4,
        });
        flaresRef.current.push({
          x,
          y,
          radius: baseRadius * 0.65,
          maxRadius: baseRadius * 1.7,
          life: 0,
          maxLife: 0.34,
          color: amber,
          lineWidth: 2.5,
        });

        const count = 18;
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.28;
          const speed = 130 + Math.random() * 190;
          particlesRef.current.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: 2.5 + Math.random() * 3.5,
            life: 0,
            maxLife: 0.45 + Math.random() * 0.2,
            color: i % 3 === 0 ? amber : emerald,
          });
        }

        textsRef.current.push({
          x,
          y: y - baseRadius * 0.35,
          text: labelOverride ?? tr.judgePerfect,
          color: emerald,
          life: 0,
          maxLife: 0.68,
        });
      } else if (judgment === 'bien') {
        const green = isDark ? '#22C55E' : '#15803D';

        flaresRef.current.push({
          x,
          y,
          radius: baseRadius * 0.92,
          maxRadius: baseRadius * 1.85,
          life: 0,
          maxLife: 0.34,
          color: green,
          lineWidth: 3,
        });

        const count = 11;
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
          const speed = 90 + Math.random() * 130;
          particlesRef.current.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: 2 + Math.random() * 2.5,
            life: 0,
            maxLife: 0.36 + Math.random() * 0.14,
            color: green,
          });
        }

        textsRef.current.push({
          x,
          y: y - baseRadius * 0.35,
          text: labelOverride ?? tr.judgeGood,
          color: isDark ? '#FBBF24' : '#B45309',
          life: 0,
          maxLife: 0.62,
        });
      } else {
        const red = isDark ? '#F43F5E' : '#E11D48';

        flaresRef.current.push({
          x,
          y,
          radius: baseRadius * 0.95,
          maxRadius: baseRadius * 1.45,
          life: 0,
          maxLife: 0.3,
          color: red,
          lineWidth: 2.5,
        });

        textsRef.current.push({
          x,
          y: y - baseRadius * 0.2,
          text: labelOverride ?? tr.judgeMiss,
          color: red,
          life: 0,
          maxLife: 0.68,
        });
      }
    },
    []
  );

  const resolveHoldNote = useCallback(
    (
      note: ActiveNote,
      evalTime: number,
      succeeded: boolean,
      nx: number,
      ny: number,
      baseRadius: number
    ) => {
      const s = statsRef.current;
      note.resolvedAt = evalTime;
      heldKeysRef.current.delete(note.key);
      lastResolvedRef.current = { key: note.key, time: evalTime };

      if (succeeded) {
        const j: 'parfait' | 'bien' = note.initialJudgment ?? 'parfait';
        note.status = 'hit';
        note.judgment = j;
        s.combo += 1;
        s.maxCombo = Math.max(s.maxCombo, s.combo);
        if (j === 'parfait') {
          s.perfect += 1;
          s.score += Math.round(240 * getComboMultiplier(s.combo));
        } else {
          s.good += 1;
          s.score += Math.round(120 * getComboMultiplier(s.combo));
        }
        keyFlashRef.current.set(note.key, { ts: performance.now(), tone: j });
        spawnBurst(nx, ny, j, baseRadius, 'HOLD ✓');
        if (settingsRef.current.sfxEnabled) {
          audioEngine.playHit(j, settingsRef.current.sfxVolume, s.combo);
        }
      } else {
        note.status = 'miss';
        note.judgment = 'rate';
        s.combo = 0;
        s.miss += 1;
        keyFlashRef.current.set(note.key, { ts: performance.now(), tone: 'rate' });
        spawnBurst(nx, ny, 'rate', baseRadius, tFor(settingsRef.current.language).judgeReleased);
        if (settingsRef.current.sfxEnabled) {
          audioEngine.playMiss(settingsRef.current.sfxVolume);
        }
      }
    },
    [spawnBurst]
  );

  // Initialize / reset session state
  useEffect(() => {
    audioEngine.unlock();
    finishedRef.current = false;

    const sortedNotes: ActiveNote[] = [...chart.notes]
      .sort((a, b) => a.time - b.time)
      .map((n) => ({ ...n, status: 'pending' }));

    notesRef.current = sortedNotes;
    particlesRef.current = [];
    flaresRef.current = [];
    textsRef.current = [];
    lastResolvedRef.current = null;
    keyFlashRef.current.clear();
    heldKeysRef.current.clear();
    pointerToKeyRef.current.clear();
    statsRef.current = {
      score: 0,
      combo: 0,
      maxCombo: 0,
      perfect: 0,
      good: 0,
      miss: 0,
    };
    clockRef.current = {
      elapsed: 0,
      lastFrameTs: performance.now(),
      audioEnded: false,
      lastBeatIndex: -1,
    };

    const computedDuration =
      sortedNotes.length > 0
        ? Math.max(
            Math.max(...sortedNotes.map((n) => n.time + (n.duration ?? 0))) + 1.6,
            5
          )
        : 5;
    durationRef.current = computedDuration;

    setHud({
      score: 0,
      combo: 0,
      accuracy: 100,
      currentTime: 0,
      totalDuration: computedDuration,
      progress: 0,
    });

    // Reset Web Audio playback state
    stopSourceNode();
    bufferRef.current = null;
    webAudioRef.current = {
      active: false,
      startedAtCtx: 0,
      pausedOffset: 0,
      ended: false,
    };

    if (audioUrl) {
      setReadyAudio(false);
      let cancelled = false;
      let fallbackAudio: HTMLAudioElement | null = null;

      void audioEngine
        .loadAudioBuffer(audioUrl)
        .then((decoded) => {
          if (cancelled) return;
          bufferRef.current = decoded;
          durationRef.current = Math.max(decoded.duration, computedDuration - 0.6);
          setReadyAudio(true);
          if (!pausedRef.current && !finishedRef.current) {
            startWebAudioAt(0);
          }
        })
        .catch(() => {
          if (cancelled) return;
          // Graceful fallback to HTMLAudioElement if decoding fails
          const audio = new Audio(audioUrl);
          audio.preload = 'auto';
          audio.volume = 0.85;
          fallbackAudio = audio;
          audioRef.current = audio;

          const handleLoaded = () => {
            if (cancelled) return;
            if (Number.isFinite(audio.duration) && audio.duration > 0) {
              durationRef.current = Math.max(audio.duration, computedDuration - 0.6);
            }
            setReadyAudio(true);
            if (!pausedRef.current) {
              void audio.play().catch(() => {
                // ignore
              });
            }
          };

          const handleEnded = () => {
            clockRef.current.audioEnded = true;
          };

          audio.addEventListener('canplay', handleLoaded, { once: true });
          audio.addEventListener('ended', handleEnded);
          if (audio.readyState >= 3) handleLoaded();
        });

      return () => {
        cancelled = true;
        stopSourceNode();
        bufferRef.current = null;
        webAudioRef.current.active = false;
        if (fallbackAudio) {
          fallbackAudio.pause();
          fallbackAudio.src = '';
        }
        audioRef.current = null;
      };
    } else {
      audioRef.current = null;
      setReadyAudio(true);
      return undefined;
    }
  }, [audioUrl, chart, sessionKey, startWebAudioAt, stopSourceNode]);

  // Sync audio playback with pause state
  useEffect(() => {
    if (bufferRef.current) {
      if (paused) {
        if (webAudioRef.current.active) {
          const ctx = audioEngine.getContext();
          if (ctx) {
            webAudioRef.current.pausedOffset = Math.max(
              0,
              ctx.currentTime - webAudioRef.current.startedAtCtx
            );
          }
          stopSourceNode();
          webAudioRef.current.active = false;
        }
      } else {
        clockRef.current.lastFrameTs = performance.now();
        if (readyAudio && !finishedRef.current && !webAudioRef.current.active) {
          startWebAudioAt(webAudioRef.current.pausedOffset);
        }
      }
      return;
    }

    const audio = audioRef.current;
    if (paused) {
      if (audio) audio.pause();
    } else {
      clockRef.current.lastFrameTs = performance.now();
      if (audio && readyAudio && !finishedRef.current) {
        void audio.play().catch(() => {
          // ignore
        });
      }
    }
  }, [paused, readyAudio, startWebAudioAt, stopSourceNode]);

  // Keyboard + multi-touch input evaluation (supports both TAP and HOLD notes)
  useEffect(() => {
    const getNotePoint = (note: ActiveNote): { x: number; y: number; baseRadius: number } => {
      const canvas = canvasRef.current;
      const width = canvas ? canvas.clientWidth : window.innerWidth;
      const height = canvas ? canvas.clientHeight : window.innerHeight;
      const baseRadius = Math.max(24, Math.min(38, Math.min(width, height) * 0.056));
      const kb = computeKeyboardLayout(width, height, settingsRef.current.keyboardLayout);
      const rect = kb.byKey.get(note.key);
      if (rect) return { x: rect.cx, y: rect.cy, baseRadius };
      return { x: note.x * width, y: note.y * height, baseRadius };
    };

    const triggerKeyPress = (pressed: string) => {
      if (pausedRef.current || finishedRef.current) return;

      audioEngine.unlock();
      heldKeysRef.current.add(pressed);

      const rawTime = getRawSongTime();
      const currentTime = rawTime - settingsRef.current.audioOffsetMs / 1000;

      // Active notes that are visible on screen (within approachTime before or GOOD_WINDOW after)
      const pendingNotes = notesRef.current.filter((n) => n.status === 'pending');

      // Find earliest pending note matching the pressed key within playable evaluation range
      let matchedNote: ActiveNote | null = null;
      let matchedDiff = Infinity;

      for (const n of pendingNotes) {
        const diff = Math.abs(n.time - currentTime);
        if (n.key === pressed && diff <= chart.approachTime * 0.85) {
          if (diff < matchedDiff) {
            matchedNote = n;
            matchedDiff = diff;
          }
          // Prefer earliest note inside the hit window
          if (diff <= GOOD_WINDOW) break;
        }
      }

      const s = statsRef.current;

      if (matchedNote) {
        const pt = getNotePoint(matchedNote);
        const nx = pt.x;
        const ny = pt.y;
        const isHold = Boolean(matchedNote.duration && matchedNote.duration > 0.1);

        if (isHold && matchedDiff <= GOOD_WINDOW) {
          // Begin holding the note; finalize judgment on completion or early release
          const startJudge: 'parfait' | 'bien' = matchedDiff <= PERFECT_WINDOW ? 'parfait' : 'bien';
          matchedNote.status = 'holding';
          matchedNote.initialJudgment = startJudge;
          matchedNote.holdStartTime = currentTime;
          matchedNote.lastHoldTick = currentTime;
          s.score += startJudge === 'parfait' ? 150 : 75;

          keyFlashRef.current.set(pressed, { ts: performance.now(), tone: startJudge });
          flaresRef.current.push({
            x: nx,
            y: ny,
            radius: pt.baseRadius * 0.88,
            maxRadius: pt.baseRadius * 1.9,
            life: 0,
            maxLife: 0.34,
            color: startJudge === 'parfait' ? '#4ADE80' : '#FBBF24',
            lineWidth: 3.5,
          });
          textsRef.current.push({
            x: nx,
            y: ny - pt.baseRadius * 0.4,
            text: 'HOLD',
            color: startJudge === 'parfait' ? '#4ADE80' : '#FBBF24',
            life: 0,
            maxLife: 0.42,
          });
          if (settingsRef.current.sfxEnabled) {
            audioEngine.playHit(startJudge, settingsRef.current.sfxVolume, s.combo + 1);
          }
          return;
        }

        lastResolvedRef.current = { key: matchedNote.key, time: matchedNote.time };

        if (matchedDiff <= PERFECT_WINDOW) {
          matchedNote.status = 'hit';
          matchedNote.judgment = 'parfait';
          matchedNote.resolvedAt = currentTime;
          s.combo += 1;
          s.maxCombo = Math.max(s.maxCombo, s.combo);
          s.perfect += 1;
          s.score += Math.round(300 * getComboMultiplier(s.combo));

          keyFlashRef.current.set(pressed, { ts: performance.now(), tone: 'parfait' });
          spawnBurst(nx, ny, 'parfait', pt.baseRadius);
          if (settingsRef.current.sfxEnabled) {
            audioEngine.playHit('parfait', settingsRef.current.sfxVolume, s.combo);
          }
        } else if (matchedDiff <= GOOD_WINDOW) {
          matchedNote.status = 'hit';
          matchedNote.judgment = 'bien';
          matchedNote.resolvedAt = currentTime;
          s.combo += 1;
          s.maxCombo = Math.max(s.maxCombo, s.combo);
          s.good += 1;
          s.score += Math.round(100 * getComboMultiplier(s.combo));

          keyFlashRef.current.set(pressed, { ts: performance.now(), tone: 'bien' });
          spawnBurst(nx, ny, 'bien', pt.baseRadius);
          if (settingsRef.current.sfxEnabled) {
            audioEngine.playHit('bien', settingsRef.current.sfxVolume, s.combo);
          }
        } else {
          // Pressed too early (> ±180ms)
          matchedNote.status = 'miss';
          matchedNote.judgment = 'rate';
          matchedNote.resolvedAt = currentTime;
          s.combo = 0;
          s.miss += 1;

          keyFlashRef.current.set(pressed, { ts: performance.now(), tone: 'rate' });
          spawnBurst(nx, ny, 'rate', pt.baseRadius);
          if (settingsRef.current.sfxEnabled) {
            audioEngine.playMiss(settingsRef.current.sfxVolume);
          }
        }
        return;
      }

      // Flash pressed key subtly even if no note matched
      keyFlashRef.current.set(pressed, { ts: performance.now(), tone: 'neutral' });

      // Wrong key pressed while a note is actively inside or very near the hit window
      const activeWrong = pendingNotes.find(
        (n) => Math.abs(n.time - currentTime) <= Math.max(GOOD_WINDOW + 0.14, 0.32)
      );

      if (activeWrong) {
        activeWrong.status = 'miss';
        activeWrong.judgment = 'rate';
        activeWrong.resolvedAt = currentTime;
        s.combo = 0;
        s.miss += 1;

        const pt = getNotePoint(activeWrong);
        keyFlashRef.current.set(activeWrong.key, { ts: performance.now(), tone: 'rate' });
        spawnBurst(pt.x, pt.y, 'rate', pt.baseRadius);
        if (settingsRef.current.sfxEnabled) {
          audioEngine.playMiss(settingsRef.current.sfxVolume);
        }
      }
    };

    const triggerKeyRelease = (released: string) => {
      heldKeysRef.current.delete(released);
      if (pausedRef.current || finishedRef.current) return;

      const rawTime = getRawSongTime();
      const currentTime = rawTime - settingsRef.current.audioOffsetMs / 1000;

      const holdingNote = notesRef.current.find(
        (n) => n.status === 'holding' && n.key === released
      );
      if (!holdingNote) return;

      const holdEnd = holdingNote.time + (holdingNote.duration ?? 0);
      const remaining = holdEnd - currentTime;
      const pt = getNotePoint(holdingNote);
      // Forgiving 220ms release window so holds always feel fair and crisp
      resolveHoldNote(holdingNote, currentTime, remaining <= 0.22, pt.x, pt.y, pt.baseRadius);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;

      if (e.key === 'Escape') {
        if (!finishedRef.current && !disableEscapeRef.current) {
          e.preventDefault();
          onTogglePause();
        }
        return;
      }

      if (pausedRef.current || finishedRef.current) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const pressed = normalizeKeyChar(e.key);
      if (!pressed) return;

      e.preventDefault();
      triggerKeyPress(pressed);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const released = normalizeKeyChar(e.key);
      if (!released) return;
      triggerKeyRelease(released);
    };

    const findKeyAtClientPoint = (clientX: number, clientY: number): string | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const kb = computeKeyboardLayout(rect.width, rect.height, settingsRef.current.keyboardLayout);
      const maxHitDist = Math.max(kb.keySize * 0.62, kb.keySize / 2 + 12);

      let closestKey: string | null = null;
      let closestDist = Infinity;
      for (const kRect of kb.rects) {
        const dist = Math.hypot(x - kRect.cx, y - kRect.cy);
        if (dist <= maxHitDist && dist < closestDist) {
          closestDist = dist;
          closestKey = kRect.key;
        }
      }
      return closestKey;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (pausedRef.current || finishedRef.current) return;

      const hitKey = findKeyAtClientPoint(e.clientX, e.clientY);
      if (!hitKey) return;

      e.preventDefault();
      pointerToKeyRef.current.set(e.pointerId, hitKey);
      const canvas = canvasRef.current;
      if (canvas) {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // ignore synthetic event capture failures
        }
      }
      triggerKeyPress(hitKey);
    };

    const handlePointerRelease = (e: PointerEvent) => {
      const releasedKey = pointerToKeyRef.current.get(e.pointerId);
      if (!releasedKey) return;
      pointerToKeyRef.current.delete(e.pointerId);

      // Only release if no other finger is still holding this exact key
      for (const activeKey of pointerToKeyRef.current.values()) {
        if (activeKey === releasedKey) return;
      }
      triggerKeyRelease(releasedKey);
    };

    const handleBlur = () => {
      heldKeysRef.current.clear();
      pointerToKeyRef.current.clear();
      if (pausedRef.current || finishedRef.current) return;
      const rawTime = getRawSongTime();
      const currentTime = rawTime - settingsRef.current.audioOffsetMs / 1000;
      for (const n of notesRef.current) {
        if (n.status === 'holding') {
          const holdEnd = n.time + (n.duration ?? 0);
          const pt = getNotePoint(n);
          resolveHoldNote(n, currentTime, holdEnd - currentTime <= 0.22, pt.x, pt.y, pt.baseRadius);
        }
      }
    };

    const canvas = canvasRef.current;
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    if (canvas) {
      canvas.addEventListener('pointerdown', handlePointerDown);
      canvas.addEventListener('pointerup', handlePointerRelease);
      canvas.addEventListener('pointercancel', handlePointerRelease);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      if (canvas) {
        canvas.removeEventListener('pointerdown', handlePointerDown);
        canvas.removeEventListener('pointerup', handlePointerRelease);
        canvas.removeEventListener('pointercancel', handlePointerRelease);
      }
    };
  }, [chart.approachTime, getRawSongTime, onTogglePause, resolveHoldNote, spawnBurst]);

  // Main 60fps canvas animation loop
  useEffect(() => {
    let rafId = 0;
    let lastHudPush = 0;

    const render = (ts: number) => {
      rafId = requestAnimationFrame(render);

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const dtRaw = (ts - clockRef.current.lastFrameTs) / 1000;
      clockRef.current.lastFrameTs = ts;
      const dt = Math.min(0.05, Math.max(0, dtRaw));

      const hasMusic = Boolean(bufferRef.current || audioRef.current);
      let currentTime = clockRef.current.elapsed;

      if (!pausedRef.current && !finishedRef.current && readyAudio) {
        if (hasMusic) {
          currentTime = getRawSongTime();
          clockRef.current.elapsed = currentTime;
        } else {
          clockRef.current.elapsed += dt;
          currentTime = clockRef.current.elapsed;
        }

        // Optional metronome (only when no audio track or explicitly desired)
        if (!hasMusic && settingsRef.current.metronomeEnabled && settingsRef.current.sfxEnabled) {
          const bpm = chart.bpm ?? settingsRef.current.metronomeBpm;
          const beatSec = 60 / bpm;
          const beatIndex = Math.floor(currentTime / beatSec);
          if (beatIndex > clockRef.current.lastBeatIndex && beatIndex >= 0) {
            clockRef.current.lastBeatIndex = beatIndex;
            audioEngine.playMetronome(beatIndex % 4 === 0, settingsRef.current.sfxVolume);
          }
        }

        // Expire missed notes past GOOD_WINDOW and advance active HOLD notes
        const baseRadius = Math.max(24, Math.min(38, Math.min(width, height) * 0.056));
        const evalTime = currentTime - settingsRef.current.audioOffsetMs / 1000;
        const kbForUpdate = computeKeyboardLayout(
          width,
          height,
          settingsRef.current.keyboardLayout
        );

        for (const n of notesRef.current) {
          if (n.status === 'holding') {
            const holdEnd = n.time + (n.duration ?? 0);
            const rect = kbForUpdate.byKey.get(n.key);
            const mx = rect ? rect.cx : n.x * width;
            const my = rect ? rect.cy : n.y * height;

            // Award hold tick points & emit subtle glowing spark particles every 0.1s
            if (evalTime - (n.lastHoldTick ?? evalTime) >= 0.1) {
              n.lastHoldTick = evalTime;
              statsRef.current.score += 25;
              const angle = Math.random() * Math.PI * 2;
              const rEdge = kbForUpdate.keySize * 0.56;
              particlesRef.current.push({
                x: mx + Math.cos(angle) * rEdge,
                y: my + Math.sin(angle) * rEdge,
                vx: Math.cos(angle) * (28 + Math.random() * 44),
                vy: Math.sin(angle) * (28 + Math.random() * 44) - 18,
                size: 2.2 + Math.random() * 2,
                life: 0,
                maxLife: 0.34,
                color: n.initialJudgment === 'parfait' ? '#4ADE80' : '#FBBF24',
              });
            }

            if (evalTime >= holdEnd) {
              resolveHoldNote(n, evalTime, true, mx, my, baseRadius);
            }
          } else if (n.status === 'pending' && evalTime - n.time > GOOD_WINDOW) {
            n.status = 'miss';
            n.judgment = 'rate';
            n.resolvedAt = evalTime;
            statsRef.current.combo = 0;
            statsRef.current.miss += 1;

            const rect = kbForUpdate.byKey.get(n.key);
            const mx = rect ? rect.cx : n.x * width;
            const my = rect ? rect.cy : n.y * height;
            lastResolvedRef.current = { key: n.key, time: n.time };
            keyFlashRef.current.set(n.key, { ts, tone: 'rate' });
            spawnBurst(mx, my, 'rate', baseRadius);
            if (settingsRef.current.sfxEnabled) {
              audioEngine.playMiss(settingsRef.current.sfxVolume);
            }
          }
        }

        // End-of-session check
        const allResolved = notesRef.current.every(
          (n) => n.status !== 'pending' && n.status !== 'holding'
        );
        const lastEnd =
          notesRef.current.length > 0
            ? Math.max(...notesRef.current.map((n) => n.time + (n.duration ?? 0)))
            : 0;
        const reachedEnd = hasMusic
          ? clockRef.current.audioEnded || currentTime >= durationRef.current
          : currentTime >= durationRef.current ||
            (allResolved &&
              notesRef.current.length > 0 &&
              currentTime >= lastEnd + 0.9);

        if (reachedEnd) {
          completeSession();
          return;
        }
      }

      const evalTime = currentTime - settingsRef.current.audioOffsetMs / 1000;
      const isDark = themeRef.current === 'dark';
      const approach = chart.approachTime;

      // Determine next pending note for timing highlights
      let nextPendingId: string | null = null;
      const pendingUpcoming: ActiveNote[] = [];
      for (const n of notesRef.current) {
        if (n.status === 'pending') {
          if (pendingUpcoming.length < 3) pendingUpcoming.push(n);
          if (!nextPendingId && n.time - evalTime <= approach) {
            nextPendingId = n.id;
          }
        }
      }

      // Draw active notes (pending + actively holding) on the airy osu!-styled keyboard layout
      const visibleNotes = notesRef.current.filter(
        (n) =>
          n.status === 'holding' ||
          (n.status === 'pending' &&
            n.time - evalTime <= approach &&
            evalTime - n.time <= GOOD_WINDOW + 0.05)
      );

      {
        const kb = computeKeyboardLayout(width, height, settingsRef.current.keyboardLayout);
        const nowMs = performance.now();
        const keyR = kb.keySize / 2;

        // Map active note per key (prioritize currently holding note)
        const noteByKey = new Map<string, ActiveNote>();
        for (const n of visibleNotes) {
          const existing = noteByKey.get(n.key);
          if (!existing || (n.status === 'holding' && existing.status !== 'holding')) {
            noteByKey.set(n.key, n);
          }
        }

        // Guitar Hero–style vertical perspective falling highway leading straight to each key
        const highwayTopY = 10;
        const strikeY = Math.max(highwayTopY + 72, kb.topY - 14);
        const trackH = strikeY - highwayTopY;
        const highwayCx = width / 2;

        const firstRect = kb.rects[0];
        const minKeyX = firstRect
          ? Math.min(...kb.rects.map((r) => r.x))
          : width * 0.1;
        const maxKeyX = firstRect
          ? Math.max(...kb.rects.map((r) => r.x + r.w))
          : width * 0.9;
        const bottomHalfW = Math.max(120, (maxKeyX - minKeyX) / 2 + 12);
        const topScale = 0.62;
        const topHalfW = bottomHalfW * topScale;

        const projectHighway = (targetX: number, uRaw: number) => {
          // u = 0 at top horizon, u = 1 at strike line right above the keyboard
          const u = Math.max(-0.08, Math.min(1.08, uRaw));
          // Slight perspective acceleration so notes gather visual speed near the strike bar
          const depth = u <= 0 ? u : Math.pow(u, 1.32);
          const scale = topScale + (1 - topScale) * depth;
          const x = highwayCx + (targetX - highwayCx) * scale;
          const y = highwayTopY + depth * trackH;
          return { x, y, scale, depth };
        };

        ctx.save();

        // Trapezoid highway deck fading in smoothly from the top horizon
        ctx.beginPath();
        ctx.moveTo(highwayCx - topHalfW, highwayTopY);
        ctx.lineTo(highwayCx + topHalfW, highwayTopY);
        ctx.lineTo(highwayCx + bottomHalfW, strikeY);
        ctx.lineTo(highwayCx - bottomHalfW, strikeY);
        ctx.closePath();

        const deckGrad = ctx.createLinearGradient(0, highwayTopY, 0, strikeY);
        if (isDark) {
          deckGrad.addColorStop(0, 'rgba(9, 12, 18, 0.08)');
          deckGrad.addColorStop(0.28, 'rgba(13, 18, 26, 0.56)');
          deckGrad.addColorStop(1, 'rgba(13, 18, 26, 0.84)');
        } else {
          deckGrad.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
          deckGrad.addColorStop(0.3, 'rgba(241, 245, 249, 0.52)');
          deckGrad.addColorStop(1, 'rgba(255, 255, 255, 0.78)');
        }
        ctx.fillStyle = deckGrad;
        ctx.fill();

        // Clip scrolling grid lines & falling notes inside the trapezoid deck
        ctx.save();
        ctx.clip();

        // Subtle perspective lane dividers matching the top row key columns
        const topRowKeys = KEYBOARD_ROWS[settingsRef.current.keyboardLayout][0] ?? [];
        ctx.lineWidth = 1;
        for (const k of topRowKeys) {
          const r = kb.byKey.get(k);
          if (!r) continue;
          const pTop = projectHighway(r.cx, 0);
          const pBot = projectHighway(r.cx, 1);
          const laneGrad = ctx.createLinearGradient(pTop.x, pTop.y, pBot.x, pBot.y);
          laneGrad.addColorStop(0, isDark ? 'rgba(255, 255, 255, 0.015)' : 'rgba(15, 23, 42, 0.015)');
          laneGrad.addColorStop(1, isDark ? 'rgba(255, 255, 255, 0.075)' : 'rgba(15, 23, 42, 0.08)');
          ctx.strokeStyle = laneGrad;
          ctx.beginPath();
          ctx.moveTo(pTop.x, pTop.y);
          ctx.lineTo(pBot.x, pBot.y);
          ctx.stroke();
        }

        // Look-ahead time window (shows notes descending cleanly toward the keyboard)
        const lookAhead = Math.max(approach * 1.45, 1.85);

        // Scrolling horizontal beat bars for Guitar Hero sense of rhythm & speed
        const highwayBpm = chart.bpm ?? settingsRef.current.metronomeBpm ?? 120;
        const beatInterval = 60 / Math.max(40, highwayBpm);
        const firstBeatIdx = Math.floor(evalTime / beatInterval);
        const lastBeatIdx = Math.ceil((evalTime + lookAhead) / beatInterval);
        for (let bi = firstBeatIdx; bi <= lastBeatIdx; bi++) {
          const beatTime = bi * beatInterval;
          const u = 1 - (beatTime - evalTime) / lookAhead;
          if (u <= 0.02 || u >= 1.0) continue;
          const pL = projectHighway(highwayCx - bottomHalfW, u);
          const pR = projectHighway(highwayCx + bottomHalfW, u);
          const isMeasure = bi % 4 === 0;
          ctx.beginPath();
          ctx.moveTo(pL.x, pL.y);
          ctx.lineTo(pR.x, pR.y);
          ctx.lineWidth = isMeasure ? 1.5 : 1;
          ctx.strokeStyle = isDark
            ? `rgba(255, 255, 255, ${(isMeasure ? 0.14 : 0.06) * Math.min(1, u * 1.8)})`
            : `rgba(15, 23, 42, ${(isMeasure ? 0.12 : 0.05) * Math.min(1, u * 1.8)})`;
          ctx.stroke();
        }

        // Upcoming notes descending top -> bottom straight into their target key lane
        const upcomingCue = notesRef.current.filter(
          (n) =>
            (n.status === 'holding' || n.status === 'pending') &&
            n.time - evalTime <= lookAhead &&
            evalTime - (n.time + (n.duration ?? 0)) <= GOOD_WINDOW
        );

        // Highlight active lane columns subtly right behind the imminent falling notes
        for (const n of upcomingCue) {
          const targetRect = kb.byKey.get(n.key);
          if (!targetRect) continue;
          const rem = n.time - evalTime;
          if (rem > approach && n.status !== 'holding') continue;
          const isHolding = n.status === 'holding';
          const isNext = n.id === nextPendingId;
          if (!isHolding && !isNext) continue;
          const uHead = isHolding ? 1 : Math.max(0, 1 - rem / lookAhead);
          const pTop = projectHighway(targetRect.cx, Math.max(0, uHead - 0.18));
          const pBot = projectHighway(targetRect.cx, 1);
          ctx.beginPath();
          ctx.moveTo(pTop.x - keyR * pTop.scale * 0.65, pTop.y);
          ctx.lineTo(pTop.x + keyR * pTop.scale * 0.65, pTop.y);
          ctx.lineTo(pBot.x + keyR * 0.72, pBot.y);
          ctx.lineTo(pBot.x - keyR * 0.72, pBot.y);
          ctx.closePath();
          const colGlow = ctx.createLinearGradient(0, pTop.y, 0, pBot.y);
          if (isHolding) {
            colGlow.addColorStop(0, 'rgba(74, 222, 128, 0)');
            colGlow.addColorStop(1, isDark ? 'rgba(74, 222, 128, 0.22)' : 'rgba(21, 128, 61, 0.16)');
          } else {
            colGlow.addColorStop(0, 'rgba(251, 191, 36, 0)');
            colGlow.addColorStop(1, isDark ? 'rgba(74, 222, 128, 0.14)' : 'rgba(21, 128, 61, 0.1)');
          }
          ctx.fillStyle = colGlow;
          ctx.fill();
        }

        // Draw falling HOLD sustain ribbons and note pucks (furthest first, nearest on top)
        for (let i = upcomingCue.length - 1; i >= 0; i--) {
          const n = upcomingCue[i];
          const targetRect = kb.byKey.get(n.key);
          const targetX = targetRect ? targetRect.cx : n.x * width;
          const isHold = Boolean(n.duration && n.duration > 0.1);
          const isHolding = n.status === 'holding';
          const rem = n.time - evalTime;
          const holdEnd = n.time + (n.duration ?? 0);

          const rawUHead = 1 - rem / lookAhead;
          const uHead = isHolding ? 1 : rawUHead;
          const uTail = Math.max(0, 1 - (holdEnd - evalTime) / lookAhead);

          const headPt = projectHighway(targetX, uHead);
          const tailPt = projectHighway(targetX, uTail);
          const inPerf = isHolding || Math.abs(rem) <= PERFECT_WINDOW;
          const isNext = n.id === nextPendingId;
          const fadeIn = isHolding ? 1 : Math.max(0, Math.min(1, uHead * 3.8));

          ctx.save();
          ctx.globalAlpha = fadeIn;

          // Guitar Hero vertical sustain ribbon for HOLD notes
          if (isHold && headPt.y > tailPt.y + 2) {
            const halfWHead = Math.max(5, kb.keySize * 0.22 * headPt.scale);
            const halfWTail = Math.max(3, kb.keySize * 0.17 * tailPt.scale);

            ctx.beginPath();
            ctx.moveTo(tailPt.x - halfWTail, tailPt.y);
            ctx.lineTo(tailPt.x + halfWTail, tailPt.y);
            ctx.lineTo(headPt.x + halfWHead, headPt.y);
            ctx.lineTo(headPt.x - halfWHead, headPt.y);
            ctx.closePath();

            const ribGrad = ctx.createLinearGradient(0, tailPt.y, 0, headPt.y);
            if (isHolding) {
              ribGrad.addColorStop(0, isDark ? 'rgba(251, 191, 36, 0.5)' : 'rgba(217, 119, 6, 0.42)');
              ribGrad.addColorStop(1, isDark ? 'rgba(74, 222, 128, 0.85)' : 'rgba(21, 128, 61, 0.78)');
            } else {
              ribGrad.addColorStop(0, isDark ? 'rgba(251, 191, 36, 0.28)' : 'rgba(217, 119, 6, 0.22)');
              ribGrad.addColorStop(1, isDark ? 'rgba(251, 191, 36, 0.65)' : 'rgba(217, 119, 6, 0.55)');
            }
            ctx.fillStyle = ribGrad;
            ctx.fill();

            ctx.lineWidth = Math.max(1.2, 1.8 * headPt.scale);
            ctx.strokeStyle = isHolding
              ? isDark
                ? '#4ADE80'
                : '#15803D'
              : isDark
                ? 'rgba(251, 191, 36, 0.88)'
                : 'rgba(217, 119, 6, 0.84)';
            ctx.stroke();

            // Glowing center spine inside the hold ribbon
            ctx.beginPath();
            ctx.moveTo(tailPt.x, tailPt.y);
            ctx.lineTo(headPt.x, headPt.y);
            ctx.lineWidth = Math.max(1.5, 2.8 * headPt.scale);
            ctx.strokeStyle = isHolding
              ? 'rgba(220, 252, 231, 0.9)'
              : 'rgba(254, 243, 199, 0.65)';
            ctx.stroke();

            // Tail cap dot
            ctx.beginPath();
            ctx.arc(tailPt.x, tailPt.y, Math.max(3, 5 * tailPt.scale), 0, Math.PI * 2);
            ctx.fillStyle = isDark ? '#FBBF24' : '#D97706';
            ctx.fill();
          }

          // Falling Guitar Hero note disc/pill
          const puckW = Math.max(22, kb.keySize * 0.86 * headPt.scale);
          const puckH = Math.max(16, kb.keySize * 0.54 * headPt.scale);
          const puckX = headPt.x - puckW / 2;
          const puckY = headPt.y - puckH / 2;

          if (isHolding || inPerf || isNext) {
            const halo = ctx.createRadialGradient(
              headPt.x,
              headPt.y,
              puckH * 0.2,
              headPt.x,
              headPt.y,
              puckW * 0.95
            );
            halo.addColorStop(
              0,
              isHolding
                ? 'rgba(74, 222, 128, 0.48)'
                : inPerf
                  ? 'rgba(251, 191, 36, 0.42)'
                  : 'rgba(74, 222, 128, 0.28)'
            );
            halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(headPt.x, headPt.y, puckW * 0.95, 0, Math.PI * 2);
            ctx.fill();
          }

          drawRoundedRect(ctx, puckX, puckY, puckW, puckH, puckH / 2);
          ctx.fillStyle = isHolding
            ? isDark
              ? '#4ADE80'
              : '#15803D'
            : inPerf
              ? isDark
                ? '#FBBF24'
                : '#D97706'
              : isNext
                ? isDark
                  ? '#22C55E'
                  : '#15803D'
                : isHold
                  ? isDark
                    ? 'rgba(54, 40, 14, 0.96)'
                    : 'rgba(255, 251, 235, 0.98)'
                  : isDark
                    ? 'rgba(20, 27, 38, 0.95)'
                    : 'rgba(255, 255, 255, 0.96)';
          ctx.fill();

          ctx.lineWidth = Math.max(1.5, (isHold ? 2.4 : 2) * headPt.scale);
          ctx.strokeStyle = isHolding
            ? '#FFFFFF'
            : inPerf || isHold
              ? isDark
                ? '#FDE68A'
                : '#B45309'
              : isNext
                ? '#ECFDF5'
                : isDark
                  ? 'rgba(74, 222, 128, 0.62)'
                  : 'rgba(21, 128, 61, 0.56)';
          ctx.stroke();

          ctx.fillStyle =
            isHolding || inPerf || isNext
              ? '#090C12'
              : isDark
                ? '#F8FAFC'
                : '#0F172A';
          ctx.font = `800 ${Math.max(9, Math.round(puckH * 0.66))}px "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(n.key, headPt.x, headPt.y + 0.5);

          ctx.restore();
        }
        ctx.restore(); // end trapezoid clip

        // Left & right highway outer rails
        const railGradL = ctx.createLinearGradient(0, highwayTopY, 0, strikeY);
        railGradL.addColorStop(0, isDark ? 'rgba(74, 222, 128, 0.05)' : 'rgba(21, 128, 61, 0.05)');
        railGradL.addColorStop(1, isDark ? 'rgba(74, 222, 128, 0.55)' : 'rgba(21, 128, 61, 0.45)');
        ctx.strokeStyle = railGradL;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(highwayCx - topHalfW, highwayTopY);
        ctx.lineTo(highwayCx - bottomHalfW, strikeY);
        ctx.moveTo(highwayCx + topHalfW, highwayTopY);
        ctx.lineTo(highwayCx + bottomHalfW, strikeY);
        ctx.stroke();

        // Crisp glowing strike bar right above the keyboard
        const strikeGrad = ctx.createLinearGradient(
          highwayCx - bottomHalfW,
          strikeY,
          highwayCx + bottomHalfW,
          strikeY
        );
        strikeGrad.addColorStop(0, 'rgba(74, 222, 128, 0.12)');
        strikeGrad.addColorStop(0.5, isDark ? 'rgba(74, 222, 128, 0.78)' : 'rgba(21, 128, 61, 0.68)');
        strikeGrad.addColorStop(1, 'rgba(74, 222, 128, 0.12)');
        ctx.beginPath();
        ctx.moveTo(highwayCx - bottomHalfW, strikeY);
        ctx.lineTo(highwayCx + bottomHalfW, strikeY);
        ctx.strokeStyle = strikeGrad;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Drop guide beams connecting imminent notes straight down from strike bar -> actual key circle
        for (const n of upcomingCue) {
          if (n.status !== 'holding' && n.id !== nextPendingId && n.time - evalTime > approach * 0.65) {
            continue;
          }
          const targetRect = kb.byKey.get(n.key);
          if (!targetRect) continue;
          const isHolding = n.status === 'holding';
          const rem = n.time - evalTime;
          const inPerf = isHolding || Math.abs(rem) <= PERFECT_WINDOW;
          const beamAlpha = isHolding
            ? 0.55
            : Math.max(0.14, Math.min(0.5, 1 - rem / Math.max(0.2, approach)));

          const beamGrad = ctx.createLinearGradient(
            targetRect.cx,
            strikeY,
            targetRect.cx,
            targetRect.cy - keyR
          );
          if (isHolding) {
            beamGrad.addColorStop(0, `rgba(74, 222, 128, ${beamAlpha})`);
            beamGrad.addColorStop(1, `rgba(74, 222, 128, ${beamAlpha * 0.25})`);
          } else if (inPerf) {
            beamGrad.addColorStop(0, `rgba(251, 191, 36, ${beamAlpha})`);
            beamGrad.addColorStop(1, `rgba(251, 191, 36, ${beamAlpha * 0.28})`);
          } else {
            beamGrad.addColorStop(0, `rgba(74, 222, 128, ${beamAlpha * 0.7})`);
            beamGrad.addColorStop(1, 'rgba(74, 222, 128, 0.05)');
          }

          ctx.beginPath();
          ctx.moveTo(targetRect.cx, strikeY);
          ctx.lineTo(targetRect.cx, targetRect.cy - keyR * 0.85);
          ctx.strokeStyle = beamGrad;
          ctx.lineWidth = isHolding || inPerf ? 3.2 : 2;
          ctx.stroke();

          // Small chevron notch on the strike bar aligned with target key X
          ctx.beginPath();
          ctx.arc(targetRect.cx, strikeY, isHolding || inPerf ? 5 : 3.5, 0, Math.PI * 2);
          ctx.fillStyle = isHolding ? '#4ADE80' : inPerf ? '#FBBF24' : 'rgba(74, 222, 128, 0.85)';
          ctx.fill();
        }

        ctx.restore();

        // Layer 1: Base circular keyboard keys (subtle & spaced out)
        for (const rect of kb.rects) {
          const note = noteByKey.get(rect.key);
          const flash = keyFlashRef.current.get(rect.key);
          let flashAlpha = 0;
          if (flash) {
            const age = (nowMs - flash.ts) / 1000;
            if (age > 0.24) {
              keyFlashRef.current.delete(rect.key);
            } else {
              flashAlpha = 1 - age / 0.24;
            }
          }

          if (note) continue; // Active notes render on top in Layer 2

          const pressOffset = flash && flashAlpha > 0.35 ? 2 : 0;
          const cy = rect.cy + pressOffset;

          ctx.save();
          ctx.beginPath();
          ctx.arc(rect.cx, cy, keyR, 0, Math.PI * 2);
          ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.055)' : 'rgba(255, 255, 255, 0.72)';
          ctx.fill();

          if (flash && flashAlpha > 0) {
            ctx.beginPath();
            ctx.arc(rect.cx, cy, keyR, 0, Math.PI * 2);
            if (flash.tone === 'parfait') {
              ctx.fillStyle = `rgba(74, 222, 128, ${flashAlpha * 0.42})`;
            } else if (flash.tone === 'bien') {
              ctx.fillStyle = `rgba(251, 191, 36, ${flashAlpha * 0.36})`;
            } else if (flash.tone === 'rate') {
              ctx.fillStyle = `rgba(244, 63, 94, ${flashAlpha * 0.42})`;
            } else {
              ctx.fillStyle = isDark
                ? `rgba(241, 245, 249, ${flashAlpha * 0.16})`
                : `rgba(15, 23, 42, ${flashAlpha * 0.12})`;
            }
            ctx.fill();
          }

          ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.11)' : 'rgba(15, 23, 42, 0.12)';
          ctx.lineWidth = 1.25;
          ctx.stroke();

          ctx.fillStyle = isDark ? 'rgba(241, 245, 249, 0.5)' : 'rgba(15, 23, 42, 0.5)';
          ctx.font = `600 ${Math.round(rect.w * 0.38)}px "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(rect.key, rect.cx, cy + 0.5);
          ctx.restore();
        }

        // Flowing light guide (lueur qui voyage d'une lettre à l'autre pour guider le regard)
        if (settingsRef.current.showTimingGuide && pendingUpcoming.length > 0) {
          const target = pendingUpcoming[0];
          const targetRect = kb.byKey.get(target.key);
          const lastRes = lastResolvedRef.current;

          if (targetRect && lastRes && target.time - evalTime <= Math.max(approach * 1.4, 1.8)) {
            const fromRect = kb.byKey.get(lastRes.key);
            if (fromRect && lastRes.key !== target.key) {
              const span = Math.max(0.16, target.time - lastRes.time);
              const rawProg = (evalTime - lastRes.time) / span;
              const isImminent = Math.abs(target.time - evalTime) <= PERFECT_WINDOW + 0.06;
              drawLightGuide(
                ctx,
                fromRect.cx,
                fromRect.cy,
                targetRect.cx,
                targetRect.cy,
                rawProg,
                isDark,
                isImminent,
                false
              );
            }
          }

          // Subtle preview curve from current target -> following note so the next jump is readable early
          if (pendingUpcoming.length >= 2) {
            const nextNote = pendingUpcoming[1];
            const nextRect = kb.byKey.get(nextNote.key);
            if (
              targetRect &&
              nextRect &&
              target.key !== nextNote.key &&
              target.time - evalTime <= approach
            ) {
              drawLightGuide(
                ctx,
                targetRect.cx,
                targetRect.cy,
                nextRect.cx,
                nextRect.cy,
                0,
                isDark,
                false,
                true
              );
            }
          }
        }

        // Layer 2: Active osu!-style circles, shrinking approach rings, and HOLD progress arcs
        const activeEntries = Array.from(noteByKey.values()).sort((a, b) => {
          if (a.status === 'holding' && b.status !== 'holding') return 1;
          if (b.status === 'holding' && a.status !== 'holding') return -1;
          return b.time - a.time;
        });
        for (const note of activeEntries) {
          const rect = kb.byKey.get(note.key);
          if (!rect) continue;

          const isHold = Boolean(note.duration && note.duration > 0.1);
          const isHolding = note.status === 'holding';
          const holdDur = note.duration ?? 0;
          const holdEnd = note.time + holdDur;
          const remHold = Math.max(0, holdEnd - evalTime);
          const holdRemainRatio =
            isHold && holdDur > 0 ? Math.max(0, Math.min(1, remHold / holdDur)) : 0;

          const rem = note.time - evalTime;
          const prog = isHolding ? 1 : Math.max(0, Math.min(1, 1 - rem / approach));
          const fadeIn = isHolding ? 1 : Math.min(1, prog * 3.4);
          const inPerf = isHolding || Math.abs(rem) <= PERFECT_WINDOW;
          const inGood = isHolding || Math.abs(rem) <= GOOD_WINDOW;
          const isNext = isHolding || note.id === nextPendingId;
          const drawCy = isHolding ? rect.cy + 2 : rect.cy;

          // Classic osu! circular approach ring converging smoothly to key circle border
          const approachR =
            rem >= 0
              ? keyR * (1 + (rem / approach) * 1.15)
              : keyR * Math.max(0.86, 1 + rem * 0.38);

          ctx.save();
          ctx.globalAlpha = fadeIn;

          // Subtle glow for active holding or next imminent note
          if (isNext || isHolding) {
            const pulseBoost = isHolding ? 1 + Math.sin(nowMs * 0.018) * 0.08 : 1;
            const glow = ctx.createRadialGradient(
              rect.cx,
              drawCy,
              keyR * 0.45,
              rect.cx,
              drawCy,
              keyR * 2.0 * pulseBoost
            );
            glow.addColorStop(
              0,
              isHolding
                ? isDark
                  ? 'rgba(74, 222, 128, 0.44)'
                  : 'rgba(21, 128, 61, 0.3)'
                : inPerf || isHold
                  ? isDark
                    ? 'rgba(251, 191, 36, 0.3)'
                    : 'rgba(217, 119, 6, 0.22)'
                  : isDark
                    ? 'rgba(74, 222, 128, 0.26)'
                    : 'rgba(21, 128, 61, 0.18)'
            );
            glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(rect.cx, drawCy, keyR * 2.0 * pulseBoost, 0, Math.PI * 2);
            ctx.fill();
          }

          // Core osu! key circle fill
          ctx.beginPath();
          ctx.arc(rect.cx, drawCy, keyR, 0, Math.PI * 2);
          ctx.fillStyle = isHolding
            ? isDark
              ? 'rgba(20, 40, 30, 0.96)'
              : 'rgba(236, 253, 245, 0.98)'
            : isHold
              ? isDark
                ? 'rgba(26, 22, 14, 0.95)'
                : 'rgba(255, 251, 235, 0.97)'
              : isDark
                ? 'rgba(17, 21, 28, 0.94)'
                : 'rgba(255, 255, 255, 0.96)';
          ctx.fill();

          // Rising radial tint (or shrinking hold fill while actively holding)
          ctx.beginPath();
          const tintRadius = isHolding
            ? keyR * Math.max(0.28, 0.35 + holdRemainRatio * 0.65)
            : keyR * Math.max(0.25, prog);
          ctx.arc(rect.cx, drawCy, tintRadius, 0, Math.PI * 2);
          ctx.fillStyle = isHolding
            ? isDark
              ? 'rgba(74, 222, 128, 0.34)'
              : 'rgba(21, 128, 61, 0.24)'
            : isHold
              ? isDark
                ? `rgba(251, 191, 36, ${0.14 + prog * 0.26})`
                : `rgba(217, 119, 6, ${0.1 + prog * 0.2})`
              : inPerf
                ? isDark
                  ? 'rgba(251, 191, 36, 0.35)'
                  : 'rgba(217, 119, 6, 0.25)'
                : isDark
                  ? `rgba(74, 222, 128, ${0.12 + prog * 0.24})`
                  : `rgba(21, 128, 61, ${0.08 + prog * 0.2})`;
          ctx.fill();

          // Core circle border
          ctx.beginPath();
          ctx.arc(rect.cx, drawCy, keyR, 0, Math.PI * 2);
          ctx.lineWidth = isHolding ? 3.5 : isNext ? 3 : 2.2;
          ctx.strokeStyle = isHolding
            ? isDark
              ? '#4ADE80'
              : '#15803D'
            : inPerf || isHold
              ? isDark
                ? '#FBBF24'
                : '#D97706'
              : isNext
                ? isDark
                  ? '#4ADE80'
                  : '#15803D'
                : isDark
                  ? 'rgba(74, 222, 128, 0.65)'
                  : 'rgba(21, 128, 61, 0.65)';
          ctx.stroke();

          // HOLD outer arc indicator (segmented halo when pending, bold depleting arc when holding)
          if (isHold) {
            const arcR = keyR + 6;
            // Subtle background track ring
            ctx.beginPath();
            ctx.arc(rect.cx, drawCy, arcR, 0, Math.PI * 2);
            ctx.lineWidth = isHolding ? 5 : 2.5;
            ctx.strokeStyle = isDark
              ? 'rgba(255, 255, 255, 0.14)'
              : 'rgba(15, 23, 42, 0.14)';
            ctx.stroke();

            if (isHolding) {
              // Depleting circular progress ring clockwise from 12 o'clock
              const startA = -Math.PI / 2;
              const endA = startA + Math.PI * 2 * holdRemainRatio;
              ctx.beginPath();
              ctx.arc(rect.cx, drawCy, arcR, startA, endA);
              ctx.lineWidth = 5.5;
              ctx.lineCap = 'round';
              ctx.strokeStyle = isDark ? '#4ADE80' : '#15803D';
              ctx.stroke();
              ctx.lineCap = 'butt';
            } else {
              // Distinct dashed amber outer ring advertising HOLD before hit
              ctx.save();
              ctx.setLineDash([7, 5]);
              ctx.beginPath();
              ctx.arc(rect.cx, drawCy, arcR, 0, Math.PI * 2);
              ctx.lineWidth = 2.6;
              ctx.strokeStyle = isDark ? '#FBBF24' : '#D97706';
              ctx.stroke();
              ctx.restore();
            }
          }

          // Shrinking osu! approach circle (only while approaching / pending)
          if (!isHolding) {
            ctx.beginPath();
            ctx.arc(rect.cx, drawCy, approachR, 0, Math.PI * 2);
            ctx.lineWidth = inGood ? 3 : 2.2;
            ctx.strokeStyle = inPerf || isHold
              ? isDark
                ? 'rgba(251, 191, 36, 0.96)'
                : 'rgba(217, 119, 6, 0.96)'
              : inGood
                ? isDark
                  ? 'rgba(74, 222, 128, 0.95)'
                  : 'rgba(21, 128, 61, 0.95)'
                : isDark
                  ? `rgba(74, 222, 128, ${0.32 + prog * 0.56})`
                  : `rgba(21, 128, 61, ${0.28 + prog * 0.54})`;
            ctx.stroke();
          }

          // Crisp key letter (shifted slightly upward on HOLD notes to make room for HOLD badge)
          ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
          ctx.font = `700 ${Math.round(rect.w * (isHold ? 0.36 : 0.44))}px "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(rect.key, rect.cx, drawCy + (isHold ? -keyR * 0.16 : 0.5));

          if (isHold) {
            ctx.fillStyle = isHolding
              ? isDark
                ? '#4ADE80'
                : '#15803D'
              : isDark
                ? '#FBBF24'
                : '#B45309';
            ctx.font = `700 ${Math.max(8, Math.round(rect.w * 0.165))}px "JetBrains Mono", monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(
              isHolding ? `${remHold.toFixed(1)}s` : 'HOLD',
              rect.cx,
              drawCy + keyR * 0.42
            );
          }

          ctx.restore();
        }
      }

      // Subtle countdown indicator when no note is visible yet at start
      const firstNote = notesRef.current[0];
      if (firstNote && firstNote.status === 'pending' && evalTime < firstNote.time - approach) {
        const waitLeft = firstNote.time - approach - evalTime;
        ctx.save();
        ctx.fillStyle = isDark ? 'rgba(241, 245, 249, 0.72)' : 'rgba(15, 23, 42, 0.68)';
        ctx.font = '600 15px "Manrope", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          tFor(settingsRef.current.language).getReady(Math.max(0.1, waitLeft).toFixed(1)),
          width / 2,
          68
        );
        ctx.restore();
      }

      // Update & draw ring flares
      if (!pausedRef.current) {
        flaresRef.current = flaresRef.current.filter((f) => {
          f.life += dt;
          return f.life < f.maxLife;
        });
      }
      for (const f of flaresRef.current) {
        const t = Math.min(1, f.life / f.maxLife);
        const eased = 1 - Math.pow(1 - t, 3);
        const r = f.radius + (f.maxRadius - f.radius) * eased;
        ctx.save();
        ctx.globalAlpha = (1 - t) * 0.85;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = f.color;
        ctx.lineWidth = f.lineWidth * (1 - t * 0.6);
        ctx.stroke();
        ctx.restore();
      }

      // Update & draw burst particles
      if (!pausedRef.current) {
        particlesRef.current = particlesRef.current.filter((p) => {
          p.life += dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.94;
          p.vy *= 0.94;
          return p.life < p.maxLife;
        });
      }
      for (const p of particlesRef.current) {
        const t = Math.min(1, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - t * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Update & draw floating Hit/Miss text
      if (!pausedRef.current) {
        textsRef.current = textsRef.current.filter((ft) => {
          ft.life += dt;
          return ft.life < ft.maxLife;
        });
      }
      for (const ft of textsRef.current) {
        const t = Math.min(1, ft.life / ft.maxLife);
        const eased = 1 - Math.pow(1 - t, 3);
        ctx.save();
        ctx.globalAlpha = 1 - Math.pow(t, 2);
        ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y - eased * 32);
        ctx.restore();
      }

      // Push throttled HUD snapshot (~16fps) to React
      if (ts - lastHudPush > 60) {
        lastHudPush = ts;
        const s = statsRef.current;
        const dur = durationRef.current;
        setHud({
          score: s.score,
          combo: s.combo,
          accuracy: calculateAccuracy(s.perfect, s.good, s.miss),
          currentTime,
          totalDuration: dur,
          progress: Math.max(0, Math.min(1, currentTime / Math.max(0.1, dur))),
        });
      }
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [
    chart.approachTime,
    chart.bpm,
    completeSession,
    getRawSongTime,
    readyAudio,
    resolveHoldNote,
    spawnBurst,
  ]);

  const t = tFor(settings.language);
  const locale = LOCALE_BY_LANG[settings.language];

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col select-none anim-fade-in"
      style={{
        backgroundColor: theme === 'dark' ? '#1A1E24' : '#E2E6EC',
      }}
    >
      {/* Unobtrusive top glass HUD */}
      <div className="glass-header pt-safe shrink-0 z-10">
        <div className="h-14 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5 sm:gap-7 min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {t.score}
              </span>
              <span
                className="font-mono-tabular text-base sm:text-lg font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                {hud.score.toLocaleString(locale)}
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {t.combo}
              </span>
              <span
                className="font-mono-tabular text-base sm:text-lg font-semibold"
                style={{
                  color: hud.combo >= 10 ? 'var(--highlight)' : 'var(--accent)',
                }}
              >
                {hud.combo}×
              </span>
            </div>

            <div className="hidden sm:flex items-baseline gap-2">
              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {t.accuracy}
              </span>
              <span
                className="font-mono-tabular text-base font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                {hud.accuracy.toFixed(1)}%
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className="font-mono-tabular text-xs hidden md:inline mr-1"
              style={{ color: 'var(--text-secondary)' }}
            >
              {formatTimeShort(hud.currentTime)} / {formatTimeShort(hud.totalDuration)}
            </span>

            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  keyboardLayout: settings.keyboardLayout === 'azerty' ? 'qwerty' : 'azerty',
                })
              }
              className="glass-chip-btn px-2.5 h-9 rounded-xl font-mono-tabular text-xs font-medium cursor-pointer uppercase"
              title={t.changeLayoutTitle}
            >
              {settings.keyboardLayout}
            </button>

            <button
              type="button"
              onClick={onTogglePause}
              className="glass-chip-btn w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
              aria-label={t.pauseAria}
              title={t.pauseTitle}
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Minimal hairline progress track */}
        <div
          className="h-0.5 w-full overflow-hidden"
          style={{ background: 'var(--glass-border)' }}
        >
          <div
            className="h-full origin-left transition-transform duration-100 ease-linear"
            style={{
              background: 'var(--accent-solid)',
              transform: `scaleX(${hud.progress})`,
            }}
          />
        </div>
      </div>

      {/* Fullscreen transparent HTML5 Canvas */}
      <div className="relative flex-1 min-h-0">
        <canvas
          ref={canvasRef}
          className="block w-full h-full touch-none select-none cursor-pointer"
          onContextMenu={(e) => e.preventDefault()}
          aria-label={t.canvasGameAria}
        />

        {!readyAudio && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="glass-modal px-5 py-3 rounded-2xl text-sm" style={{ color: 'var(--text-secondary)' }}>
              {t.loadingAudio}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
