import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import type { LanguageCode } from '../types';

interface CountedLoaderProps {
  lang?: LanguageCode;
  onComplete: () => void;
}

const BRAND_LETTERS = ['C', 'o', 'u', 'n', 't', 'e', 'd'];

export const CountedLoader: React.FC<CountedLoaderProps> = ({ lang = 'en', onComplete }) => {
  const [hoursCounted, setHoursCounted] = useState(0);
  const [stage, setStage] = useState<'sweeping' | 'locked' | 'exiting'>('sweeping');

  const prefersReducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) {
      setHoursCounted(24);
      setStage('locked');
      const exitTimer = window.setTimeout(() => setStage('exiting'), 300);
      const doneTimer = window.setTimeout(() => onComplete(), 550);
      return () => {
        window.clearTimeout(exitTimer);
        window.clearTimeout(doneTimer);
      };
    }

    const startTime = performance.now();
    const sweepDuration = 1350;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / sweepDuration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setHoursCounted(Math.min(24, Math.round(eased * 24)));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    const lockTimer = window.setTimeout(() => {
      setHoursCounted(24);
      setStage('locked');
    }, 1360);

    const exitTimer = window.setTimeout(() => {
      setStage('exiting');
    }, 2050);

    const completeTimer = window.setTimeout(() => {
      onComplete();
    }, 2480);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(lockTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(completeTimer);
    };
  }, [onComplete, prefersReducedMotion]);

  const ticks = useMemo(() => Array.from({ length: 24 }, (_, idx) => idx), []);
  const activeTickLimit = hoursCounted;

  const tagline = lang === 'bn' ? 'প্রতিটি মানুষ। প্রতিটি ঘণ্টা।' : 'Every One. Every hour.';
  const statusLabel =
    stage === 'sweeping'
      ? lang === 'bn'
        ? 'কর্মঘণ্টা গণনা চলছে'
        : 'Synchronizing shifts'
      : lang === 'bn'
        ? 'সবকিছু প্রস্তুত'
        : 'Workspace calibrated';

  return (
    <motion.div
      role="status"
      aria-live="polite"
      aria-label="Loading Counted"
      initial={{ opacity: 1 }}
      animate={
        stage === 'exiting'
          ? { opacity: 0, scale: 1.03, y: -18 }
          : { opacity: 1, scale: 1, y: 0 }
      }
      exit={{ opacity: 0, scale: 1.03, y: -18 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-zinc-950 text-white select-none overflow-hidden px-6"
    >
      {/* Architectural Hairline Concentric Coordinate Rings */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <motion.div
          initial={{ scale: 0.82, opacity: 0 }}
          animate={{ scale: 1, opacity: 0.35 }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
          className="w-[440px] h-[440px] rounded-full border border-zinc-800/80"
        />
        <motion.div
          initial={{ scale: 0.75, opacity: 0 }}
          animate={{ scale: 1, opacity: 0.2 }}
          transition={{ duration: 1.35, ease: [0.16, 1, 0.3, 1] }}
          className="absolute w-[620px] h-[620px] rounded-full border border-zinc-800/60"
        />
      </div>

      {/* Central Horological Instrument & Morphing Logo */}
      <div className="relative flex flex-col items-center">
        <motion.div
          initial={{ scale: 0.88, opacity: 0 }}
          animate={{
            scale: stage === 'locked' || stage === 'exiting' ? 1 : 0.96,
            opacity: 1,
          }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-44 h-44 flex items-center justify-center"
        >
          <svg
            viewBox="0 0 180 180"
            className="w-full h-full overflow-visible"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            {/* Outer rounded housing morphing cleanly into the Counted badge */}
            <motion.rect
              x="22"
              y="22"
              width="136"
              height="136"
              rx="36"
              className="fill-zinc-900 stroke-zinc-800"
              strokeWidth="2"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: '90px 90px' }}
            />

            {/* 24-Hour Precision Tick Ring lighting up sequentially */}
            {ticks.map((tickIdx) => {
              const angle = tickIdx * 15 - 90;
              const rad = (angle * Math.PI) / 180;
              const isQuarter = tickIdx % 6 === 0;
              const r1 = isQuarter ? 54 : 57;
              const r2 = 62;
              const x1 = 90 + Math.cos(rad) * r1;
              const y1 = 90 + Math.sin(rad) * r1;
              const x2 = 90 + Math.cos(rad) * r2;
              const y2 = 90 + Math.sin(rad) * r2;
              const lit = tickIdx < activeTickLimit;
              return (
                <line
                  key={tickIdx}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={lit ? (tickIdx < 6 ? '#F59E0B' : '#14B8A6') : '#27272A'}
                  strokeWidth={isQuarter ? 2.4 : 1.5}
                  strokeLinecap="round"
                  style={{ transition: 'stroke 120ms ease-out' }}
                />
              );
            })}

            {/* Segmented Teal 24h Arc Sweep */}
            <motion.path
              d="M90 42 C63.49 42 42 63.49 42 90 C42 116.51 63.49 138 90 138 C108.67 138 124.85 127.34 132.78 111.77"
              stroke="#14B8A6"
              strokeWidth="6.5"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0.4 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
            />

            {/* Active Amber Hour Wedge */}
            <motion.path
              d="M90 42 C109.68 42 126.58 53.83 134.02 70.77"
              stroke="#F59E0B"
              strokeWidth="6.5"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0.3 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.65, ease: [0.22, 1, 0.36, 1] }}
            />

            {/* Rotating Minute / Sweep Hand (completes 2 full sweeps & locks at 120 deg like Counted mark) */}
            <motion.g
              style={{ transformOrigin: '90px 90px' }}
              initial={{ rotate: -240 }}
              animate={{ rotate: 120 }}
              transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <line
                x1="90"
                y1="90"
                x2="90"
                y2="68"
                stroke="#FFFFFF"
                strokeWidth="4.6"
                strokeLinecap="round"
              />
            </motion.g>

            {/* Sweeping Hour Hand (locks vertically at 12 o'clock matching Counted emblem) */}
            <motion.g
              style={{ transformOrigin: '90px 90px' }}
              initial={{ rotate: -360 }}
              animate={{ rotate: 0 }}
              transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <line
                x1="90"
                y1="90"
                x2="90"
                y2="63"
                stroke="#FFFFFF"
                strokeWidth="4.8"
                strokeLinecap="round"
              />
            </motion.g>

            {/* High-Speed Second Hand (fades out cleanly once locked) */}
            <motion.g
              style={{ transformOrigin: '90px 90px' }}
              initial={{ rotate: 0, opacity: 0.9 }}
              animate={{ rotate: 720, opacity: stage === 'sweeping' ? 0.9 : 0 }}
              transition={{
                rotate: { duration: 1.35, ease: [0.25, 0.8, 0.25, 1] },
                opacity: { duration: 0.25 },
              }}
            >
              <line
                x1="90"
                y1="96"
                x2="90"
                y2="49"
                stroke="#F59E0B"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </motion.g>

            {/* Center Jewel Pivot */}
            <motion.circle
              cx="90"
              cy="90"
              r="5.5"
              fill="#14B8A6"
              initial={{ scale: 0.6 }}
              animate={{ scale: stage === 'locked' ? 1.15 : 1 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: '90px 90px' }}
            />
          </svg>
        </motion.div>

        {/* Letter-by-letter "Counted" Wordmark Reveal */}
        <div className="mt-5 flex items-baseline justify-center overflow-hidden">
          {BRAND_LETTERS.map((char, i) => (
            <motion.span
              key={char + i}
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{
                duration: 0.42,
                delay: 0.35 + i * 0.055,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white"
            >
              {char}
            </motion.span>
          ))}
        </div>

        {/* Tagline & Tabular 24h Counter Readout */}
        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.82, ease: [0.16, 1, 0.3, 1] }}
          className="mt-2 text-sm font-medium text-zinc-400 tracking-wide"
        >
          {tagline}
        </motion.p>

        {/* Synchronized Progress Hairline + Numeric Readout */}
        <div className="mt-7 w-56 space-y-2.5">
          <div className="h-[2px] w-full bg-zinc-800 rounded-full overflow-hidden">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 1.45, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: '0% 50%' }}
              className="h-full w-full bg-gradient-to-r from-teal-500 via-teal-400 to-amber-400"
            />
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-zinc-400">
            <span>{statusLabel}</span>
            <span className="text-teal-400 font-semibold">
              {String(hoursCounted).padStart(2, '0')}h / 24h
            </span>
          </div>
        </div>
      </div>

      {/* Subtle Bottom Branding & Immediate Skip Control */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4, duration: 0.4 }}
        className="absolute bottom-7 inset-x-0 px-8 flex items-center justify-between max-w-4xl mx-auto text-xs text-zinc-500"
      >
        <span>Powered by Octesy</span>
        <button
          type="button"
          onClick={() => {
            setStage('exiting');
            window.setTimeout(onComplete, 260);
          }}
          className="px-3 py-1 rounded-md border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700 transition-colors"
        >
          {lang === 'bn' ? 'এগিয়ে যান' : 'Enter workspace'}
        </button>
      </motion.div>
    </motion.div>
  );
};
