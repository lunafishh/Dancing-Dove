import { ArrowLeft, Settings, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AmbientBackground } from './components/AmbientBackground';
import { ConfirmModal } from './components/ConfirmModal';
import { CustomChartView } from './components/CustomChartView';
import { EditorView } from './components/EditorView';
import { GameSessionView } from './components/GameSessionView';
import { MainMenuView } from './components/MainMenuView';
import { PauseModal } from './components/PauseModal';
import { QuickPlayView } from './components/QuickPlayView';
import { ResultsModal } from './components/ResultsModal';
import { SettingsModal } from './components/SettingsModal';
import { ToastContainer } from './components/ToastContainer';
import { createEmptyEditorChart, generateQuickChart } from './lib/charts';
import { tFor } from './lib/i18n';
import {
  clearAllLocalStorage,
  clearAllMapAudioFromDb,
  clearBestScores,
  DEFAULT_SETTINGS,
  deleteMapAudioFromDb,
  deleteWallpaperFromDb,
  loadBestScores,
  loadEditorDraft,
  loadMapAudioFromDb,
  loadSavedMaps,
  loadSettings,
  loadTheme,
  loadWallpaperFromDb,
  saveBestScore,
  saveEditorDraft,
  saveMapAudioBlob,
  saveSavedMaps,
  saveSettings,
  saveTheme,
  saveWallpaperBlob,
} from './lib/storage';
import type {
  BestScoreRecord,
  ChartData,
  ConfirmDialogConfig,
  Difficulty,
  GamePhase,
  SavedChartItem,
  SessionOrigin,
  SessionResults,
  SettingsState,
  ThemeMode,
  ToastItem,
  WallpaperInfo,
} from './types/game';

