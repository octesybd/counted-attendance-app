import React from 'react';

interface CountedLogoProps {
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
}

export const CountedLogo: React.FC<CountedLogoProps> = ({
  size = 34,
  showWordmark = true,
  subtitle = 'Every One. Every hour.',
}) => {
  return (
    <div className="inline-flex items-center gap-3 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="44"
          height="44"
          rx="12"
          className="fill-zinc-950 dark:fill-zinc-900 stroke-zinc-800 dark:stroke-zinc-700"
          strokeWidth="1.5"
        />
        {/* Segmented outer 24h precision arc */}
        <path
          d="M24 10C16.268 10 10 16.268 10 24C10 31.732 16.268 38 24 38C29.45 38 34.17 34.885 36.48 30.33"
          stroke="#14B8A6"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Active hour wedge */}
        <path
          d="M24 10C29.74 10 34.67 13.45 36.84 18.39"
          stroke="#F59E0B"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Hour & minute precision hands */}
        <path
          d="M24 16.5V24L29.5 27.2"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Center pivot */}
        <circle cx="24" cy="24" r="2.4" fill="#14B8A6" />
      </svg>

      {showWordmark && (
        <div className="leading-none">
          <div className="font-display text-lg font-bold tracking-tight text-zinc-950 dark:text-white">
            Counted
          </div>
          {subtitle && (
            <div className="mt-0.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
