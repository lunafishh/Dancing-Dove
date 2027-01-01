import {
  LayoutGrid,
  Play,
  Settings,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import { audioEngine } from '../lib/audio';
import { LANGUAGE_OPTIONS, tFor } from '../lib/i18n';
import type { Language, ThemeMode } from '../types/game';
import { DoveLogo } from './DoveLogo';

interface MainMenuViewProps {
  onOpenPlaySelect: () => void;
  onOpenQuickPlay: () => void;
  onOpenEditor: () => void;
  onOpenSettings: () => void;
  sfxEnabled: boolean;
  sfxVolume: number;
  onToggleSfx: () => void;
  language: Language;
  onChangeLanguage: (language: Language) => void;
  theme: ThemeMode;
  active: boolean;
}

interface MenuParticle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  cyan: boolean;
}

export function MainMenuView({
  onOpenPlaySelect,
  onOpenQuickPlay,
  onOpenEditor,
  onOpenSettings,
  sfxEnabled,
  sfxVolume,
  onToggleSfx,
  language,
  onChangeLanguage,
  theme,
  active,
}: MainMenuViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const t = tFor(language);

  // Enter key opens the map choice screen immediately from the title screen
  useEffect(() => {
    if (!active) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'BUTTON' ||
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      e.preventDefault();
      if (sfxEnabled) audioEngine.playMenuSelect(sfxVolume);
      onOpenPlaySelect();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [active, onOpenPlaySelect, sfxEnabled, sfxVolume]);

  // Subtle rhythm-reactive geometric reticle rings & floating dust particles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const particles: MenuParticle[] = Array.from({ length: 34 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.1 + Math.random() * 2.1,
      vx: (Math.random() - 0.5) * 0.008,
      vy: -0.006 - Math.random() * 0.012,
      alpha: 0.14 + Math.random() * 0.32,
      cyan: i % 3 === 0,
    }));

    const drawFrame = (sec: number, dt: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w === 0 || h === 0) return;

      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const isDark = themeRef.current === 'dark';
      const cx = w / 2;
      const cy = h * 0.42;
      const baseUnit = Math.min(w, h);
      const beatPeriod = 60 / 117; // Calm pulse synced to Stratosphere BPM
      const beatPhase = (sec % beatPeriod) / beatPeriod;

      // Soft concentric target / wave rings radiating gently from the emblem
      const ringCount = 3;
      for (let i = 0; i < ringCount; i++) {
        const phase = ((sec / (beatPeriod * 3)) + i / ringCount) % 1;
        const radius = baseUnit * (0.14 + phase * 0.44);
        const alpha = (1 - phase) * (isDark ? 0.16 : 0.11);
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle =
          i === 1
            ? isDark
              ? `rgba(34, 211, 238, ${alpha * 0.78})`
              : `rgba(8, 145, 178, ${alpha * 0.7})`
            : isDark
              ? `rgba(74, 222, 128, ${alpha})`
              : `rgba(21, 128, 61, ${alpha})`;
        ctx.lineWidth = i === 0 ? 1.5 : 1;
        ctx.stroke();
      }

      // Subtle rhythm reticle crosshairs in corners of focal arena
      const tickR = baseUnit * (0.28 + Math.sin(beatPhase * Math.PI) * 0.008);
      ctx.strokeStyle = isDark ? 'rgba(248, 250, 252, 0.07)' : 'rgba(15, 23, 42, 0.07)';
      ctx.lineWidth = 1;
      for (let a = 0; a < 4; a++) {
        const ang = (a * Math.PI) / 2 + Math.PI / 4;
        const x1 = cx + Math.cos(ang) * (tickR - 10);
        const y1 = cy + Math.sin(ang) * (tickR - 10);
        const x2 = cx + Math.cos(ang) * (tickR + 10);
        const y2 = cy + Math.sin(ang) * (tickR + 10);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // Light floating particles
      for (const p of particles) {
        if (!prefersReduced) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.y < -0.04) {
            p.y = 1.04;
            p.x = Math.random();
          }
          if (p.x < -0.04) p.x = 1.04;
          if (p.x > 1.04) p.x = -0.04;
        }

        const px = p.x * w;
        const py = p.y * h;
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.cyan
          ? isDark
            ? `rgba(34, 211, 238, ${p.alpha})`
            : `rgba(8, 145, 178, ${p.alpha * 0.65})`
          : isDark
            ? `rgba(74, 222, 128, ${p.alpha})`
            : `rgba(21, 128, 61, ${p.alpha * 0.65})`;
        ctx.fill();
      }
    };

    if (prefersReduced) {
      drawFrame(0.35, 0);
      return undefined;
    }

    let rafId = 0;
    let lastTs = performance.now();
    const startTs = lastTs;

    const tick = (ts: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      drawFrame((ts - startTs) / 1000, dt);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleHover = () => {
    if (sfxEnabled) audioEngine.playMenuHover(sfxVolume);
  };

  const handleSelect = (fn: () => void) => {
    audioEngine.unlock();
    if (sfxEnabled) audioEngine.playMenuSelect(sfxVolume);
    fn();
  };

  return (
    <div className="relative h-full w-full overflow-hidden flex flex-col justify-between anim-fade-in">
      {/* Live rhythmic backdrop canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      />

      {/* Top safe spacer */}
      <div className="relative z-10 pt-safe h-10 shrink-0" />

      {/* Center hero & primary video-game menu */}
      <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center px-5 py-2">
        <div className="w-full max-w-sm flex flex-col items-center text-center">
          {/* Custom stylized SVG logo */}
          <div className="anim-dove-float mb-2">
            <DoveLogo className="w-24 h-24 sm:w-28 sm:h-28 drop-shadow-[0_12px_28px_rgba(34,197,94,0.28)]" />
          </div>

          <h1
            className="font-display text-3xl sm:text-5xl font-extrabold tracking-[0.14em] uppercase leading-none whitespace-nowrap"
            style={{ color: 'var(--text-primary)' }}
          >
            Dancing Dove
          </h1>
          <p
            className="mt-2.5 text-sm tracking-wide"
            style={{ color: 'var(--text-secondary)' }}
          >
            {t.menuSubtitle}
          </p>

          {/* Primary Menu Buttons */}
          <div className="mt-8 w-full flex flex-col gap-3">
            <button
              type="button"
              onMouseEnter={handleHover}
              onClick={() => handleSelect(onOpenPlaySelect)}
              className="menu-cta-primary w-full h-14 rounded-2xl text-white font-display text-base font-extrabold tracking-[0.12em] uppercase flex items-center justify-center gap-3 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-current" />
              {t.menuPlay}
            </button>

            <button
              type="button"
              onMouseEnter={handleHover}
              onClick={() => handleSelect(onOpenQuickPlay)}
              className="menu-cta-secondary w-full h-12 rounded-2xl font-display text-sm font-bold tracking-[0.08em] uppercase flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
            >
              <LayoutGrid className="w-4 h-4 opacity-80" style={{ color: 'var(--accent)' }} />
              {t.menuModesMaps}
            </button>

            <button
              type="button"
              onMouseEnter={handleHover}
              onClick={() => handleSelect(onOpenEditor)}
              className="menu-cta-secondary w-full h-12 rounded-2xl font-display text-sm font-bold tracking-[0.08em] uppercase flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="w-4 h-4 opacity-80" style={{ color: '#22D3EE' }} />
              {t.menuEditor}
            </button>

            <button
              type="button"
              onMouseEnter={handleHover}
              onClick={() => handleSelect(onOpenSettings)}
              className="menu-cta-secondary w-full h-11 rounded-2xl font-display text-xs font-semibold tracking-[0.1em] uppercase flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap opacity-90"
            >
              <Settings className="w-4 h-4 opacity-75" />
              {t.menuSettings}
            </button>
          </div>
        </div>
      </main>

      {/* Bottom subtle shortcuts, quick language switcher & sound toggle */}
      <footer className="relative z-10 pb-safe px-5 py-4 shrink-0">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div
            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]"
            style={{ color: 'var(--text-muted)' }}
          >
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <kbd className="font-mono-tabular px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-[10px]">
                {t.menuKeyEnter}
              </kbd>
              <span>{t.menuHintPlay}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <kbd className="font-mono-tabular px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-[10px]">
                A–Z
              </kbd>
              <span>{t.menuHintNotes}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <kbd className="font-mono-tabular px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-[10px]">
                {t.menuKeyHoldEnter}
              </kbd>
              <span>{t.menuHintHold}</span>
            </span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap">
              <kbd className="font-mono-tabular px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-[10px]">
                {t.menuKeyEscape}
              </kbd>
              <span>{t.menuHintPause}</span>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="p-0.5 rounded-xl border inline-flex items-center gap-0.5"
              style={{
                background: 'var(--glass-bg-subtle)',
                borderColor: 'var(--glass-border)',
              }}
              role="radiogroup"
              aria-label={t.languageLabel}
            >
              {LANGUAGE_OPTIONS.map((opt) => {
                const isSelected = language === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    title={opt.label}
                    onClick={() => onChangeLanguage(opt.id)}
                    className="px-2 h-8 rounded-lg font-mono-tabular text-[11px] font-semibold cursor-pointer transition-colors"
                    style={{
                      background: isSelected ? 'var(--accent-solid)' : 'transparent',
                      color: isSelected ? '#FFFFFF' : 'var(--text-secondary)',
                    }}
                  >
                    {opt.short}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                audioEngine.unlock();
                onToggleSfx();
              }}
              className="glass-chip-btn w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer shrink-0"
              aria-label={sfxEnabled ? t.muteSfx : t.unmuteSfx}
              title={sfxEnabled ? t.soundOnTitle : t.soundOffTitle}
            >
              {sfxEnabled ? (
                <Volume2 className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              ) : (
                <VolumeX className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
              )}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
