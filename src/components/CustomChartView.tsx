import {
  Download,
  FileJson,
  FilePlus2,
  Music,
  Pencil,
  Play,
  Search,
  Shuffle,
  Star,
  Trash2,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import {
  decodeEmbeddedAudio,
  exportChartBundleDownload,
  formatTimeShort,
  parseAndValidateChart,
} from '../lib/charts';
import type {
  BestScoreRecord,
  ChartData,
  KeyboardLayout,
  SavedChartItem,
  SettingsState,
} from '../types/game';

export interface PlayableMapEntry {
  id: string;
  source: 'saved' | 'imported';
  chart: ChartData;
  audioUrl: string | null;
  audioLabel: string | null;
  duration: number;
  stars: number;
  accentHex: string;
}

type SortKey = 'title' | 'stars' | 'notes' | 'duration';

function computeDifficultyStars(chart: ChartData, duration: number): number {
  if (
    typeof chart.difficulty === 'number' &&
    Number.isFinite(chart.difficulty) &&
    chart.difficulty >= 1
  ) {
    return Math.max(1, Math.min(5, Math.round(chart.difficulty)));
  }
  if (chart.notes.length === 0) return 1;
  const activeSpan =
    chart.notes.length >= 2
      ? Math.max(4, chart.notes[chart.notes.length - 1].time - chart.notes[0].time)
      : Math.max(4, duration);
  const nps = chart.notes.length / activeSpan;
  const approachFactor = 1.25 / Math.max(0.55, chart.approachTime);
  const raw = nps * 1.15 * approachFactor + 0.7;
  return Math.max(1, Math.min(5, Math.round(raw)));
}

function getCardAccent(source: PlayableMapEntry['source'], stars: number): string {
  if (stars >= 5) return '#EC4899';
  if (stars >= 4) return '#F97316';
  if (stars >= 3) return '#FBBF24';
  if (source === 'imported') return '#0EA5E9';
  return '#22C55E';
}

function getGradeColor(grade: string): string {
  if (grade === 'S') return '#FBBF24';
  if (grade === 'A') return '#4ADE80';
  if (grade === 'B') return '#38BDF8';
  if (grade === 'C') return '#C084FC';
  return '#F43F5E';
}

interface CustomChartViewProps {
  savedMaps: SavedChartItem[];
  savedAudioUrls: Record<string, { url: string; name: string }>;
  importedChart: ChartData | null;
  audioUrl: string | null;
  audioName: string | null;
  bestScores: Record<string, BestScoreRecord>;
  settings: SettingsState;
  onUpdateSettings: (patch: Partial<SettingsState>) => void;
  onLoadChart: (chart: ChartData) => void;
  onLoadAudio: (file: File) => void;
  onLoadAudioUrl: (url: string, name: string) => void;
  onImportMapToLibrary?: (
    chart: ChartData,
    audio: { url: string; name: string } | null
  ) => string;
  onClearAudio: () => void;
  onPlayMap: (chart: ChartData, audioUrl: string | null) => void;
  onEditMap: (chart: ChartData, audioUrl: string | null, audioLabel: string | null) => void;
  onNewProject: () => void;
  onDeleteSavedMap: (id: string) => void;
  onToast: (message: string, tone?: 'neutral' | 'success' | 'warning' | 'danger') => void;
}

export function CustomChartView({
  savedMaps,
  savedAudioUrls,
  importedChart,
  audioUrl,
  audioName,
  bestScores,
  settings,
  onUpdateSettings,
  onLoadChart,
  onLoadAudio,
  onLoadAudioUrl,
  onImportMapToLibrary,
  onClearAudio,
  onPlayMap,
  onEditMap,
  onNewProject,
  onDeleteSavedMap,
  onToast,
}: CustomChartViewProps) {
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('stars');

  const allMaps = useMemo<PlayableMapEntry[]>(() => {
    const entries: PlayableMapEntry[] = [];

    for (const saved of savedMaps) {
      const savedAudio = savedAudioUrls[saved.id];
      const dur =
        saved.chart.notes.length > 0
          ? saved.chart.notes[saved.chart.notes.length - 1].time + 1.2
          : 0;
      const stars = computeDifficultyStars(saved.chart, dur);
      const entrySource: PlayableMapEntry['source'] =
        saved.source === 'imported' ? 'imported' : 'saved';
      entries.push({
        id: `saved:${saved.id}`,
        source: entrySource,
        chart: saved.chart,
        audioUrl: savedAudio?.url ?? audioUrl,
        audioLabel: savedAudio?.name ?? saved.audioName ?? audioName,
        duration: dur,
        stars,
        accentHex: getCardAccent(entrySource, stars),
      });
    }

    if (importedChart && importedChart.notes.length > 0) {
      const dur = importedChart.notes[importedChart.notes.length - 1].time + 1.2;
      const stars = computeDifficultyStars(importedChart, dur);
      entries.push({
        id: 'imported:current',
        source: 'imported',
        chart: importedChart,
        audioUrl,
        audioLabel: audioName,
        duration: dur,
        stars,
        accentHex: getCardAccent('imported', stars),
      });
    }

    return entries;
  }, [audioName, audioUrl, importedChart, savedAudioUrls, savedMaps]);

  const filteredMaps = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? allMaps.filter(
          (m) =>
            m.chart.title.toLowerCase().includes(q) ||
            (m.chart.artist ?? '').toLowerCase().includes(q)
        )
      : [...allMaps];

    list.sort((a, b) => {
      if (sortBy === 'title') return a.chart.title.localeCompare(b.chart.title, 'fr');
      if (sortBy === 'notes') return b.chart.notes.length - a.chart.notes.length;
      if (sortBy === 'duration') return b.duration - a.duration;
      return b.stars - a.stars;
    });
    return list;
  }, [allMaps, query, sortBy]);

  const [selectedId, setSelectedId] = useState<string>(() => {
    if (savedMaps.length > 0) return `saved:${savedMaps[0].id}`;
    if (importedChart && importedChart.notes.length > 0) return 'imported:current';
    return '';
  });

  const selectedMap = useMemo<PlayableMapEntry | null>(
    () =>
      filteredMaps.find((m) => m.id === selectedId) ??
      allMaps.find((m) => m.id === selectedId) ??
      filteredMaps[0] ??
      allMaps[0] ??
      null,
    [allMaps, filteredMaps, selectedId]
  );

  const handleJsonFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = parseAndValidateChart(text);
      if (!parsed.ok) {
        onToast(parsed.error, 'danger');
        return;
      }
      let decodedAudio: { url: string; name: string } | null = null;
      let audioError = false;
      if (parsed.audio) {
        try {
          decodedAudio = await decodeEmbeddedAudio(parsed.audio);
        } catch {
          audioError = true;
        }
      }

      if (onImportMapToLibrary) {
        const savedId = onImportMapToLibrary(parsed.chart, decodedAudio);
        setSelectedId(`saved:${savedId}`);
      } else {
        onLoadChart(parsed.chart);
        if (decodedAudio) {
          onLoadAudioUrl(decodedAudio.url, decodedAudio.name);
        }
        setSelectedId('imported:current');
      }

      if (decodedAudio) {
        onToast(
          `Carte et musique importées : ${parsed.chart.notes.length} notes.`,
          'success'
        );
      } else if (audioError) {
        onToast(
          `Carte importée (${parsed.chart.notes.length} notes), audio illisible.`,
          'warning'
        );
      } else {
        onToast(`Carte importée : ${parsed.chart.notes.length} notes.`, 'success');
      }
    } catch {
      onToast('Impossible de lire ce fichier JSON.', 'danger');
    }
  };

  const handleExportEntry = async (entry: PlayableMapEntry) => {
    if (exportingId) return;
    setExportingId(entry.id);
    try {
      const hasAudio = await exportChartBundleDownload(
        entry.chart,
        entry.audioUrl,
        entry.audioLabel
      );
      onToast(
        hasAudio
          ? `Carte et musique exportées : ${entry.chart.title}`
          : `Carte exportée : ${entry.chart.title}`,
        'success'
      );
    } catch {
      onToast('Impossible d’exporter cette carte.', 'danger');
    } finally {
      setExportingId(null);
    }
  };

  const handlePickRandom = () => {
    if (allMaps.length <= 1) return;
    const pool = allMaps.filter((m) => m.id !== selectedMap?.id);
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    if (chosen) {
      setSelectedId(chosen.id);
    }
  };

  const selectedRecord = selectedMap
    ? bestScores[`chart:${selectedMap.chart.title.toLowerCase().trim()}`]
    : undefined;

  const renderStars = (stars: number, sizeClass = 'w-3 h-3') => {
    const fullCount = Math.max(1, Math.min(5, Math.round(stars)));
    return (
      <div className="inline-flex items-center gap-0.5" aria-label={`${fullCount} sur 5 étoiles`}>
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            className={`${sizeClass} ${i < fullCount ? 'fill-current' : 'opacity-25'}`}
            style={{
              color: i < fullCount ? '#FBBF24' : 'var(--text-secondary)',
            }}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="flex flex-col min-h-full">
      {/* Hidden file inputs */}
      <input
        ref={jsonInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleJsonFile(file);
          e.target.value = '';
        }}
      />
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

      {/* Top osu!-style selected map info banner */}
      {selectedMap && (
        <div
          className="px-4 sm:px-6 py-4 border-b shrink-0"
          style={{
            background: 'var(--glass-bg-strong)',
            borderColor: 'var(--glass-border-strong)',
            borderLeft: `4px solid ${selectedMap.accentHex}`,
          }}
        >
          <div className="max-w-6xl mx-auto flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2
                  className="font-display text-xl sm:text-2xl font-bold tracking-tight truncate"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {selectedMap.chart.title}
                </h2>
                <span
                  className="font-mono-tabular text-xs font-bold px-2 py-0.5 rounded-md"
                  style={{
                    background: `${selectedMap.accentHex}24`,
                    color: selectedMap.accentHex,
                  }}
                >
                  {selectedMap.stars} / 5★
                </span>
              </div>
              <div
                className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono-tabular"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span>
                  {selectedMap.chart.artist ||
                    (selectedMap.source === 'saved' ? 'Création locale' : 'Carte importée')}
                </span>
                <span>Durée {formatTimeShort(selectedMap.duration)}</span>
                <span>{selectedMap.chart.notes.length} notes</span>
                {selectedMap.chart.bpm && <span>{selectedMap.chart.bpm} BPM</span>}
                <span>Approche {selectedMap.chart.approachTime.toFixed(2)}s</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {renderStars(selectedMap.stars, 'w-3.5 h-3.5')}
            </div>
          </div>
        </div>
      )}

      {/* Main split osu! Song Select layout */}
      <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-6 items-start">
        {/* Left column: Record personnel + Controls */}
        <div className="space-y-4">
          {/* Personal Best / Grade card */}
          <div
            className="glass-panel rounded-2xl p-4 space-y-4"
            style={{ borderColor: 'var(--glass-border-strong)' }}
          >
            <div className="flex items-center justify-between">
              <span
                className="font-display text-xs font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-secondary)' }}
              >
                Record personnel
              </span>
              <span
                className="font-mono-tabular text-[11px]"
                style={{ color: 'var(--text-muted)' }}
              >
                {selectedMap?.audioUrl ? 'Audio inclus' : 'Sans audio'}
              </span>
            </div>

            {selectedRecord ? (
              <div className="flex items-center gap-4">
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center font-display text-4xl font-extrabold shrink-0"
                  style={{
                    background: `${getGradeColor(selectedRecord.grade)}20`,
                    border: `2px solid ${getGradeColor(selectedRecord.grade)}`,
                    color: getGradeColor(selectedRecord.grade),
                    boxShadow: `0 0 24px ${getGradeColor(selectedRecord.grade)}30`,
                  }}
                >
                  {selectedRecord.grade}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div
                    className="font-mono-tabular text-xl font-bold truncate"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {selectedRecord.score.toLocaleString('fr-FR')}
                  </div>
                  <div
                    className="font-mono-tabular text-xs flex flex-wrap items-center gap-x-3 gap-y-0.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <span>{selectedRecord.accuracy.toFixed(1)}%</span>
                    <span>Combo {selectedRecord.maxCombo}×</span>
                  </div>
                </div>
              </div>
            ) : (
              <div
                className="py-5 text-center rounded-xl border border-dashed text-xs"
                style={{
                  borderColor: 'var(--glass-border-strong)',
                  color: 'var(--text-secondary)',
                }}
              >
                Aucun record sur cette carte pour le moment.
              </div>
            )}
          </div>

          {/* Keyboard layout switcher */}
          <div className="glass-panel rounded-2xl p-4 flex items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-secondary)' }}>
              Clavier
            </span>
            <div
              className="p-1 rounded-xl border inline-flex items-center gap-1"
              style={{
                background: 'var(--glass-bg-subtle)',
                borderColor: 'var(--glass-border)',
              }}
              role="radiogroup"
              aria-label="Disposition clavier"
            >
              {(['azerty', 'qwerty'] as KeyboardLayout[]).map((layout) => {
                const active = settings.keyboardLayout === layout;
                return (
                  <button
                    key={layout}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onUpdateSettings({ keyboardLayout: layout })}
                    className="px-3.5 py-1.5 rounded-lg font-mono-tabular text-xs font-bold uppercase whitespace-nowrap cursor-pointer transition-colors"
                    style={{
                      background: active ? 'var(--accent-solid)' : 'transparent',
                      color: active ? '#FFFFFF' : 'var(--text-secondary)',
                    }}
                  >
                    {layout}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Audio override & JSON import */}
          <div className="glass-panel rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-secondary)' }}>
                  Piste audio
                </div>
                <div
                  className="text-xs font-mono-tabular truncate mt-0.5"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {audioName ?? selectedMap?.audioLabel ?? 'Aucune piste externe'}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => audioInputRef.current?.click()}
                  className="glass-chip-btn px-3 h-8 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Music className="w-3.5 h-3.5" />
                  {audioName ? 'Changer' : 'Charger'}
                </button>
                {audioName && (
                  <button
                    type="button"
                    onClick={onClearAudio}
                    className="glass-chip-btn w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                    style={{ color: 'var(--danger)' }}
                    aria-label="Retirer la piste audio"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right column: osu! cascading song cards with search & sort */}
        <div className="space-y-4 min-w-0">
          {/* Library summary + Import shortcut */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <span
              className="font-mono-tabular text-xs"
              style={{ color: 'var(--text-secondary)' }}
            >
              {allMaps.length} {allMaps.length > 1 ? 'cartes' : 'carte'} dans la bibliothèque
            </span>

            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="glass-chip-btn px-3 h-8 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              style={{ borderColor: 'var(--accent-border)', color: 'var(--accent)' }}
            >
              <FileJson className="w-3.5 h-3.5" />
              Importer un JSON
            </button>
          </div>

          {/* Search + Sort bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="relative flex-1 min-w-[180px]">
              <Search
                className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--text-secondary)' }}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher une carte…"
                className="w-full h-9 pl-9 pr-3 rounded-xl border text-xs focus:outline-none"
                style={{
                  background: 'var(--glass-bg)',
                  borderColor: 'var(--glass-border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
            </label>

            <div
              className="p-1 rounded-xl border inline-flex items-center gap-1 shrink-0"
              style={{
                background: 'var(--glass-bg)',
                borderColor: 'var(--glass-border)',
              }}
              role="radiogroup"
              aria-label="Trier les cartes"
            >
              {(
                [
                  { id: 'stars', label: 'Étoiles' },
                  { id: 'title', label: 'Titre' },
                  { id: 'notes', label: 'Notes' },
                  { id: 'duration', label: 'Durée' },
                ] as Array<{ id: SortKey; label: string }>
              ).map(({ id, label }) => {
                const active = sortBy === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSortBy(id)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold uppercase tracking-wide whitespace-nowrap cursor-pointer transition-colors"
                    style={{
                      background: active ? 'var(--accent-solid)' : 'transparent',
                      color: active ? '#FFFFFF' : 'var(--text-secondary)',
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cascading osu! song cards */}
          <div className="space-y-2.5 pr-1 overflow-x-hidden">
            {filteredMaps.length === 0 ? (
              <div
                className="py-12 px-5 text-center rounded-2xl border border-dashed text-sm space-y-4"
                style={{
                  borderColor: 'var(--glass-border-strong)',
                  color: 'var(--text-secondary)',
                }}
              >
                <p>
                  {!query.trim()
                    ? 'Aucune carte disponible pour le moment. Importez un fichier JSON ou créez une carte dans l’éditeur.'
                    : `Aucune carte ne correspond à « ${query} ».`}
                </p>
                {!query.trim() && (
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => jsonInputRef.current?.click()}
                      className="gd-bevel-btn px-4 h-10 rounded-xl text-xs font-bold uppercase tracking-wide text-white inline-flex items-center gap-1.5 cursor-pointer"
                      style={{ background: 'var(--accent-solid)' }}
                    >
                      <FileJson className="w-3.5 h-3.5" />
                      Importer un JSON
                    </button>
                    <button
                      type="button"
                      onClick={onNewProject}
                      className="glass-chip-btn px-4 h-10 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FilePlus2 className="w-3.5 h-3.5" />
                      Nouveau projet
                    </button>
                  </div>
                )}
              </div>
            ) : (
              filteredMaps.map((entry) => {
                const isSelected = selectedMap?.id === entry.id;
                const rec = bestScores[`chart:${entry.chart.title.toLowerCase().trim()}`];
                const sourceLabel =
                  entry.chart.artist ||
                  (entry.source === 'saved' ? 'Enregistrée' : 'Importée');

                return (
                  <div
                    key={entry.id}
                    onClick={() => setSelectedId(entry.id)}
                    className={`osu-song-card relative rounded-xl border p-3.5 sm:p-4 flex items-center justify-between gap-3 cursor-pointer overflow-hidden ${
                      isSelected
                        ? 'lg:translate-x-0'
                        : 'lg:translate-x-6 hover:lg:translate-x-2'
                    }`}
                    style={{
                      background: isSelected
                        ? `linear-gradient(105deg, ${entry.accentHex}2A 0%, var(--glass-bg-strong) 58%)`
                        : `linear-gradient(105deg, ${entry.accentHex}16 0%, var(--glass-bg) 52%)`,
                      borderColor: isSelected ? entry.accentHex : 'var(--glass-border)',
                      borderLeftWidth: isSelected ? 6 : 4,
                      borderLeftColor: entry.accentHex,
                      boxShadow: isSelected
                        ? `0 12px 30px ${entry.accentHex}2B`
                        : 'none',
                    }}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="font-display text-sm sm:text-base font-bold truncate"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {entry.chart.title}
                        </span>
                        {rec && (
                          <span
                            className="font-display text-xs font-extrabold px-1.5 py-0.5 rounded shrink-0"
                            style={{
                              background: `${getGradeColor(rec.grade)}25`,
                              color: getGradeColor(rec.grade),
                            }}
                          >
                            {rec.grade}
                          </span>
                        )}
                      </div>

                      <div
                        className="text-xs font-mono-tabular truncate"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {sourceLabel} · {formatTimeShort(entry.duration)} · {entry.chart.notes.length}{' '}
                        notes
                        {entry.audioUrl ? ' · audio' : ''}
                      </div>

                      <div className="pt-0.5 flex items-center gap-2">
                        {renderStars(entry.stars, 'w-2.5 h-2.5')}
                        <span
                          className="font-mono-tabular text-[11px] font-semibold"
                          style={{ color: entry.accentHex }}
                        >
                          {entry.stars}/5
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={exportingId === entry.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleExportEntry(entry);
                        }}
                        className="glass-chip-btn w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer disabled:opacity-45"
                        aria-label={`Exporter ${entry.chart.title}`}
                        title={
                          entry.audioUrl
                            ? 'Exporter la carte avec sa musique'
                            : 'Exporter la carte'
                        }
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditMap(entry.chart, entry.audioUrl, entry.audioLabel);
                        }}
                        className="glass-chip-btn w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                        aria-label={`Ouvrir ${entry.chart.title} dans l’éditeur`}
                        title="Éditer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      {entry.id.startsWith('saved:') && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteSavedMap(entry.id.replace('saved:', ''));
                          }}
                          className="glass-chip-btn w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                          style={{ color: 'var(--danger)' }}
                          aria-label={`Supprimer ${entry.chart.title}`}
                          title="Supprimer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Bottom osu!/GD arcade action strip with circular Play orb */}
      <div
        className="sticky bottom-0 z-10 px-4 sm:px-6 py-3 border-t shrink-0"
        style={{
          background: 'var(--glass-bg-strong)',
          borderColor: 'var(--glass-border-strong)',
          backdropFilter: 'blur(24px) saturate(160%)',
          WebkitBackdropFilter: 'blur(24px) saturate(160%)',
        }}
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handlePickRandom}
              disabled={allMaps.length <= 1}
              className="gd-bevel-btn px-3.5 h-10 rounded-xl text-xs font-bold uppercase tracking-wide flex items-center gap-1.5 cursor-pointer disabled:opacity-40 whitespace-nowrap"
              style={{
                background: 'var(--surface-active)',
                color: 'var(--text-primary)',
                border: '1px solid var(--glass-border-strong)',
              }}
            >
              <Shuffle className="w-3.5 h-3.5" />
              Aléatoire
            </button>

            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="gd-bevel-btn px-3.5 h-10 rounded-xl text-xs font-bold uppercase tracking-wide flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              style={{
                background: 'var(--surface-active)',
                color: 'var(--text-primary)',
                border: '1px solid var(--glass-border-strong)',
              }}
            >
              <FileJson className="w-3.5 h-3.5" />
              Importer
            </button>

            <button
              type="button"
              onClick={onNewProject}
              className="gd-bevel-btn px-3.5 h-10 rounded-xl text-xs font-bold uppercase tracking-wide flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              style={{
                background: 'var(--accent-soft)',
                color: 'var(--accent)',
                border: '1px solid var(--accent-border)',
              }}
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              Nouveau projet
            </button>
          </div>

          {/* Iconic osu!-inspired circular play orb */}
          <button
            type="button"
            disabled={!selectedMap}
            onClick={() => selectedMap && onPlayMap(selectedMap.chart, selectedMap.audioUrl)}
            className="osu-play-orb -my-2 w-20 h-20 rounded-full text-white flex flex-col items-center justify-center gap-0.5 shrink-0 cursor-pointer disabled:opacity-40"
            style={{
              background: 'linear-gradient(145deg, #4ADE80 0%, #16A34A 65%, #15803D 100%)',
            }}
            aria-label={selectedMap ? `Jouer ${selectedMap.chart.title}` : 'Jouer'}
          >
            <Play className="w-6 h-6 fill-current ml-0.5" />
            <span className="font-display text-[11px] font-extrabold uppercase tracking-wider">
              Jouer
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
