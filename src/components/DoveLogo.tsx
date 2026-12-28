interface DoveLogoProps {
  className?: string;
}

export function DoveLogo({ className = 'w-28 h-28' }: DoveLogoProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="dd-dove-grad" x1="20" y1="22" x2="98" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="52%" stopColor="#A7F3D0" />
          <stop offset="100%" stopColor="#22C55E" />
        </linearGradient>
        <linearGradient id="dd-ring-grad" x1="12" y1="12" x2="108" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4ADE80" stopOpacity="0.85" />
          <stop offset="50%" stopColor="#22D3EE" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#22C55E" stopOpacity="0.1" />
        </linearGradient>
        <radialGradient id="dd-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#22C55E" stopOpacity="0.28" />
          <stop offset="58%" stopColor="#06B6D4" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#090C12" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft luminous halo */}
      <circle cx="60" cy="60" r="56" fill="url(#dd-halo)" />

      {/* Outer rhythm approach ring with subtle crosshair ticks */}
      <circle
        cx="60"
        cy="60"
        r="46"
        stroke="url(#dd-ring-grad)"
        strokeWidth="1.5"
        strokeDasharray="18 8 4 8"
      />
      <circle
        cx="60"
        cy="60"
        r="37"
        stroke="#F8FAFC"
        strokeOpacity="0.16"
        strokeWidth="1"
      />

      {/* Minimalist stylized dove silhouette in clean lines + white-emerald gradient */}
      <path
        d="M32 69C43 66 51 58 55 46C57 40 62 35 69 34C73 33.4 76.5 34.8 79 37.5L88 35.5L82.2 42.6C82.4 48.2 80 55 75.5 60.5C70 67.2 61.5 72.2 51.5 74.2C45 75.5 38.4 75 32 73L32 69Z"
        fill="url(#dd-dove-grad)"
        fillOpacity="0.16"
        stroke="url(#dd-dove-grad)"
        strokeWidth="2.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* Sweeping upper wing line */}
      <path
        d="M54 50C47 36 36 27 25 25C29 36 35 45 45 53"
        fill="url(#dd-dove-grad)"
        fillOpacity="0.22"
        stroke="url(#dd-dove-grad)"
        strokeWidth="2.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* Secondary wing feather stroke */}
      <path
        d="M59 54C55 43 48 36 39 33"
        stroke="#FFFFFF"
        strokeOpacity="0.65"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Tail grace curve */}
      <path
        d="M32 71L20 79L34 78L27 88L43 76"
        stroke="url(#dd-dove-grad)"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* Subtle bright eye / beat spark */}
      <circle cx="72" cy="40.5" r="2" fill="#FFFFFF" />
    </svg>
  );
}
