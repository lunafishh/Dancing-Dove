import type { WallpaperInfo } from '../types/game';

interface AmbientBackgroundProps {
  wallpaper: WallpaperInfo | null;
  wallpaperOpacity: number;
  wallpaperBlur: number;
}

export function AmbientBackground({
  wallpaper,
  wallpaperOpacity,
  wallpaperBlur,
}: AmbientBackgroundProps) {
  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
      style={{ backgroundColor: 'var(--bg-app)' }}
    >
      {/* Slowly drifting blurred orbs (GPU translate3d) */}
      <div className="ambient-orb ambient-orb-1" />
      <div className="ambient-orb ambient-orb-2" />
      <div className="ambient-orb ambient-orb-3" />

      {/* Subtle Geometry Dash inspired geometric grid */}
      <div className="absolute inset-0 gd-grid-bg" />

      {/* Optional custom wallpaper stored in IndexedDB */}
      {wallpaper && (
        <div
          className="absolute inset-0 transition-opacity duration-200"
          style={{ opacity: wallpaperOpacity }}
        >
          <img
            src={wallpaper.url}
            alt=""
            className="w-full h-full object-cover"
            style={{
              filter: wallpaperBlur > 0 ? `blur(${wallpaperBlur}px)` : undefined,
              transform: wallpaperBlur > 0 ? 'scale(1.06)' : undefined,
            }}
          />
        </div>
      )}

      {/* Adaptive readability veil */}
      <div
        className="absolute inset-0"
        style={{
          background: wallpaper
            ? 'var(--veil-bg)'
            : 'transparent',
        }}
      />
    </div>
  );
}
