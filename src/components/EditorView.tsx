import {
  ArrowLeft,
  Download,
  FilePlus2,
  Music,
  Pause,
  Play,
  PlayCircle,
  Save,
  Settings2,
  Star,
  Trash2,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { audioEngine } from '../lib/audio';
import {
  createEmptyEditorChart,
  decodeEmbeddedAudio,
  exportChartBundleDownload,
  formatTime,
  makeNoteId,
  normalizeKeyChar,
  parseAndValidateChart,
} from '../lib/charts';
import type { ChartData, ChartNote, ConfirmDialogConfig, SettingsState, ThemeMode } from '../types/game';

interface EditorViewProps {
  chart: ChartData;
  onChangeChart: (chart: ChartData) => void;
  audioUrl: string | null;
  audioName: string | null;
  onLoadAudio: (file: File) => void;
  onLoadAudioUrl?: (url: string, name: string) => void;
  onClearAudio: () => void;
  onTestMap: () => void;
  onSaveToLibrary?: (chart: ChartData) => void;
  onBackToMenu?: () => void;
  onToast: (message: string, tone?: 'neutral' | 'success' | 'warning' | 'danger') => void;
  onConfirm: (config: ConfirmDialogConfig) => void;
  settings: SettingsState;
  theme: ThemeMode;
  active?: boolean;
}

type TapKeyPoolId = 'home' | 'alpha';

const TAP_KEY_POOLS: Record<TapKeyPoolId, { label: string; keys: string[] }> = {
  home: { label: 'A–L · E R I O', keys: ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'E', 'R', 'I', 'O'] },
  alpha: { label: 'A–Z', keys: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('') },
};

