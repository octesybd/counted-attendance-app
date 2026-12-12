import React, { useId } from "react";

interface CountedLogoProps {
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
}

export const CountedLogo: React.FC<CountedLogoProps> = ({
  size = 34,
  showWordmark = true,
  subtitle = "Every One. Every hour.",
}) => {
  const uid = useId().replace(/:/g, "");
  const caseGradId = `counted-case-${uid}`;
  const rimGradId = `counted-rim-${uid}`;
  const tealGradId = `counted-teal-${uid}`;
  const amberGradId = `counted-amber-${uid}`;

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient
            id={caseGradId}
            x1="6"
            y1="4"
            x2="58"
            y2="60"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#18181B" />
            <stop offset="100%" stopColor="#09090B" />
          </linearGradient>
          <linearGradient
            id={rimGradId}
            x1="6"
            y1="4"
            x2="58"
            y2="60"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#3F3F46" />
            <stop offset="50%" stopColor="#27272A" />
            <stop offset="100%" stopColor="#18181B" />
          </linearGradient>
          <linearGradient
            id={tealGradId}
            x1="14"
            y1="14"
            x2="48"
            y2="50"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#2DD4BF" />
            <stop offset="55%" stopColor="#14B8A6" />
            <stop offset="100%" stopColor="#0D9488" />
          </linearGradient>
          <linearGradient
            id={amberGradId}
            x1="34"
            y1="12"
            x2="52"
            y2="28"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </defs>

        {/* Faceted Obsidian Housing */}
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="16"
          fill={`url(#${caseGradId})`}
          stroke={`url(#${rimGradId})`}
          strokeWidth="1.75"
        />

        {/* Subtle Inner Chapter Bezel */}
        <circle
          cx="32"
          cy="32"
          r="23.5"
          stroke="#27272A"
          strokeWidth="1"
          strokeDasharray="1.5 4.2"
        />

        {/* Cardinal Notch Markers (12 / 3 / 6 / 9) */}
        <line
          x1="32"
          y1="7.5"
          x2="32"
          y2="10.5"
          stroke="#52525B"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="56.5"
          y1="32"
          x2="53.5"
          y2="32"
          stroke="#52525B"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="32"
          y1="56.5"
          x2="32"
          y2="53.5"
          stroke="#52525B"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="7.5"
          y1="32"
          x2="10.5"
          y2="32"
          stroke="#52525B"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Signature Sculpted C-Aperture Shift Arc */}
        <path
          d="M32 14C22.059 14 14 22.059 14 32C14 41.941 22.059 50 32 50C38.88 50 44.86 46.14 47.9 40.46"
          stroke={`url(#${tealGradId})`}
          strokeWidth="4.6"
          strokeLinecap="round"
        />

        {/* Golden Amber Peak Shift Wedge */}
        <path
          d="M37.4 14.82C42.98 16.58 47.42 21.02 49.18 26.6"
          stroke={`url(#${amberGradId})`}
          strokeWidth="4.6"
          strokeLinecap="round"
        />

        {/* Tapered Chronograph Hands (12:04 Precision Mark) */}
        <path
          d="M32 19.5V32L39.6 36.4"
          stroke="#FFFFFF"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Counterpoise Second Tail */}
        <line
          x1="32"
          y1="32"
          x2="27.2"
          y2="34.8"
          stroke="#F59E0B"
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        {/* Faceted Center Arbor Jewel */}
        <circle cx="32" cy="32" r="3.4" fill="#14B8A6" />
        <circle cx="32" cy="32" r="1.2" fill="#09090B" />
      </svg>

      {showWordmark && (
        <div className="leading-none">
          <div className="font-display text-lg font-bold tracking-tight text-zinc-950 dark:text-white flex items-baseline gap-0.5">
            <span>Counted</span>
            <span
              className="inline-block w-1.5 h-1.5 rounded-full bg-teal-600 dark:bg-teal-400"
              aria-hidden="true"
            />
          </div>
          {subtitle && (
            <div className="mt-0.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400 truncate max-w-[165px]">
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