type AppScreen = 'menu' | 'maps' | 'editor';
type MapsSubView = 'library' | 'quick';

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [settings, setSettings] = useState<SettingsState>(() => loadSettings());
  const [bestScores, setBestScores] = useState<Record<string, BestScoreRecord>>(() =>
    loadBestScores()
  );

  const [screen, setScreen] = useState<AppScreen>('menu');
  const [mapsSubView, setMapsSubView] = useState<MapsSubView>('library');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [difficulty, setDifficulty] = useState<Difficulty>('normal');

  // Custom chart & saved library state
  const [savedMaps, setSavedMaps] = useState<SavedChartItem[]>(() => loadSavedMaps());
  const [savedAudioUrls, setSavedAudioUrls] = useState<
    Record<string, { url: string; name: string }>
  >({});
  const savedAudioUrlsRef = useRef<Record<string, { url: string; name: string }>>({});
  savedAudioUrlsRef.current = savedAudioUrls;
  const [customChart, setCustomChart] = useState<ChartData | null>(null);
  const [customAudioUrl, setCustomAudioUrl] = useState<string | null>(null);
  const [customAudioName, setCustomAudioName] = useState<string | null>(null);

  // Editor chart state
  const [editorChart, setEditorChart] = useState<ChartData>(
    () => loadEditorDraft() ?? createEmptyEditorChart(settings.language)
  );
  const [editorAudioUrl, setEditorAudioUrl] = useState<string | null>(null);
  const [editorAudioName, setEditorAudioName] = useState<string | null>(null);

  // Wallpaper (IndexedDB)
  const [wallpaper, setWallpaper] = useState<WallpaperInfo | null>(null);
  const wallpaperUrlRef = useRef<string | null>(null);

  // Active game session state
  const [gamePhase, setGamePhase] = useState<GamePhase>('idle');
  const [sessionChart, setSessionChart] = useState<ChartData | null>(null);
  const [sessionAudioUrl, setSessionAudioUrl] = useState<string | null>(null);
  const [sessionOrigin, setSessionOrigin] = useState<SessionOrigin>('quick');
  const [sessionDifficulty, setSessionDifficulty] = useState<Difficulty | undefined>(undefined);
  const [sessionKey, setSessionKey] = useState(0);
  const [results, setResults] = useState<SessionResults | null>(null);

  // UI feedback (zero native alert/confirm)
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmConfig, setConfirmConfig] = useState<ConfirmDialogConfig | null>(null);

  const addToast = useCallback(
    (message: string, tone: ToastItem['tone'] = 'neutral') => {
      const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Apply theme class & dynamic meta theme-color
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#090C12' : '#F3F6FA');
    }
  }, [theme]);

  // Persist settings & sync <html lang>
  useEffect(() => {
    saveSettings(settings);
    document.documentElement.lang = settings.language;
  }, [settings]);

  const t = tFor(settings.language);
  const tRef = useRef(t);
  tRef.current = t;

  // Persist editor draft
  useEffect(() => {
    saveEditorDraft(editorChart);
  }, [editorChart]);

  // Persist saved maps library
  useEffect(() => {
    saveSavedMaps(savedMaps);
  }, [savedMaps]);

  // Load wallpaper from IndexedDB on mount
  useEffect(() => {
    let active = true;
    void loadWallpaperFromDb().then((info) => {
      if (!active) {
        if (info) URL.revokeObjectURL(info.url);
        return;
      }
      if (info) {
        wallpaperUrlRef.current = info.url;
        setWallpaper(info);
      }
    });
    return () => {
      active = false;
      if (wallpaperUrlRef.current) {
        URL.revokeObjectURL(wallpaperUrlRef.current);
      }
    };
  }, []);

  // Cleanup custom/editor audio blob URLs on unmount
  const customAudioRef = useRef<string | null>(null);
  const editorAudioRef = useRef<string | null>(null);
  customAudioRef.current = customAudioUrl;
  editorAudioRef.current = editorAudioUrl;

  // Load persisted audio blobs for saved maps from IndexedDB
  useEffect(() => {
    let active = true;
    const missing = savedMaps.filter((m) => m.audioName && !savedAudioUrlsRef.current[m.id]);
    if (missing.length === 0) return undefined;
    void Promise.all(
      missing.map(async (m) => {
        const loaded = await loadMapAudioFromDb(m.id);
        return loaded ? { id: m.id, loaded } : null;
      })
    ).then((results) => {
      if (!active) {
        for (const r of results) {
          if (r?.loaded.url.startsWith('blob:')) URL.revokeObjectURL(r.loaded.url);
        }
        return;
      }
      const nextPatch: Record<string, { url: string; name: string }> = {};
      for (const r of results) {
        if (r) nextPatch[r.id] = { url: r.loaded.url, name: r.loaded.name };
      }
      if (Object.keys(nextPatch).length > 0) {
        setSavedAudioUrls((prev) => ({ ...prev, ...nextPatch }));
      }
    });
    return () => {
      active = false;
    };
  }, [savedMaps]);

  useEffect(() => {
    return () => {
      if (customAudioRef.current?.startsWith('blob:')) URL.revokeObjectURL(customAudioRef.current);
      if (editorAudioRef.current?.startsWith('blob:')) URL.revokeObjectURL(editorAudioRef.current);
      for (const entry of Object.values(savedAudioUrlsRef.current)) {
        if (entry.url.startsWith('blob:')) URL.revokeObjectURL(entry.url);
      }
    };
  }, []);

  // Cmd/Ctrl + , shortcut to toggle Settings modal, and Escape returns from maps to menu
  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === ',') {
        e.preventDefault();
        setSettingsOpen((prev) => {
          const next = !prev;
          if (next && gamePhase === 'playing') {
            setGamePhase('paused');
          }
          return next;
        });
        return;
      }

      if (
        e.key === 'Escape' &&
        screen === 'maps' &&
        gamePhase === 'idle' &&
        !settingsOpen &&
        !confirmConfig
      ) {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
        ) {
          return;
        }
        e.preventDefault();
        setScreen('menu');
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [confirmConfig, gamePhase, screen, settingsOpen]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<SettingsState>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUploadWallpaper = useCallback(
    async (file: File) => {
      try {
        const saved = await saveWallpaperBlob(file);
        if (wallpaperUrlRef.current) {
          URL.revokeObjectURL(wallpaperUrlRef.current);
        }
        wallpaperUrlRef.current = saved.url;
        setWallpaper(saved);
        addToast(tRef.current.toastWallpaperUpdated, 'success');
      } catch {
        addToast(tRef.current.toastWallpaperError, 'danger');
      }
    },
    [addToast]
  );

  const handleDeleteWallpaper = useCallback(async () => {
    await deleteWallpaperFromDb();
    if (wallpaperUrlRef.current) {
      URL.revokeObjectURL(wallpaperUrlRef.current);
      wallpaperUrlRef.current = null;
    }
    setWallpaper(null);
    addToast(tRef.current.toastWallpaperDeleted, 'neutral');
  }, [addToast]);

  const handleResetScores = useCallback(() => {
    const tr = tRef.current;
    setConfirmConfig({
      title: tr.confirmResetScoresTitle,
      message: tr.confirmResetScoresMsg,
      confirmLabel: tr.reset,
      destructive: true,
      onConfirm: () => {
        clearBestScores();
        setBestScores({});
        addToast(tRef.current.toastScoresReset, 'neutral');
      },
    });
  }, [addToast]);

  const handleResetAllData = useCallback(() => {
    const tr = tRef.current;
    setConfirmConfig({
      title: tr.confirmResetAllTitle,
      message: tr.confirmResetAllMsg,
      confirmLabel: tr.clearAll,
      destructive: true,
      onConfirm: () => {
        clearAllLocalStorage();
        void deleteWallpaperFromDb();
        void clearAllMapAudioFromDb();
        if (wallpaperUrlRef.current) {
          URL.revokeObjectURL(wallpaperUrlRef.current);
          wallpaperUrlRef.current = null;
        }
        for (const entry of Object.values(savedAudioUrlsRef.current)) {
          if (entry.url.startsWith('blob:')) URL.revokeObjectURL(entry.url);
        }
        setSavedAudioUrls({});
        setWallpaper(null);
        setSettings(DEFAULT_SETTINGS);
        setBestScores({});
        setEditorChart(createEmptyEditorChart(DEFAULT_SETTINGS.language));
        setCustomChart(null);
        setSavedMaps([]);
        addToast(tFor(DEFAULT_SETTINGS.language).toastAllReset, 'neutral');
      },
    });
  }, [addToast]);

  // Audio loaders
  const handleLoadCustomAudio = useCallback(
    (file: File) => {
      if (customAudioUrl?.startsWith('blob:')) URL.revokeObjectURL(customAudioUrl);
      const url = URL.createObjectURL(file);
      setCustomAudioUrl(url);
      setCustomAudioName(file.name);
      addToast(tRef.current.toastAudioLoaded(file.name), 'success');
    },
    [addToast, customAudioUrl]
  );

  const handleClearCustomAudio = useCallback(() => {
    if (customAudioUrl?.startsWith('blob:')) URL.revokeObjectURL(customAudioUrl);
    setCustomAudioUrl(null);
    setCustomAudioName(null);
  }, [customAudioUrl]);

  const handleLoadCustomAudioUrl = useCallback(
    (url: string, name: string) => {
      if (customAudioUrl?.startsWith('blob:') && customAudioUrl !== url) {
        URL.revokeObjectURL(customAudioUrl);
      }
      setCustomAudioUrl(url);
      setCustomAudioName(name);
    },
    [customAudioUrl]
  );

  const handleLoadEditorAudio = useCallback(
    (file: File) => {
      if (editorAudioUrl?.startsWith('blob:')) URL.revokeObjectURL(editorAudioUrl);
      const url = URL.createObjectURL(file);
      setEditorAudioUrl(url);
      setEditorAudioName(file.name);
      addToast(tRef.current.toastAudioLoaded(file.name), 'success');
    },
    [addToast, editorAudioUrl]
  );

  const handleLoadEditorAudioUrl = useCallback(
    (url: string, name: string) => {
      if (editorAudioUrl?.startsWith('blob:') && editorAudioUrl !== url) {
        URL.revokeObjectURL(editorAudioUrl);
      }
      setEditorAudioUrl(url);
      setEditorAudioName(name);
    },
    [editorAudioUrl]
  );

  const handleClearEditorAudio = useCallback(() => {
    if (editorAudioUrl?.startsWith('blob:')) URL.revokeObjectURL(editorAudioUrl);
    setEditorAudioUrl(null);
    setEditorAudioName(null);
  }, [editorAudioUrl]);

  // Launch sessions
  const startQuickGame = useCallback(() => {
    const generated = generateQuickChart(difficulty, settings.language);
    setSessionChart(generated);
    setSessionAudioUrl(null);
    setSessionOrigin('quick');
    setSessionDifficulty(difficulty);
    setResults(null);
    setSessionKey((k) => k + 1);
    setGamePhase('playing');
  }, [difficulty, settings.language]);

  const startCustomGame = useCallback(() => {
    if (!customChart || customChart.notes.length === 0) {
      addToast(tRef.current.toastImportValidJsonFirst, 'warning');
      return;
    }
    setSessionChart(customChart);
    setSessionAudioUrl(customAudioUrl);
    setSessionOrigin('custom');
    setSessionDifficulty(undefined);
    setResults(null);
    setSessionKey((k) => k + 1);
    setGamePhase('playing');
  }, [addToast, customAudioUrl, customChart]);

  const handlePlayMap = useCallback(
    (chart: ChartData, audioUrl: string | null) => {
      if (chart.notes.length === 0) {
        addToast(tRef.current.toastNoNotesInChart, 'warning');
        return;
      }
      setSessionChart(chart);
      setSessionAudioUrl(audioUrl);
      setSessionOrigin('custom');
      setSessionDifficulty(undefined);
      setResults(null);
      setSessionKey((k) => k + 1);
      setGamePhase('playing');
    },
    [addToast]
  );

  const handleEditMap = useCallback(
    (chart: ChartData, audioUrl: string | null, audioLabel: string | null) => {
      setEditorChart({
        ...chart,
        notes: chart.notes.map((n) => ({ ...n })),
      });
      if (editorAudioUrl?.startsWith('blob:') && editorAudioUrl !== audioUrl) {
        URL.revokeObjectURL(editorAudioUrl);
      }
      setEditorAudioUrl(audioUrl);
      setEditorAudioName(audioLabel);
      setScreen('editor');
      addToast(tRef.current.toastLoadedInEditor(chart.title), 'success');
    },
    [addToast, editorAudioUrl]
  );

  const handleNewProject = useCallback(() => {
    const tr = tRef.current;
    const resetAndOpen = () => {
      setEditorChart(createEmptyEditorChart(settings.language));
      if (editorAudioUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(editorAudioUrl);
      }
      setEditorAudioUrl(null);
      setEditorAudioName(null);
      setScreen('editor');
      addToast(tRef.current.toastNewProjectOpened, 'success');
    };

    const hasDraft = editorChart.notes.length > 0 || Boolean(editorAudioName);
    if (!hasDraft) {
      resetAndOpen();
      return;
    }

    setConfirmConfig({
      title: tr.confirmNewProjectTitle,
      message: tr.confirmNewProjectMsg,
      confirmLabel: tr.newProject,
      destructive: true,
      onConfirm: resetAndOpen,
    });
  }, [addToast, editorAudioName, editorAudioUrl, editorChart.notes.length, settings.language]);

  const handleSaveMapToLibrary = useCallback(
    (chart: ChartData) => {
      if (chart.notes.length === 0) {
        addToast(tRef.current.toastPlaceOneNoteToSave, 'warning');
        return;
      }
      const cleanTitle = (chart.title || tRef.current.defaultUntitledChartTitle).trim();
      const normalized = cleanTitle.toLowerCase();
      const clonedChart: ChartData = {
        ...chart,
        title: cleanTitle,
        notes: [...chart.notes].sort((a, b) => a.time - b.time).map((n) => ({ ...n })),
      };

      const existing = savedMaps.find((item) => item.chart.title.toLowerCase().trim() === normalized);
      const mapId = existing?.id ?? `map_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const audioLabel = editorAudioUrl ? editorAudioName ?? `${cleanTitle}.mp3` : null;

      setSavedMaps((prev) => {
        const idx = prev.findIndex((item) => item.id === mapId);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = {
            ...updated[idx],
            chart: clonedChart,
            audioName: audioLabel,
            updatedAt: Date.now(),
          };
          return updated;
        }
        return [
          {
            id: mapId,
            chart: clonedChart,
            audioName: audioLabel,
            updatedAt: Date.now(),
          },
          ...prev,
        ];
      });

      if (editorAudioUrl && audioLabel) {
        void fetch(editorAudioUrl)
          .then((res) => res.blob())
          .then(async (blob) => {
            await saveMapAudioBlob(mapId, blob, audioLabel);
            const url = URL.createObjectURL(blob);
            setSavedAudioUrls((prev) => {
              const old = prev[mapId]?.url;
              if (old?.startsWith('blob:')) URL.revokeObjectURL(old);
              return { ...prev, [mapId]: { url, name: audioLabel } };
            });
          })
          .catch(() => {
            // ignore
          });
      } else {
        void deleteMapAudioFromDb(mapId);
        setSavedAudioUrls((prev) => {
          if (!prev[mapId]) return prev;
          const next = { ...prev };
          if (next[mapId].url.startsWith('blob:')) URL.revokeObjectURL(next[mapId].url);
          delete next[mapId];
          return next;
        });
      }

      addToast(
        audioLabel
          ? tRef.current.toastSavedWithAudio(cleanTitle)
          : tRef.current.toastSavedChart(cleanTitle),
        'success'
      );
    },
    [addToast, editorAudioName, editorAudioUrl, savedMaps]
  );

  const handleImportMapToLibrary = useCallback(
    (chart: ChartData, audio: { url: string; name: string } | null): string => {
      const cleanTitle = (chart.title || tRef.current.defaultImportedChartTitle).trim();
      const normalized = cleanTitle.toLowerCase();
      const clonedChart: ChartData = {
        ...chart,
        title: cleanTitle,
        notes: [...chart.notes].sort((a, b) => a.time - b.time).map((n) => ({ ...n })),
      };

      const existing = savedMaps.find(
        (item) => item.chart.title.toLowerCase().trim() === normalized
      );
      const mapId =
        existing?.id ?? `map_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const audioLabel = audio ? audio.name : existing?.audioName ?? null;

      setSavedMaps((prev) => {
        const entry: SavedChartItem = {
          id: mapId,
          chart: clonedChart,
          audioName: audio ? audio.name : existing?.audioName ?? null,
          source: 'imported',
          updatedAt: Date.now(),
        };
        const idx = prev.findIndex((item) => item.id === mapId);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = entry;
          return updated;
        }
        return [entry, ...prev];
      });

      if (audio && audioLabel) {
        setSavedAudioUrls((prev) => {
          const old = prev[mapId]?.url;
          if (old?.startsWith('blob:') && old !== audio.url) URL.revokeObjectURL(old);
          return { ...prev, [mapId]: { url: audio.url, name: audioLabel } };
        });

        void fetch(audio.url)
          .then((res) => res.blob())
          .then((blob) => saveMapAudioBlob(mapId, blob, audioLabel))
          .catch(() => {
            // keep in-memory blob url if persistence fails
          });
      }

      return mapId;
    },
    [savedMaps]
  );

  const handleDeleteSavedMap = useCallback(
    (id: string) => {
      const target = savedMaps.find((m) => m.id === id);
      if (!target) return;
      const tr = tRef.current;
      setConfirmConfig({
        title: tr.confirmDeleteMapTitle(target.chart.title),
        message: tr.confirmDeleteMapMsg,
        confirmLabel: tr.delete,
        destructive: true,
        onConfirm: () => {
          setSavedMaps((prev) => prev.filter((m) => m.id !== id));
          void deleteMapAudioFromDb(id);
          setSavedAudioUrls((prev) => {
            if (!prev[id]) return prev;
            const next = { ...prev };
            if (next[id].url.startsWith('blob:')) URL.revokeObjectURL(next[id].url);
            delete next[id];
            return next;
          });
          addToast(tRef.current.toastMapDeleted, 'neutral');
        },
      });
    },
    [addToast, savedMaps]
  );

  const startEditorTest = useCallback(() => {
    if (editorChart.notes.length === 0) {
      addToast(tRef.current.toastPlaceOneNoteToTest, 'warning');
      return;
    }
    setSessionChart(editorChart);
    setSessionAudioUrl(editorAudioUrl);
    setSessionOrigin('editor');
    setSessionDifficulty(undefined);
    setResults(null);
    setSessionKey((k) => k + 1);
    setGamePhase('playing');
  }, [addToast, editorAudioUrl, editorChart]);

  const handleReplay = useCallback(() => {
    if (sessionOrigin === 'quick') {
      const generated = generateQuickChart(sessionDifficulty ?? difficulty, settings.language);
      setSessionChart(generated);
    }
    setResults(null);
    setSessionKey((k) => k + 1);
    setGamePhase('playing');
  }, [difficulty, sessionDifficulty, sessionOrigin, settings.language]);

  const handleExitSession = useCallback(() => {
    setGamePhase('idle');
    setResults(null);
    setScreen(sessionOrigin === 'editor' ? 'editor' : 'menu');
  }, [sessionOrigin]);

  const handleSaveRecord = useCallback((key: string, res: SessionResults): boolean => {
    const isNew = saveBestScore(key, {
      score: res.score,
      accuracy: res.accuracy,
      grade: res.grade,
      maxCombo: res.maxCombo,
      date: Date.now(),
    });
    if (isNew) {
      setBestScores(loadBestScores());
    }
    return isNew;
  }, []);

  const handleSessionFinish = useCallback((res: SessionResults) => {
    setResults(res);
    setGamePhase('results');
  }, []);

  const isSessionActive = gamePhase === 'playing' || gamePhase === 'paused';

  return (
    <div className="relative h-full w-full flex flex-col overflow-hidden">
      {screen !== 'menu' && (
        <AmbientBackground
          wallpaper={wallpaper}
          wallpaperOpacity={settings.wallpaperOpacity}
          wallpaperBlur={settings.wallpaperBlur}
        />
      )}

      {/* Fullscreen Main Menu */}
      {screen === 'menu' && (
        <MainMenuView
          onOpenPlaySelect={() => {
            setMapsSubView('library');
            setScreen('maps');
          }}
          onOpenQuickPlay={() => {
            setMapsSubView('quick');
            setScreen('maps');
          }}
          onOpenEditor={() => setScreen('editor')}
          onOpenSettings={() => setSettingsOpen(true)}
          sfxEnabled={settings.sfxEnabled}
          sfxVolume={settings.sfxVolume}
          onToggleSfx={() =>
            handleUpdateSettings({ sfxEnabled: !settings.sfxEnabled })
          }
          language={settings.language}
          onChangeLanguage={(language) => handleUpdateSettings({ language })}
          theme={theme}
          active={screen === 'menu' && !settingsOpen && !confirmConfig && gamePhase === 'idle'}
        />
      )}

      {/* Modes / Maps full-screen view */}
      {screen === 'maps' && (
        <div className="relative z-10 flex-1 flex flex-col min-h-0 overflow-hidden">
          <header className="glass-header shrink-0 pt-safe z-10">
            <div className="h-14 px-3 sm:px-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setScreen('menu')}
                  className="glass-chip-btn px-3 h-9 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  title={t.backToMenu}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t.backToMenu}</span>
                  <span className="sm:hidden">{t.backToMenuShort}</span>
                </button>

                <div
                  className="p-0.5 rounded-xl border flex items-center gap-0.5 shrink-0"
                  style={{
                    background: 'var(--glass-bg-subtle)',
                    borderColor: 'var(--glass-border)',
                  }}
                  role="tablist"
                  aria-label={t.navModesAria}
                >
                  {(
                    [
                      { id: 'library', label: t.tabMaps },
                      { id: 'quick', label: t.tabQuickPlay },
                    ] as { id: MapsSubView; label: string }[]
                  ).map((item) => {
                    const activeItem = mapsSubView === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={activeItem}
                        onClick={() => setMapsSubView(item.id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
                        style={{
                          background: activeItem ? 'var(--accent-solid)' : 'transparent',
                          color: activeItem ? '#FFFFFF' : 'var(--text-secondary)',
                        }}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    handleUpdateSettings({ sfxEnabled: !settings.sfxEnabled })
                  }
                  className="glass-chip-btn w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
                  aria-label={settings.sfxEnabled ? t.muteSfx : t.unmuteSfx}
                  title={settings.sfxEnabled ? t.muteSfx : t.unmuteSfx}
                >
                  {settings.sfxEnabled ? (
                    <Volume2 className="w-4 h-4" />
                  ) : (
                    <VolumeX className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="glass-chip-btn w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
                  aria-label={t.settings}
                  title={t.settings}
                >
                  <Settings className="w-4 h-4" />
                </button>
              </div>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto luna-scroll pb-safe">
            {mapsSubView === 'library' ? (
              <CustomChartView
                savedMaps={savedMaps}
                savedAudioUrls={savedAudioUrls}
                importedChart={customChart}
                audioUrl={customAudioUrl}
                audioName={customAudioName}
                bestScores={bestScores}
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
                onLoadChart={setCustomChart}
                onLoadAudio={handleLoadCustomAudio}
                onLoadAudioUrl={handleLoadCustomAudioUrl}
                onImportMapToLibrary={handleImportMapToLibrary}
                onClearAudio={handleClearCustomAudio}
                onPlayMap={handlePlayMap}
                onEditMap={handleEditMap}
                onNewProject={handleNewProject}
                onDeleteSavedMap={handleDeleteSavedMap}
                onToast={addToast}
              />
            ) : (
              <QuickPlayView
                difficulty={difficulty}
                onChangeDifficulty={setDifficulty}
                bestScores={bestScores}
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
                onStart={startQuickGame}
                onOpenMaps={() => setMapsSubView('library')}
              />
            )}
          </main>
        </div>
      )}

      {/* Fullscreen Chart Editor */}
      {screen === 'editor' && (
        <div className="relative z-10 flex-1 min-h-0 overflow-hidden">
          <EditorView
            chart={editorChart}
            onChangeChart={setEditorChart}
            audioUrl={editorAudioUrl}
            audioName={editorAudioName}
            onLoadAudio={handleLoadEditorAudio}
            onLoadAudioUrl={handleLoadEditorAudioUrl}
            onClearAudio={handleClearEditorAudio}
            onTestMap={startEditorTest}
            onSaveToLibrary={handleSaveMapToLibrary}
            onBackToMenu={() => setScreen('menu')}
            onToast={addToast}
            onConfirm={setConfirmConfig}
            settings={settings}
            theme={theme}
            active={screen === 'editor' && !settingsOpen && !confirmConfig && gamePhase === 'idle'}
          />
        </div>
      )}

      {/* Fullscreen active rhythm game session */}
      {isSessionActive && sessionChart && (
        <GameSessionView
          chart={sessionChart}
          audioUrl={sessionAudioUrl}
          origin={sessionOrigin}
          difficulty={sessionDifficulty}
          paused={gamePhase === 'paused'}
          disableEscape={settingsOpen}
          onTogglePause={() =>
            setGamePhase((p) => (p === 'playing' ? 'paused' : 'playing'))
          }
          onFinish={handleSessionFinish}
          onSaveRecord={handleSaveRecord}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          theme={theme}
          sessionKey={sessionKey}
        />
      )}

      {/* Pause Modal (Escape) */}
      <PauseModal
        open={gamePhase === 'paused' && !settingsOpen}
        origin={sessionOrigin}
        language={settings.language}
        onResume={() => setGamePhase('playing')}
        onRestart={handleReplay}
        onExit={handleExitSession}
      />

      {/* End-of-session Results Modal */}
      <ResultsModal
        results={gamePhase === 'results' ? results : null}
        language={settings.language}
        onReplay={handleReplay}
        onReturnToEditor={() => {
          setGamePhase('idle');
          setResults(null);
          setScreen('editor');
        }}
        onReturnMenu={() => {
          setGamePhase('idle');
          setResults(null);
          setScreen('menu');
        }}
      />

      {/* Fullscreen Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        wallpaper={wallpaper}
        onUploadWallpaper={(file) => void handleUploadWallpaper(file)}
        onDeleteWallpaper={() => void handleDeleteWallpaper()}
        onResetScores={handleResetScores}
        onResetAllData={handleResetAllData}
        bestScoreCount={Object.keys(bestScores).length}
      />

      {/* Glassmorphic Confirmation Modal */}
      <ConfirmModal
        config={confirmConfig}
        language={settings.language}
        onCancel={() => setConfirmConfig(null)}
      />

      {/* Floating Bottom Glass Toasts */}
      <ToastContainer toasts={toasts} language={settings.language} onDismiss={dismissToast} />
    </div>
  );
}
