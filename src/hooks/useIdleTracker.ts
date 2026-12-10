import { useEffect, useRef, useState } from 'react';

export function useIdleTracker(
  isActiveShift: boolean,
  onBreak: boolean,
  idleThresholdSeconds = 90,
) {
  const [isIdle, setIsIdle] = useState(false);
  const [activeSeconds, setActiveSeconds] = useState(0);
  const [idleSeconds, setIdleSeconds] = useState(0);
  const [breakSeconds, setBreakSeconds] = useState(0);
  const lastActivityRef = useRef<number>(Date.now());
  const osIdleRef = useRef<number>(0);

  useEffect(() => {
    if (!isActiveShift) return;

    const markActive = () => {
      lastActivityRef.current = Date.now();
      osIdleRef.current = 0;
      setIsIdle(false);
    };

    const handleOsIdle = (evt: Event) => {
      const detail = (evt as CustomEvent<{ idleSeconds?: number }>).detail;
      if (typeof detail?.idleSeconds === 'number') {
        osIdleRef.current = detail.idleSeconds;
        if (detail.idleSeconds >= idleThresholdSeconds && !onBreak) {
          setIsIdle(true);
        }
      }
    };

    window.addEventListener('mousemove', markActive, { passive: true });
    window.addEventListener('keydown', markActive, { passive: true });
    window.addEventListener('click', markActive, { passive: true });
    window.addEventListener('counted-os-idle', handleOsIdle);

    const interval = window.setInterval(() => {
      if (onBreak) {
        setBreakSeconds((prev) => prev + 1);
        return;
      }
      const elapsedSinceInput = (Date.now() - lastActivityRef.current) / 1000;
      if (
        document.hidden ||
        elapsedSinceInput >= idleThresholdSeconds ||
        osIdleRef.current >= idleThresholdSeconds
      ) {
        setIsIdle(true);
        setIdleSeconds((prev) => prev + 1);
      } else {
        setIsIdle(false);
        setActiveSeconds((prev) => prev + 1);
      }
    }, 1000);

    return () => {
      window.removeEventListener('mousemove', markActive);
      window.removeEventListener('keydown', markActive);
      window.removeEventListener('click', markActive);
      window.removeEventListener('counted-os-idle', handleOsIdle);
      window.clearInterval(interval);
    };
  }, [isActiveShift, onBreak, idleThresholdSeconds]);

  const resetCounters = () => {
    setActiveSeconds(0);
    setIdleSeconds(0);
    setBreakSeconds(0);
    osIdleRef.current = 0;
    setIsIdle(false);
    lastActivityRef.current = Date.now();
  };

  return {
    isIdle,
    activeSeconds,
    idleSeconds,
    breakSeconds,
    resetCounters,
  };
}