export function EditorView({
  chart,
  onChangeChart,
  audioUrl,
  audioName,
  onLoadAudio,
  onLoadAudioUrl,
  onClearAudio,
  onTestMap,
  onSaveToLibrary,
  onBackToMenu,
  onToast,
  onConfirm,
  settings,
  theme,
  active = true,
}: EditorViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.5 | 1>(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(30);
  const [crosshair, setCrosshair] = useState<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [tapPool, setTapPool] = useState<TapKeyPoolId>('alpha');
  const [lastTapped, setLastTapped] = useState<{
    id: string;
    key: string;
    time: number;
    duration?: number;
  } | null>(null);
  const [tapHistory, setTapHistory] = useState<string[]>([]);
  const [tapFlash, setTapFlash] = useState(false);
  const [holdRecording, setHoldRecording] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [mapSettingsOpen, setMapSettingsOpen] = useState(false);

  const timeRef = useRef(0);
  const playingRef = useRef(false);
  const speedRef = useRef<0.5 | 1>(1);
  const lastTsRef = useRef(0);
  const durationRef = useRef(30);
  const chartRef = useRef(chart);
  const crosshairRef = useRef(crosshair);
  const selectedIdRef = useRef(selectedNoteId);
  const themeRef = useRef(theme);
  const activeRef = useRef(active);
  const mapSettingsOpenRef = useRef(false);
  const tapPoolRef = useRef<TapKeyPoolId>('alpha');
  const recentTapKeysRef = useRef<string[]>([]);
  const tapPulseRef = useRef<{ x: number; y: number; ts: number } | null>(null);
  const activeTapRef = useRef<{
    id: string;
    startTime: number;
    key: string;
    trigger: 'pointer' | 'enter';
  } | null>(null);

  playingRef.current = isPlaying;
  speedRef.current = speed;
  chartRef.current = chart;
  crosshairRef.current = crosshair;
  selectedIdRef.current = selectedNoteId;
  themeRef.current = theme;
  activeRef.current = active;
  mapSettingsOpenRef.current = mapSettingsOpen;
  tapPoolRef.current = tapPool;

  // Keep minimum duration covering all placed notes when no audio is loaded
  useEffect(() => {
    if (audioUrl) return;
    const maxNoteTime = chart.notes.reduce(
      (m, n) => Math.max(m, n.time + (n.duration ?? 0)),
      0
    );
    const needed = Math.max(30, Math.ceil(maxNoteTime + 5));
    durationRef.current = needed;
    setDuration(needed);
  }, [audioUrl, chart.notes]);

  // Setup optional editor audio element
  useEffect(() => {
    setIsPlaying(false);
    timeRef.current = 0;
    setCurrentTime(0);

    if (!audioUrl) {
      audioRef.current = null;
      return undefined;
    }

    const audio = new Audio(audioUrl);
    audio.preload = 'metadata';
    audio.playbackRate = speedRef.current;
    audioRef.current = audio;

    const handleLoaded = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        durationRef.current = audio.duration;
        setDuration(audio.duration);
      }
    };
    const handleEnded = () => {
      setIsPlaying(false);
    };

    audio.addEventListener('loadedmetadata', handleLoaded);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoaded);
      audio.removeEventListener('ended', handleEnded);
      audio.pause();
      audio.src = '';
      audioRef.current = null;
    };
  }, [audioUrl]);

  // Update playback rate
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  const seekTo = useCallback((t: number) => {
    const clamped = Math.max(0, Math.min(durationRef.current, t));
    timeRef.current = clamped;
    setCurrentTime(clamped);
    if (audioRef.current) {
      audioRef.current.currentTime = clamped;
    }
  }, []);

  const togglePlay = useCallback(() => {
    audioEngine.unlock();
    setIsPlaying((prev) => {
      const next = !prev;
      const audio = audioRef.current;
      if (next) {
        if (timeRef.current >= durationRef.current - 0.05) {
          timeRef.current = 0;
          setCurrentTime(0);
          if (audio) audio.currentTime = 0;
        }
        lastTsRef.current = performance.now();
        if (audio) {
          audio.playbackRate = speedRef.current;
          void audio.play().catch(() => {
            // ignore
          });
        }
      } else if (audio) {
        audio.pause();
      }
      return next;
    });
  }, []);

  const sortedNotes = useMemo(
    () => [...chart.notes].sort((a, b) => a.time - b.time),
    [chart.notes]
  );

  const updateNoteDuration = useCallback(
    (id: string, rawDuration: number) => {
      const current = chartRef.current;
      const clean =
        Number.isFinite(rawDuration) && rawDuration >= 0.15
          ? Math.round(Math.min(6, rawDuration) * 1000) / 1000
          : undefined;
      const nextNotes = current.notes.map((n) => {
        if (n.id !== id) return n;
        if (clean) return { ...n, duration: clean };
        const { duration: _removed, ...rest } = n;
        return rest;
      });
      onChangeChart({ ...current, notes: nextNotes });
    },
    [onChangeChart]
  );

  const updateNoteKey = useCallback(
    (id: string, rawKey: string) => {
      const cleanKey = normalizeKeyChar(rawKey);
      if (!cleanKey) return;
      const current = chartRef.current;
      const nextNotes = current.notes.map((n) =>
        n.id === id ? { ...n, key: cleanKey } : n
      );
      onChangeChart({ ...current, notes: nextNotes });
      setLastTapped((prev) => (prev && prev.id === id ? { ...prev, key: cleanKey } : prev));
    },
    [onChangeChart]
  );

  const deleteNote = useCallback(
    (id: string) => {
      const current = chartRef.current;
      const nextNotes = current.notes.filter((n) => n.id !== id);
      onChangeChart({ ...current, notes: nextNotes });
      if (selectedIdRef.current === id) {
        setSelectedNoteId(null);
      }
    },
    [onChangeChart]
  );

  const addNoteAtCrosshair = useCallback(
    (keyChar: string) => {
      const current = chartRef.current;
      const liveTime = audioRef.current ? audioRef.current.currentTime : timeRef.current;
      const noteTime = Math.round(liveTime * 1000) / 1000;
      const ch = crosshairRef.current;

      const newNote: ChartNote = {
        id: makeNoteId(),
        time: noteTime,
        x: Math.round(ch.x * 1000) / 1000,
        y: Math.round(ch.y * 1000) / 1000,
        key: keyChar,
      };

      const nextNotes = [...current.notes, newNote].sort((a, b) => a.time - b.time);
      onChangeChart({ ...current, notes: nextNotes });
      setSelectedNoteId(newNote.id);

      if (settings.sfxEnabled) {
        audioEngine.playEditorTick(settings.sfxVolume);
      }
    },
    [onChangeChart, settings.sfxEnabled, settings.sfxVolume]
  );

  // Instant note generator synced to the user's button press / Enter HOLD
  // Hold Enter (or long-press the button) to record a HOLD note!
  const handleTapGenerate = useCallback(
    (trigger: 'pointer' | 'enter' = 'pointer') => {
      audioEngine.unlock();
      const current = chartRef.current;
      const liveTime = audioRef.current ? audioRef.current.currentTime : timeRef.current;
      const noteTime = Math.round(liveTime * 1000) / 1000;
      const isHoldKey = trigger === 'enter';

      // Pick random letter from selected pool while avoiding the last few tapped letters
      const keys = TAP_KEY_POOLS[tapPoolRef.current].keys;
      const recentKeys = recentTapKeysRef.current;
      const candidates = keys.filter((k) => !recentKeys.includes(k));
      const pool =
        candidates.length > 0
          ? candidates
          : keys.filter((k) => k !== recentKeys[recentKeys.length - 1]);
      const finalPool = pool.length > 0 ? pool : keys;
      const keyChar = finalPool[Math.floor(Math.random() * finalPool.length)];
      recentKeys.push(keyChar);
      if (recentKeys.length > Math.min(5, Math.max(2, keys.length - 2))) {
        recentKeys.shift();
      }

      // Pick safe non-overlapping normalized position
      const recent = current.notes.filter(
        (n) => Math.abs(n.time - noteTime) < Math.max(0.8, current.approachTime)
      );
      let bestX = 0.5;
      let bestY = 0.5;
      let bestMinDist = -1;

      for (let attempt = 0; attempt < 24; attempt++) {
        const cx = 0.16 + Math.random() * 0.68;
        const cy = 0.22 + Math.random() * 0.56;
        if (recent.length === 0) {
          bestX = cx;
          bestY = cy;
          break;
        }
        let minDist = Infinity;
        for (const r of recent) {
          const d = Math.hypot(cx - r.x, (cy - r.y) * 0.8);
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

      const newNote: ChartNote = {
        id: makeNoteId(),
        time: noteTime,
        x: Math.round(bestX * 1000) / 1000,
        y: Math.round(bestY * 1000) / 1000,
        key: keyChar,
        ...(isHoldKey ? { duration: 0.5 } : {}),
      };

      activeTapRef.current = {
        id: newNote.id,
        startTime: liveTime,
        key: keyChar,
        trigger,
      };

      const nextNotes = [...current.notes, newNote].sort((a, b) => a.time - b.time);
      onChangeChart({ ...current, notes: nextNotes });
      setSelectedNoteId(newNote.id);
      setCrosshair({ x: newNote.x, y: newNote.y });
      setLastTapped({
        id: newNote.id,
        key: newNote.key,
        time: newNote.time,
        ...(isHoldKey ? { duration: 0.5 } : {}),
      });
      setTapHistory((prev) => [...prev.slice(-39), newNote.id]);
      tapPulseRef.current = { x: newNote.x, y: newNote.y, ts: performance.now() };
      setTapFlash(true);
      if (isHoldKey) setHoldRecording(true);

      if (settings.sfxEnabled) {
        audioEngine.playEditorTick(settings.sfxVolume);
      }
    },
    [onChangeChart, settings.sfxEnabled, settings.sfxVolume]
  );

  const finishActiveTap = useCallback(() => {
    setTapFlash(false);
    setHoldRecording(false);
    const active = activeTapRef.current;
    if (!active) return;
    activeTapRef.current = null;
    const liveTime = audioRef.current ? audioRef.current.currentTime : timeRef.current;
    const elapsed = liveTime - active.startTime;
    if (active.trigger === 'enter') {
      // Holding Enter always produces a HOLD note (uses live duration if held >= 0.2s, else 0.5s)
      const holdDur =
        elapsed >= 0.2 ? Math.round(Math.min(6, elapsed) * 1000) / 1000 : 0.5;
      updateNoteDuration(active.id, holdDur);
      setLastTapped({
        id: active.id,
        key: active.key,
        time: Math.round(active.startTime * 1000) / 1000,
        duration: holdDur,
      });
    } else if (elapsed >= 0.25) {
      const holdDur = Math.round(Math.min(6, elapsed) * 1000) / 1000;
      updateNoteDuration(active.id, holdDur);
      setLastTapped({
        id: active.id,
        key: active.key,
        time: Math.round(active.startTime * 1000) / 1000,
        duration: holdDur,
      });
    }
  }, [updateNoteDuration]);

  const handleUndoTap = useCallback(() => {
    setTapHistory((prev) => {
      if (prev.length === 0) return prev;
      const lastId = prev[prev.length - 1];
      const current = chartRef.current;
      onChangeChart({ ...current, notes: current.notes.filter((n) => n.id !== lastId) });
      if (selectedIdRef.current === lastId) setSelectedNoteId(null);
      return prev.slice(0, -1);
    });
  }, [onChangeChart]);

  // Keyboard shortcuts in Editor: Space play/pause, Enter hold-to-record HOLD, Backspace/Delete remove selected, A-Z place note at crosshair
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mapSettingsOpenRef.current) {
        e.preventDefault();
        setMapSettingsOpen(false);
        return;
      }
      if (!activeRef.current || mapSettingsOpenRef.current) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
        return;
      }

      if (e.key === 'Enter' && !e.repeat) {
        e.preventDefault();
        handleTapGenerate('enter');
        return;
      }

      if (e.key === 'Backspace' || e.key === 'Delete') {
        if (selectedIdRef.current) {
          e.preventDefault();
          deleteNote(selectedIdRef.current);
          onToast('Note supprimée.', 'neutral');
        }
        return;
      }

      if (e.repeat) return;

      const keyChar = normalizeKeyChar(e.key);
      if (keyChar) {
        e.preventDefault();
        addNoteAtCrosshair(keyChar);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && activeTapRef.current?.trigger === 'enter') {
        finishActiveTap();
      }
    };

    const handleBlur = () => {
      if (activeTapRef.current) {
        finishActiveTap();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [addNoteAtCrosshair, deleteNote, finishActiveTap, handleTapGenerate, onToast, togglePlay]);

  // Canvas click: select existing note OR move crosshair
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const nx = Math.max(0.06, Math.min(0.94, px / rect.width));
    const ny = Math.max(0.08, Math.min(0.92, py / rect.height));
    const baseRadius = Math.max(20, Math.min(30, Math.min(rect.width, rect.height) * 0.075));

    // Check if user clicked on a currently visible note
    const t = timeRef.current;
    const approach = chart.approachTime;
    const visibleNotes = sortedNotes.filter(
      (n) => n.time - t <= approach && t - (n.time + (n.duration ?? 0)) <= 0.35
    );

    for (let i = visibleNotes.length - 1; i >= 0; i--) {
      const n = visibleNotes[i];
      const dx = px - n.x * rect.width;
      const dy = py - n.y * rect.height;
      if (Math.hypot(dx, dy) <= baseRadius + 6) {
        setSelectedNoteId(n.id);
        setCrosshair({ x: n.x, y: n.y });
        return;
      }
    }

    setCrosshair({ x: nx, y: ny });
    setSelectedNoteId(null);
  };

  // Timeline scrubber click
  const handleTimelineScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = timelineRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seekTo(ratio * durationRef.current);
  };

  // Live canvas rendering loop for Editor preview
  useEffect(() => {
    let rafId = 0;
    let lastPush = 0;

    const draw = (ts: number) => {
      rafId = requestAnimationFrame(draw);

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dt = Math.min(0.05, Math.max(0, (ts - lastTsRef.current) / 1000));
      lastTsRef.current = ts;

      if (playingRef.current) {
        const audio = audioRef.current;
        if (audio) {
          timeRef.current = audio.currentTime;
        } else {
          timeRef.current += dt * speedRef.current;
          if (timeRef.current >= durationRef.current) {
            timeRef.current = durationRef.current;
            setIsPlaying(false);
          }
        }
        if (ts - lastPush > 45) {
          lastPush = ts;
          setCurrentTime(timeRef.current);
        }
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const isDark = themeRef.current === 'dark';
      const t = timeRef.current;
      const approach = chartRef.current.approachTime;
      const baseRadius = Math.max(20, Math.min(30, Math.min(width, height) * 0.075));

      // Subtle guide grid
      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(241, 245, 249, 0.05)' : 'rgba(15, 23, 42, 0.06)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo((width * i) / 4, 0);
        ctx.lineTo((width * i) / 4, height);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, (height * i) / 4);
        ctx.lineTo(width, (height * i) / 4);
        ctx.stroke();
      }
      ctx.restore();

      // Crosshair position indicator
      const chX = crosshairRef.current.x * width;
      const chY = crosshairRef.current.y * height;
      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(74, 222, 128, 0.45)' : 'rgba(21, 128, 61, 0.45)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(chX - 24, chY);
      ctx.lineTo(chX + 24, chY);
      ctx.moveTo(chX, chY - 24);
      ctx.lineTo(chX, chY + 24);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(chX, chY, baseRadius * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Draw nearby notes with shrinking approach rings and HOLD indicators
      const active = chartRef.current.notes.filter(
        (n) => n.time - t <= approach && t - (n.time + (n.duration ?? 0)) <= 0.35
      );

      for (const note of active) {
        const isHold = Boolean(note.duration && note.duration > 0.1);
        const holdEnd = note.time + (note.duration ?? 0);
        const isDuringHold = isHold && t >= note.time && t <= holdEnd;
        const remaining = note.time - t;
        const nx = note.x * width;
        const ny = note.y * height;
        const isSelected = note.id === selectedIdRef.current;
        const progress = Math.max(0, Math.min(1, 1 - remaining / approach));
        const pastEnd = t - holdEnd;
        const alpha =
          pastEnd > 0.1
            ? Math.max(0.18, 1 - (pastEnd - 0.1) * 3)
            : isDuringHold
              ? 1
              : Math.max(0.25, progress);

        ctx.save();
        ctx.globalAlpha = alpha;

        if (isHold) {
          const arcR = baseRadius + 5;
          if (isDuringHold && note.duration) {
            const ratio = Math.max(0, Math.min(1, (holdEnd - t) / note.duration));
            ctx.beginPath();
            ctx.arc(nx, ny, arcR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
            ctx.strokeStyle = isDark ? '#4ADE80' : '#15803D';
            ctx.lineWidth = 4;
            ctx.stroke();
          } else {
            ctx.save();
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.arc(nx, ny, arcR, 0, Math.PI * 2);
            ctx.strokeStyle = isDark ? '#FBBF24' : '#D97706';
            ctx.lineWidth = 2.2;
            ctx.stroke();
            ctx.restore();
          }
        }

        if (remaining >= 0) {
          const ringR = baseRadius * (1 + (remaining / approach) * 1.35);
          ctx.beginPath();
          ctx.arc(nx, ny, ringR, 0, Math.PI * 2);
          ctx.strokeStyle = isSelected
            ? isDark
              ? '#FBBF24'
              : '#D97706'
            : isHold
              ? isDark
                ? 'rgba(251, 191, 36, 0.85)'
                : 'rgba(217, 119, 6, 0.85)'
              : isDark
                ? 'rgba(74, 222, 128, 0.7)'
                : 'rgba(21, 128, 61, 0.7)';
          ctx.lineWidth = isSelected ? 2.5 : 1.8;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(nx, ny, baseRadius, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? 'rgba(11, 15, 23, 0.86)' : 'rgba(255, 255, 255, 0.92)';
        ctx.fill();
        ctx.lineWidth = isSelected ? 3 : 2;
        ctx.strokeStyle = isSelected || isHold
          ? isDark
            ? '#FBBF24'
            : '#D97706'
          : isDark
            ? '#4ADE80'
            : '#15803D';
        ctx.stroke();

        ctx.fillStyle = isDark ? '#F1F5F9' : '#0F172A';
        ctx.font = `700 ${Math.round(baseRadius * (isHold ? 0.68 : 0.82))}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(note.key, nx, ny + (isHold ? -baseRadius * 0.16 : 1));

        if (isHold) {
          ctx.fillStyle = isDuringHold
            ? isDark
              ? '#4ADE80'
              : '#15803D'
            : isDark
              ? '#FBBF24'
              : '#B45309';
          ctx.font = '700 8px "JetBrains Mono", monospace';
          ctx.fillText('HOLD', nx, ny + baseRadius * 0.44);
        }

        ctx.restore();
      }

      // Draw crisp expanding pulse ring on Tap-Sync press
      const pulse = tapPulseRef.current;
      if (pulse) {
        const age = (ts - pulse.ts) / 1000;
        if (age > 0.34) {
          tapPulseRef.current = null;
        } else {
          const p = age / 0.34;
          const eased = 1 - Math.pow(1 - p, 3);
          ctx.save();
          ctx.globalAlpha = 1 - p;
          ctx.beginPath();
          ctx.arc(pulse.x * width, pulse.y * height, baseRadius * (0.9 + eased * 1.4), 0, Math.PI * 2);
          ctx.strokeStyle = isDark ? '#4ADE80' : '#15803D';
          ctx.lineWidth = 3 * (1 - p * 0.6);
          ctx.stroke();
          ctx.restore();
        }
      }
    };

    lastTsRef.current = performance.now();
    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleExportJson = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const hasAudio = await exportChartBundleDownload(chart, audioUrl, audioName);
      onToast(
        hasAudio
          ? 'Carte et musique exportées en JSON.'
          : 'Carte exportée au format JSON.',
        'success'
      );
    } catch {
      onToast('Impossible d’exporter cette carte.', 'danger');
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = parseAndValidateChart(text);
      if (!parsed.ok) {
        onToast(parsed.error, 'danger');
        return;
      }
      onChangeChart(parsed.chart);
      if (parsed.audio && onLoadAudioUrl) {
        try {
          const decoded = await decodeEmbeddedAudio(parsed.audio);
          onLoadAudioUrl(decoded.url, decoded.name);
          onToast(
            `Carte et musique importées : ${parsed.chart.notes.length} notes.`,
            'success'
          );
        } catch {
          onToast(`Carte importée (${parsed.chart.notes.length} notes), audio illisible.`, 'warning');
        }
      } else {
        onToast(`Carte importée : ${parsed.chart.notes.length} notes.`, 'success');
      }
      setSelectedNoteId(null);
      seekTo(0);
    } catch {
      onToast('Impossible de lire ce fichier JSON.', 'danger');
    }
  };

  const handleClearAll = () => {
    onConfirm({
      title: 'Effacer toutes les notes ?',
      message: 'Cette action supprimera les notes actuellement présentes dans l’éditeur.',
      confirmLabel: 'Tout effacer',
      destructive: true,
      onConfirm: () => {
        onChangeChart({ ...chart, notes: [] });
        setSelectedNoteId(null);
        setTapHistory([]);
        setLastTapped(null);
        seekTo(0);
        onToast('Éditeur vidé.', 'neutral');
      },
    });
  };

  const resetToNewProject = () => {
    setIsPlaying(false);
    if (audioRef.current) {
      audioRef.current.pause();
    }
    onChangeChart(createEmptyEditorChart());
    onClearAudio();
    setSelectedNoteId(null);
    setTapHistory([]);
    setLastTapped(null);
    recentTapKeysRef.current = [];
    setCrosshair({ x: 0.5, y: 0.5 });
    seekTo(0);
    onToast('Nouveau projet créé.', 'success');
  };

  const handleNewProject = () => {
    const hasContent =
      chart.notes.length > 0 ||
      Boolean(audioName) ||
      (chart.title.trim() !== '' && chart.title.trim() !== 'Nouvelle carte');

    if (!hasContent) {
      resetToNewProject();
      return;
    }

    onConfirm({
      title: 'Créer un nouveau projet ?',
      message:
        'Le brouillon actuel (notes, titre et piste audio chargée) sera réinitialisé.',
      confirmLabel: 'Nouveau projet',
      destructive: true,
      onConfirm: resetToNewProject,
    });
  };

  const selectedNote = selectedNoteId
    ? sortedNotes.find((n) => n.id === selectedNoteId) ?? null
    : null;

  return (
    <div className="h-full w-full flex flex-col overflow-hidden">
      {/* Compact top bar */}
      <header className="glass-header shrink-0 pt-safe z-10">
        <div className="px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          {/* Left: Back to menu + Title + Approach + Count */}
          <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-wrap">
            {onBackToMenu && (
              <button
                type="button"
                onClick={onBackToMenu}
                className="glass-chip-btn px-3 h-9 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                title="Retour au menu principal"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Menu principal</span>
                <span className="sm:hidden">Menu</span>
              </button>
            )}

            <div
              className="hidden sm:block h-5 w-px shrink-0"
              style={{ background: 'var(--glass-border-strong)' }}
              aria-hidden="true"
            />

            <label className="flex items-center gap-2 min-w-[140px] max-w-[240px]">
              <span className="text-[11px] uppercase tracking-wider shrink-0 hidden md:inline" style={{ color: 'var(--text-secondary)' }}>
                Titre
              </span>
              <input
                type="text"
                value={chart.title}
                maxLength={60}
                onChange={(e) => onChangeChart({ ...chart, title: e.target.value })}
                className="w-full min-w-0 bg-transparent border-b py-1 text-sm font-display font-semibold focus:outline-none"
                style={{
                  borderColor: 'var(--glass-border-strong)',
                  color: 'var(--text-primary)',
                }}
                placeholder="Nom de la carte"
                aria-label="Titre de la carte"
              />
            </label>

            <label className="flex items-center gap-1.5 shrink-0 text-xs">
              <span className="hidden md:inline" style={{ color: 'var(--text-secondary)' }}>
                Approche
              </span>
              <input
                type="number"
                min={0.5}
                max={3}
                step={0.05}
                value={chart.approachTime}
                onChange={(e) => {
                  const v = Math.max(0.5, Math.min(3, Number(e.target.value) || 1.2));
                  onChangeChart({ ...chart, approachTime: Math.round(v * 100) / 100 });
                }}
                className="w-14 bg-transparent border-b py-1 text-xs font-mono-tabular text-center focus:outline-none"
                style={{
                  borderColor: 'var(--glass-border-strong)',
                  color: 'var(--text-primary)',
                }}
                aria-label="Temps d’approche en secondes"
              />
              <span className="font-mono-tabular text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                s
              </span>
            </label>

            <button
              type="button"
              onClick={() => setMapSettingsOpen(true)}
              className="hidden sm:inline-flex items-center gap-0.5 cursor-pointer px-1.5 py-1 rounded-lg hover:bg-white/5 transition-colors"
              title="Modifier la difficulté et le nom de la chanson"
              aria-label={`Difficulté ${chart.difficulty ?? 3} sur 5 étoiles`}
            >
              {Array.from({ length: 5 }).map((_, idx) => {
                const filled = idx < (chart.difficulty ?? 3);
                return (
                  <Star
                    key={idx}
                    className={`w-3.5 h-3.5 ${filled ? 'fill-current' : 'opacity-25'}`}
                    style={{ color: filled ? '#FBBF24' : 'var(--text-secondary)' }}
                  />
                );
              })}
            </button>

            <span
              className="font-mono-tabular text-xs shrink-0 hidden sm:inline"
              style={{ color: 'var(--text-secondary)' }}
            >
              · {chart.notes.length} {chart.notes.length > 1 ? 'notes' : 'note'}
            </span>
          </div>

          {/* Right: Project & Chart Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setMapSettingsOpen(true)}
              className="glass-chip-btn px-2.5 sm:px-3 h-9 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Réglages de la carte (nom de la chanson, difficulté)"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Réglages</span>
            </button>

            <button
              type="button"
              onClick={handleNewProject}
              className="glass-chip-btn px-2.5 sm:px-3 h-9 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              style={{ borderColor: 'var(--accent-border)', color: 'var(--accent)' }}
              title="Repartir sur une carte vierge"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Nouveau projet</span>
              <span className="xl:hidden">Nouveau</span>
            </button>

            <input
              ref={jsonInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImportJson(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="glass-chip-btn px-2.5 sm:px-3 h-9 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Importer une carte JSON"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Importer</span>
            </button>

            <button
              type="button"
              onClick={() => void handleExportJson()}
              disabled={chart.notes.length === 0 || isExporting}
              className="glass-chip-btn px-2.5 sm:px-3 h-9 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-45"
              title={audioName ? 'Exporter la carte avec la musique' : 'Exporter la carte'}
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{isExporting ? 'Export…' : 'Exporter'}</span>
            </button>

            {onSaveToLibrary && (
              <button
                type="button"
                onClick={() => onSaveToLibrary(chart)}
                disabled={chart.notes.length === 0}
                className="glass-chip-btn px-2.5 sm:px-3 h-9 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-45"
                title="Enregistrer dans la bibliothèque de cartes"
              >
                <Save className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Enregistrer</span>
              </button>
            )}

            <button
              type="button"
              onClick={onTestMap}
              disabled={chart.notes.length === 0}
              className="gd-bevel-btn px-3.5 h-9 rounded-xl text-xs font-bold uppercase tracking-wide text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-45"
              style={{ background: 'var(--accent-solid)' }}
              title="Tester la carte en jeu"
            >
              <PlayCircle className="w-3.5 h-3.5" />
              Tester
            </button>
          </div>
        </div>
      </header>

      {/* Main split workspace: Canvas stage + Placed notes side panel */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_310px] overflow-hidden">
        {/* Left: Spacious preview canvas stage */}
        <main className="p-3 sm:p-5 flex flex-col items-center justify-center min-h-0 min-w-0 overflow-hidden gap-2.5">
          <div
            className="relative w-full max-w-4xl max-h-full aspect-[16/9] min-h-[180px] rounded-2xl border overflow-hidden shadow-2xl"
            style={{
              background: 'var(--glass-bg-subtle)',
              borderColor: 'var(--glass-border-strong)',
              backdropFilter: 'blur(16px)',
            }}
          >
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              className="block w-full h-full cursor-crosshair"
              aria-label="Zone de placement des notes"
            />
          </div>

          <div
            className="w-full max-w-4xl flex flex-wrap items-center justify-between gap-2 text-xs shrink-0"
            style={{ color: 'var(--text-secondary)' }}
          >
            <span>
              Cliquez pour placer le viseur (A–Z), ou maintenez{' '}
              <strong className="font-mono-tabular">Entrée</strong> pour un HOLD.
            </span>
            <span className="font-mono-tabular shrink-0">
              x {crosshair.x.toFixed(2)} · y {crosshair.y.toFixed(2)}
            </span>
          </div>
        </main>

        {/* Right: Placed notes panel */}
        <aside
          className="border-t lg:border-t-0 lg:border-l flex flex-col min-h-0 max-h-52 lg:max-h-none overflow-hidden"
          style={{
            background: 'var(--glass-bg-subtle)',
            borderColor: 'var(--glass-border)',
            backdropFilter: 'blur(14px)',
          }}
        >
          <div
            className="px-4 py-3 border-b shrink-0 flex flex-col gap-2"
            style={{ borderColor: 'var(--glass-border)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-2 min-w-0">
                <h3
                  className="font-display text-sm font-semibold truncate"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Notes placées
                </h3>
                <span
                  className="font-mono-tabular text-xs shrink-0"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {sortedNotes.length}
                </span>
              </div>

              {sortedNotes.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-xs font-medium cursor-pointer hover:underline whitespace-nowrap shrink-0"
                  style={{ color: 'var(--danger)' }}
                >
                  Tout effacer
                </button>
              )}
            </div>

            {selectedNote && (
              <label
                className="flex items-center justify-between gap-2 text-xs pt-1"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span className="truncate">
                  Durée HOLD{' '}
                  <strong
                    className="font-mono-tabular"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    ({selectedNote.key})
                  </strong>
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <input
                    type="number"
                    min={0}
                    max={6}
                    step={0.1}
                    value={selectedNote.duration ?? 0}
                    onChange={(e) =>
                      updateNoteDuration(selectedNote.id, Number(e.target.value) || 0)
                    }
                    className="w-16 bg-transparent border-b py-0.5 font-mono-tabular text-center focus:outline-none"
                    style={{
                      borderColor: 'var(--highlight)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <span className="font-mono-tabular">s</span>
                </div>
              </label>
            )}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto luna-scroll">
            {sortedNotes.length === 0 ? (
              <p
                className="px-4 py-8 text-xs text-center leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                Aucune note pour le moment. Cliquez sur la zone et pressez une lettre A–Z.
              </p>
            ) : (
              <div className="divide-y" style={{ borderColor: 'var(--glass-border)' }}>
                {sortedNotes.map((n) => {
                  const selected = n.id === selectedNoteId;
                  const isHold = Boolean(n.duration && n.duration > 0.1);
                  return (
                    <div
                      key={n.id}
                      onClick={() => {
                        setSelectedNoteId(n.id);
                        setCrosshair({ x: n.x, y: n.y });
                        seekTo(n.time);
                      }}
                      className="px-3.5 py-2 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                      style={{
                        background: selected ? 'var(--accent-soft)' : 'transparent',
                        borderColor: 'var(--glass-border)',
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="text"
                          value={n.key}
                          maxLength={2}
                          onClick={(e) => {
                            e.stopPropagation();
                            e.currentTarget.select();
                            setSelectedNoteId(n.id);
                            setCrosshair({ x: n.x, y: n.y });
                            seekTo(n.time);
                          }}
                          onFocus={(e) => e.currentTarget.select()}
                          onChange={(e) => {
                            const typed = e.target.value.replace(n.key, '') || e.target.value;
                            const lastChar = typed.slice(-1);
                            if (lastChar) updateNoteKey(n.id, lastChar);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === 'Escape') {
                              e.preventDefault();
                              e.currentTarget.blur();
                            }
                          }}
                          aria-label={`Touche de la note à ${formatTime(n.time)}`}
                          title="Cliquer et taper A–Z pour changer la lettre"
                          className="w-7 h-7 rounded-lg border text-center font-display text-sm font-bold uppercase bg-transparent focus:outline-none transition-colors shrink-0 cursor-text"
                          style={{
                            color: selected ? 'var(--accent)' : 'var(--text-primary)',
                            borderColor: selected ? 'var(--accent)' : 'var(--glass-border)',
                          }}
                        />
                        <span
                          className="font-mono-tabular text-xs shrink-0"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {formatTime(n.time)}
                        </span>
                        {isHold && (
                          <span
                            className="font-mono-tabular text-[11px] font-semibold shrink-0"
                            style={{ color: 'var(--highlight)' }}
                          >
                            {n.duration?.toFixed(2)}s
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <span
                          className="font-mono-tabular text-[10px] hidden sm:inline lg:hidden xl:inline"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {n.x.toFixed(2)},{n.y.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteNote(n.id);
                          }}
                          className="w-7 h-7 rounded-lg flex items-center justify-center opacity-65 hover:opacity-100 cursor-pointer transition-opacity shrink-0"
                          style={{ color: 'var(--danger)' }}
                          aria-label={`Supprimer la note ${n.key}`}
                          title="Supprimer (Retour arrière)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Sleek bottom dock: Transport + Timeline + Tap-Sync / HOLD */}
      <footer className="glass-toolbar shrink-0 border-t border-x-0 border-b-0 rounded-none px-3 sm:px-5 py-2.5 pb-safe z-10">
        <div className="flex flex-wrap xl:flex-nowrap items-center gap-3 sm:gap-4">
          {/* Transport controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={togglePlay}
              className="w-9 h-9 rounded-xl text-white flex items-center justify-center cursor-pointer transition-transform active:scale-95"
              style={{ background: 'var(--accent-solid)' }}
              aria-label={isPlaying ? 'Pause' : 'Lecture'}
              title={isPlaying ? 'Pause (Espace)' : 'Lecture (Espace)'}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSpeed((s) => (s === 1 ? 0.5 : 1))}
              className="glass-chip-btn px-2.5 h-9 rounded-xl font-mono-tabular text-xs font-medium cursor-pointer whitespace-nowrap"
              title="Vitesse de lecture"
            >
              {speed === 0.5 ? '0.5×' : '1×'}
            </button>

            <input
              ref={audioInputRef}
              type="file"
              accept="audio/mpeg,audio/wav,audio/ogg,audio/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onLoadAudio(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => audioInputRef.current?.click()}
              className="glass-chip-btn px-2.5 h-9 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title={audioName ?? 'Charger une piste audio'}
            >
              <Music className="w-3.5 h-3.5" />
              <span className="max-w-[110px] truncate">{audioName ?? 'Audio'}</span>
            </button>

            {audioName && (
              <button
                type="button"
                onClick={onClearAudio}
                className="glass-chip-btn w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
                style={{ color: 'var(--danger)' }}
                aria-label="Retirer l’audio"
                title="Retirer l’audio"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Timeline scrubber */}
          <div className="flex-1 min-w-[200px] flex flex-col gap-1 order-3 xl:order-2 basis-full xl:basis-auto">
            <div className="flex items-center justify-between text-[11px] font-mono-tabular">
              <span style={{ color: 'var(--text-primary)' }}>{formatTime(currentTime)}</span>
              {lastTapped ? (
                <span className="truncate px-2" style={{ color: 'var(--text-secondary)' }}>
                  Note <strong style={{ color: 'var(--text-primary)' }}>{lastTapped.key}</strong> ·{' '}
                  {formatTime(lastTapped.time)}
                  {lastTapped.duration ? (
                    <span className="font-semibold ml-1.5" style={{ color: 'var(--highlight)' }}>
                      HOLD {lastTapped.duration.toFixed(2)}s
                    </span>
                  ) : null}
                </span>
              ) : (
                <span className="hidden sm:inline truncate px-2" style={{ color: 'var(--text-secondary)' }}>
                  Espace Lecture · Entrée Hold · A–Z Placer
                </span>
              )}
              <span style={{ color: 'var(--text-secondary)' }}>{formatTime(duration)}</span>
            </div>

            <div
              ref={timelineRef}
              onClick={handleTimelineScrub}
              role="slider"
              aria-label="Ligne temporelle"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration)}
              aria-valuenow={Math.round(currentTime)}
              tabIndex={0}
              className="relative h-8 rounded-lg border cursor-pointer overflow-hidden"
              style={{
                background: 'var(--glass-bg)',
                borderColor: 'var(--glass-border)',
              }}
            >
              {sortedNotes.map((n) => {
                const safeDur = Math.max(0.1, duration);
                const pct = Math.max(0, Math.min(100, (n.time / safeDur) * 100));
                const isHold = Boolean(n.duration && n.duration > 0.1);
                const widthPct = isHold
                  ? Math.max(0.8, Math.min(100 - pct, ((n.duration ?? 0) / safeDur) * 100))
                  : undefined;
                const selected = n.id === selectedNoteId;
                return (
                  <div
                    key={n.id}
                    className={
                      isHold
                        ? 'absolute top-1.5 bottom-1.5 rounded-full pointer-events-none'
                        : 'absolute top-1 bottom-1 w-1 rounded-full pointer-events-none'
                    }
                    style={{
                      left: `${pct}%`,
                      ...(widthPct ? { width: `${widthPct}%` } : {}),
                      background: selected
                        ? 'var(--highlight)'
                        : isHold
                          ? 'var(--highlight)'
                          : 'var(--accent)',
                      opacity: selected ? 1 : isHold ? 0.8 : 0.72,
                    }}
                    title={
                      isHold
                        ? `${n.key} · ${formatTime(n.time)} (HOLD ${n.duration?.toFixed(2)}s)`
                        : `${n.key} · ${formatTime(n.time)}`
                    }
                  />
                );
              })}

              <div
                className="absolute top-0 bottom-0 w-0.5 pointer-events-none"
                style={{
                  left: `${Math.max(0, Math.min(100, (currentTime / Math.max(0.1, duration)) * 100))}%`,
                  background: 'var(--text-primary)',
                }}
              />
            </div>
          </div>

          {/* Tap-Sync + Pool + Undo */}
          <div className="flex items-center gap-2 shrink-0 ml-auto xl:ml-0 order-2 xl:order-3">
            <div
              className="p-0.5 rounded-xl border flex items-center gap-0.5"
              style={{
                background: 'var(--glass-bg-subtle)',
                borderColor: 'var(--glass-border)',
              }}
              role="radiogroup"
              aria-label="Touches générées"
            >
              {(['home', 'alpha'] as TapKeyPoolId[]).map((id) => {
                const activePool = tapPool === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={activePool}
                    onClick={() => setTapPool(id)}
                    className="px-2 py-1.5 rounded-lg font-mono-tabular text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors"
                    style={{
                      background: activePool ? 'var(--accent-solid)' : 'transparent',
                      color: activePool ? '#FFFFFF' : 'var(--text-secondary)',
                    }}
                  >
                    {TAP_KEY_POOLS[id].label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={tapHistory.length === 0}
              onClick={handleUndoTap}
              className="glass-chip-btn w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer disabled:opacity-40"
              aria-label="Annuler la dernière note tapée"
              title="Annuler la dernière note tapée"
            >
              <Undo2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                handleTapGenerate('pointer');
              }}
              onPointerUp={finishActiveTap}
              onPointerLeave={() => {
                if (activeTapRef.current?.trigger === 'pointer') finishActiveTap();
              }}
              onPointerCancel={() => {
                if (activeTapRef.current?.trigger === 'pointer') finishActiveTap();
              }}
              className="gd-bevel-btn px-4 h-9 rounded-xl text-xs font-bold uppercase tracking-wide text-white whitespace-nowrap cursor-pointer select-none shrink-0"
              style={{
                background: tapFlash || holdRecording ? 'var(--highlight)' : 'var(--accent-solid)',
              }}
              title="Taper en rythme (maintenez Entrée pour un HOLD)"
            >
              {holdRecording ? 'HOLD en cours…' : 'Taper le rythme'}
            </button>
          </div>
        </div>
      </footer>

      {/* Editor Map Settings Modal */}
      {mapSettingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm anim-fade-in"
          onClick={() => setMapSettingsOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Réglages de la carte"
        >
          <div
            className="glass-modal w-full max-w-md rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xl"
            style={{ borderColor: 'var(--glass-border-strong)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h2
                className="font-display text-lg font-bold tracking-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                Réglages de la carte
              </h2>
              <button
                type="button"
                onClick={() => setMapSettingsOpen(false)}
                className="glass-chip-btn w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Song Name */}
              <label className="block space-y-1.5">
                <span
                  className="text-xs font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Nom de la chanson
                </span>
                <input
                  type="text"
                  value={chart.title}
                  maxLength={60}
                  onChange={(e) => onChangeChart({ ...chart, title: e.target.value })}
                  placeholder="Ex : Stratosphere"
                  className="w-full h-10 px-3 rounded-xl border text-sm font-medium focus:outline-none"
                  style={{
                    background: 'var(--glass-bg-subtle)',
                    borderColor: 'var(--glass-border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </label>

              {/* Artist (optional) */}
              <label className="block space-y-1.5">
                <span
                  className="text-xs font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Artiste (optionnel)
                </span>
                <input
                  type="text"
                  value={chart.artist ?? ''}
                  maxLength={60}
                  onChange={(e) =>
                    onChangeChart({
                      ...chart,
                      artist: e.target.value.trim() ? e.target.value : undefined,
                    })
                  }
                  placeholder="Ex : Creo"
                  className="w-full h-10 px-3 rounded-xl border text-sm focus:outline-none"
                  style={{
                    background: 'var(--glass-bg-subtle)',
                    borderColor: 'var(--glass-border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </label>

              {/* Difficulty stars 1..5 */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span
                    className="font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Difficulté
                  </span>
                  <span
                    className="font-mono-tabular font-bold"
                    style={{ color: '#FBBF24' }}
                  >
                    {chart.difficulty ?? 3} / 5 étoiles
                  </span>
                </div>
                <div
                  className="flex items-center justify-between gap-2 p-2 rounded-xl border"
                  style={{
                    background: 'var(--glass-bg-subtle)',
                    borderColor: 'var(--glass-border)',
                  }}
                  role="radiogroup"
                  aria-label="Difficulté de 1 à 5 étoiles"
                >
                  {[1, 2, 3, 4, 5].map((value) => {
                    const currentDiff = chart.difficulty ?? 3;
                    const activeStar = value <= currentDiff;
                    return (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={currentDiff === value}
                        onClick={() => onChangeChart({ ...chart, difficulty: value })}
                        className="flex-1 h-10 rounded-lg flex items-center justify-center gap-1 cursor-pointer transition-colors hover:bg-white/5"
                        style={{
                          background:
                            currentDiff === value ? 'rgba(251, 191, 36, 0.16)' : 'transparent',
                        }}
                        title={`${value} étoile${value > 1 ? 's' : ''}`}
                      >
                        <Star
                          className={`w-5 h-5 ${activeStar ? 'fill-current' : 'opacity-30'}`}
                          style={{ color: activeStar ? '#FBBF24' : 'var(--text-secondary)' }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Approach time */}
              <label className="flex items-center justify-between gap-4 text-xs pt-1">
                <span
                  className="font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Temps d’approche
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={0.5}
                    max={3}
                    step={0.05}
                    value={chart.approachTime}
                    onChange={(e) => {
                      const v = Math.max(0.5, Math.min(3, Number(e.target.value) || 1.2));
                      onChangeChart({ ...chart, approachTime: Math.round(v * 100) / 100 });
                    }}
                    className="w-20 h-9 px-2 rounded-lg border font-mono-tabular text-sm text-center focus:outline-none"
                    style={{
                      background: 'var(--glass-bg-subtle)',
                      borderColor: 'var(--glass-border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <span className="font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>
                    s
                  </span>
                </div>
              </label>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setMapSettingsOpen(false)}
                className="gd-bevel-btn px-5 h-10 rounded-xl text-xs font-bold uppercase tracking-wide text-white cursor-pointer"
                style={{ background: 'var(--accent-solid)' }}
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
