import React, { useEffect, useId, useMemo, useState } from "react";
import { motion } from "motion/react";
import type { LanguageCode } from "../types";

interface CountedLoaderProps {
  lang?: LanguageCode;
  companyName?: string;
  companyLogoDataUrl?: string;
  onComplete: () => void;
}

const BRAND_LETTERS = ["C", "o", "u", "n", "t", "e", "d"];

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
function toLocaleDigits(input: string, lang: LanguageCode): string {
  if (lang !== "bn") return input;
  return input.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export const CountedLoader: React.FC<CountedLoaderProps> = ({
  lang = "en",
  companyName,
  companyLogoDataUrl,
  onComplete,
}) => {
  const [progressPct, setProgressPct] = useState(0);
  const [stage, setStage] = useState<"sweeping" | "locked" | "exiting">(
    "sweeping",
  );
  const uid = useId().replace(/:/g, "");
  const tealGradId = `loader-teal-${uid}`;
  const amberGradId = `loader-amber-${uid}`;
  const caseGradId = `loader-case-${uid}`;

  const prefersReducedMotion = useMemo(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    )
      return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) {
      setProgressPct(100);
      setStage("locked");
      const exitTimer = window.setTimeout(() => setStage("exiting"), 260);
      const doneTimer = window.setTimeout(() => onComplete(), 500);
      return () => {
        window.clearTimeout(exitTimer);
        window.clearTimeout(doneTimer);
      };
    }

    const startTime = performance.now();
    const sweepDuration = 1520;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const linear = Math.min(1, elapsed / sweepDuration);
      const eased = 1 - Math.pow(1 - linear, 3);
      setProgressPct(Math.min(100, Math.round(eased * 100)));
      if (linear < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    const lockTimer = window.setTimeout(() => {
      setProgressPct(100);
      setStage("locked");
    }, 1540);

    const exitTimer = window.setTimeout(() => {
      setStage("exiting");
    }, 2240);

    const completeTimer = window.setTimeout(() => {
      onComplete();
    }, 2700);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(lockTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(completeTimer);
    };
  }, [onComplete, prefersReducedMotion]);

  const bezelTicks = useMemo(
    () => Array.from({ length: 60 }, (_, idx) => idx),
    [],
  );
  const activeBezelLimit = Math.round((progressPct / 100) * 60);

  const totalMinutes = Math.round((progressPct / 100) * 24 * 60);
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  const formattedClock = toLocaleDigits(
    `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`,
    lang,
  );
  const formattedPct = toLocaleDigits(
    String(progressPct).padStart(3, "0"),
    lang,
  );

  const tagline =
    lang === "bn" ? "প্রতিটি মানুষ। প্রতিটি ঘণ্টা।" : "Every One. Every hour.";
  const phaseIndex =
    stage === "locked" || stage === "exiting" ? 2 : progressPct < 45 ? 0 : 1;
  const stageMilestones = useMemo(
    () =>
      lang === "bn"
        ? ["ক্রোনোগ্রাফ সমন্বয়", "শিফট ও জিও-যাচাই", "ওয়ার্কস্পেস প্রস্তুত"]
        : ["Chronograph Dial", "Shift & Geofence", "Workspace Ready"],
    [lang],
  );

  return (
    <motion.div
      role="status"
      aria-live="polite"
      aria-label="Loading Counted"
      initial={{ opacity: 1 }}
      animate={stage === "exiting" ? { opacity: 0 } : { opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-zinc-950 text-white select-none overflow-hidden px-6"
    >
      {/* Precision Optical Grid & Radial Depth Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(20,184,166,0.14)_0%,rgba(245,158,11,0.04)_28%,rgba(9,9,11,0.92)_64%,rgba(9,9,11,1)_100%)]" />
        <div className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-zinc-800/75 to-transparent" />
        <div className="absolute inset-y-0 left-1/2 w-px bg-gradient-to-b from-transparent via-zinc-800/75 to-transparent" />

        {/* Corner Viewfinder Registration Marks */}
        <motion.div
          initial={{ opacity: 0, scale: 1.06 }}
          animate={{
            opacity: stage === "exiting" ? 0 : 0.45,
            scale: stage === "exiting" ? 1.08 : 1,
          }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-6 sm:inset-10"
        >
          <span className="absolute top-0 left-0 w-4 h-4 border-t border-l border-zinc-700" />
          <span className="absolute top-0 right-0 w-4 h-4 border-t border-r border-zinc-700" />
          <span className="absolute bottom-0 left-0 w-4 h-4 border-b border-l border-zinc-700" />
          <span className="absolute bottom-0 right-0 w-4 h-4 border-b border-r border-zinc-700" />
        </motion.div>

        {/* Architectural Orbit Rings */}
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.div
            initial={{ scale: 0.72, opacity: 0, rotate: -24 }}
            animate={{
              scale: stage === "exiting" ? 1.15 : 1,
              opacity: stage === "exiting" ? 0 : 0.45,
              rotate: 0,
            }}
            transition={{ duration: 1.25, ease: [0.16, 1, 0.3, 1] }}
            className="w-[360px] h-[360px] sm:w-[460px] sm:h-[460px] rounded-full border border-zinc-800/80 border-dashed"
          />
          <motion.div
            initial={{ scale: 0.64, opacity: 0 }}
            animate={{
              scale: stage === "exiting" ? 1.22 : 1,
              opacity: stage === "exiting" ? 0 : 0.28,
            }}
            transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
            className="absolute w-[520px] h-[520px] sm:w-[660px] sm:h-[660px] rounded-full border border-zinc-800/60"
          />
        </div>
      </div>

      {/* Split-Horizon Departure Curtains */}
      <motion.div
        aria-hidden="true"
        initial={{ y: 0 }}
        animate={stage === "exiting" ? { y: "-100%" } : { y: 0 }}
        transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute top-0 inset-x-0 h-1/2 bg-zinc-950/35 border-b border-zinc-800/40"
      />
      <motion.div
        aria-hidden="true"
        initial={{ y: 0 }}
        animate={stage === "exiting" ? { y: "100%" } : { y: 0 }}
        transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute bottom-0 inset-x-0 h-1/2 bg-zinc-950/35 border-t border-zinc-800/40"
      />

      {/* Central Choreography Stage */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={
          stage === "exiting"
            ? { opacity: 0, scale: 1.04, y: -12 }
            : { opacity: 1, scale: 1, y: 0 }
        }
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex flex-col items-center max-w-md w-full"
      >
        {/* Sculpted Counted C-Aperture Chronograph Seal */}
        <motion.div
          initial={{ scale: 0.84, opacity: 0 }}
          animate={{
            scale: stage === "locked" ? 1.02 : 0.98,
            opacity: 1,
          }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-52 h-52 sm:w-56 sm:h-56 flex items-center justify-center"
        >
          <svg
            viewBox="-132 -132 264 264"
            className="w-full h-full overflow-visible"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id={caseGradId}
                x1="-74"
                y1="-74"
                x2="74"
                y2="74"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#18181B" />
                <stop offset="100%" stopColor="#09090B" />
              </linearGradient>
              <linearGradient
                id={tealGradId}
                x1="-48"
                y1="-48"
                x2="48"
                y2="48"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#2DD4BF" />
                <stop offset="55%" stopColor="#14B8A6" />
                <stop offset="100%" stopColor="#0D9488" />
              </linearGradient>
              <linearGradient
                id={amberGradId}
                x1="12"
                y1="-54"
                x2="54"
                y2="-10"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#FBBF24" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
            </defs>

            {/* Counter-Rotating 60-Tick Precision Chronograph Bezel */}
            <motion.g
              initial={{ rotate: 48, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              transition={{ duration: 1.48, ease: [0.22, 1, 0.36, 1] }}
            >
              <circle
                cx="0"
                cy="0"
                r="118"
                className="stroke-zinc-800/90"
                strokeWidth="1"
              />
              {bezelTicks.map((idx) => {
                const rad = ((idx * 6 - 90) * Math.PI) / 180;
                const isMajor = idx % 5 === 0;
                const isCardinal = idx % 15 === 0;
                const rInner = isCardinal ? 103 : isMajor ? 107 : 110;
                const rOuter = 115;
                const lit = idx < activeBezelLimit;
                return (
                  <line
                    key={idx}
                    x1={Math.cos(rad) * rInner}
                    y1={Math.sin(rad) * rInner}
                    x2={Math.cos(rad) * rOuter}
                    y2={Math.sin(rad) * rOuter}
                    className={`transition-colors duration-150 ${
                      lit
                        ? isCardinal
                          ? "stroke-amber-400"
                          : "stroke-teal-400"
                        : "stroke-zinc-800"
                    }`}
                    strokeWidth={isCardinal ? 2.4 : isMajor ? 1.4 : 1}
                    strokeLinecap="round"
                  />
                );
              })}
            </motion.g>

            {/* Bezel Cardinal Hour Numerals */}
            <g
              className="fill-zinc-500 font-mono text-[8.5px] font-semibold"
              textAnchor="middle"
            >
              <text x="0" y="-123">
                24
              </text>
              <text x="125" y="3">
                06
              </text>
              <text x="0" y="129">
                12
              </text>
              <text x="-125" y="3">
                18
              </text>
            </g>

            {/* Orbital Hairline Ring */}
            <motion.circle
              cx="0"
              cy="0"
              r="95"
              className="stroke-zinc-800"
              strokeWidth="1"
              strokeDasharray="3 7"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
            />

            {/* Faceted Obsidian Housing Matching Upgraded Counted Emblem */}
            <motion.rect
              x="-74"
              y="-74"
              width="148"
              height="148"
              rx="40"
              fill={`url(#${caseGradId})`}
              className="stroke-zinc-700/80"
              strokeWidth="2"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            />

            {/* Machined Inner Chapter Ring + Cardinal Notches */}
            <circle
              cx="0"
              cy="0"
              r="60"
              className="fill-zinc-950/75 stroke-zinc-800"
              strokeWidth="1"
              strokeDasharray="2 5"
            />
            <line
              x1="0"
              y1="-63"
              x2="0"
              y2="-56"
              stroke="#52525B"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line
              x1="63"
              y1="0"
              x2="56"
              y2="0"
              stroke="#52525B"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line
              x1="0"
              y1="63"
              x2="0"
              y2="56"
              stroke="#52525B"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line
              x1="-63"
              y1="0"
              x2="-56"
              y2="0"
              stroke="#52525B"
              strokeWidth="2"
              strokeLinecap="round"
            />

            {/* Sculpted C-Aperture Shift Arc */}
            <motion.path
              d="M0 -46 C-25.41 -46 -46 -25.41 -46 0 C-46 25.41 -25.41 46 0 46 C17.58 46 32.87 36.11 40.64 21.58"
              stroke={`url(#${tealGradId})`}
              strokeWidth="8.5"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0.35 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 1.38, ease: [0.22, 1, 0.36, 1] }}
            />

            {/* Golden Amber Peak Shift Wedge */}
            <motion.path
              d="M13.8 -43.88 C28.06 -39.38 39.38 -28.06 43.88 -13.8"
              stroke={`url(#${amberGradId})`}
              strokeWidth="8.5"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0.2 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{
                duration: 0.72,
                delay: 0.7,
                ease: [0.22, 1, 0.36, 1],
              }}
            />

            {/* Sweeping Minute Hand (Locks at 120° matching Counted emblem) */}
            <motion.g
              initial={{ rotate: -260 }}
              animate={{ rotate: 120 }}
              transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="-23.5"
                stroke="#FFFFFF"
                strokeWidth="5.2"
                strokeLinecap="round"
              />
            </motion.g>

            {/* Sweeping Hour Hand (Locks vertically at 0° matching Counted emblem) */}
            <motion.g
              initial={{ rotate: -360 }}
              animate={{ rotate: 0 }}
              transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="-31"
                stroke="#FFFFFF"
                strokeWidth="5.5"
                strokeLinecap="round"
              />
            </motion.g>

            {/* Counterpoise Second Needle */}
            <motion.g
              initial={{ rotate: 0, opacity: 0.95 }}
              animate={{
                rotate: 720,
                opacity: stage === "sweeping" ? 0.95 : 1,
              }}
              transition={{ duration: 1.5, ease: [0.25, 0.8, 0.25, 1] }}
            >
              <line
                x1="0"
                y1={stage === "sweeping" ? 12 : 0}
                x2="0"
                y2={stage === "sweeping" ? -44 : 13}
                stroke="#F59E0B"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </motion.g>

            {/* Detent Lock Ring Pulse */}
            <motion.circle
              cx="0"
              cy="0"
              r="48"
              className="stroke-teal-400"
              strokeWidth="1.5"
              initial={{ scale: 0.92, opacity: 0 }}
              animate={
                stage === "locked"
                  ? { scale: [0.98, 1.24], opacity: [0.8, 0] }
                  : { scale: 0.92, opacity: 0 }
              }
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            />

            {/* Faceted Center Arbor Jewel */}
            <motion.circle
              cx="0"
              cy="0"
              r="6.2"
              className="fill-teal-500"
              initial={{ scale: 0.6 }}
              animate={{ scale: stage === "locked" ? 1.12 : 1 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            />
            <circle cx="0" cy="0" r="2.2" fill="#09090B" />
          </svg>
        </motion.div>

        {/* Architectural Wordmark & Split-Instrument Readout Card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="mt-4 w-full rounded-2xl bg-zinc-900/65 border border-zinc-800/90 backdrop-blur-md px-6 py-5 space-y-4"
        >
          <div className="text-center">
            <motion.div
              initial={{ letterSpacing: "0.18em" }}
              animate={{ letterSpacing: "-0.02em" }}
              transition={{
                duration: 1.05,
                delay: 0.25,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="flex items-baseline justify-center overflow-hidden"
            >
              {BRAND_LETTERS.map((char, i) => (
                <motion.span
                  key={char + i}
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{
                    duration: 0.44,
                    delay: 0.28 + i * 0.05,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="font-display text-3xl sm:text-4xl font-bold text-white"
                >
                  {char}
                </motion.span>
              ))}
              <motion.span
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.7, duration: 0.3 }}
                className="ml-1 inline-block w-2 h-2 rounded-full bg-teal-400"
                aria-hidden="true"
              />
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.72 }}
              className="mt-1 text-xs font-medium text-zinc-400"
            >
              {tagline}
            </motion.p>

            {(companyLogoDataUrl || (companyName && companyName.trim())) && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.85 }}
                className="mt-2.5 pt-2.5 border-t border-zinc-800/80 flex items-center justify-center gap-2 text-xs text-zinc-300"
              >
                {companyLogoDataUrl && (
                  <img
                    src={companyLogoDataUrl}
                    alt={companyName || "Organization Logo"}
                    className="h-5 max-w-[84px] w-auto object-contain rounded-sm shrink-0"
                  />
                )}
                {companyName && (
                  <span className="font-medium truncate max-w-[240px]">
                    {companyName}
                  </span>
                )}
              </motion.div>
            )}
          </div>

          {/* 3-Step Calibration Strip + Tabular 24H Counter */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
              <span className="text-zinc-300 font-medium">
                {stageMilestones[phaseIndex]}
              </span>
              <div className="flex items-center gap-2">
                <span className="text-zinc-500">{formattedClock}</span>
                <span aria-hidden="true" className="text-zinc-700">
                  ·
                </span>
                <span className="text-teal-400 font-semibold">
                  {formattedPct}%
                </span>
              </div>
            </div>

            <div className="h-[3px] w-full bg-zinc-950 rounded-full overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1.54, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full origin-left bg-gradient-to-r from-teal-500 via-teal-400 to-amber-400"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-0.5 text-[10px] font-medium">
              {stageMilestones.map((label, idx) => (
                <div
                  key={label}
                  className={`truncate transition-colors duration-200 ${
                    idx <= phaseIndex ? "text-teal-400" : "text-zinc-600"
                  } ${idx === 1 ? "text-center" : idx === 2 ? "text-right" : "text-left"}`}
                >
                  {label}
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Bottom Attribution & Direct Enter Control */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={stage === "exiting" ? { opacity: 0 } : { opacity: 1 }}
        transition={{ delay: 0.35, duration: 0.4 }}
        className="absolute bottom-6 inset-x-0 px-8 flex items-center justify-between max-w-4xl mx-auto text-xs text-zinc-500 z-10"
      >
        <span>Powered by Octesy</span>
        <button
          type="button"
          onClick={() => {
            setStage("exiting");
            window.setTimeout(onComplete, 260);
          }}
          className="px-3.5 py-1.5 rounded-lg border border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-600 transition-colors whitespace-nowrap shrink-0"
        >
          {lang === "bn" ? "এগিয়ে যান" : "Enter workspace"}
        </button>
      </motion.div>
    </motion.div>
  );
};
