import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp } from "lucide-react";
import { useLang } from "../data/i18n";

interface ScrollToTopButtonProps {
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  resetTrigger?: string;
  threshold?: number;
  offsetForToast?: boolean;
}

export const ScrollToTopButton: React.FC<ScrollToTopButtonProps> = ({
  scrollContainerRef,
  resetTrigger,
  threshold = 16,
  offsetForToast = false,
}) => {
  const { tr } = useLang();
  const [visible, setVisible] = useState(false);
  const activeScrollerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const checkScrollState = (eventTarget?: EventTarget | null) => {
      const refEl = scrollContainerRef?.current ?? null;
      const winScroll =
        window.scrollY || document.documentElement.scrollTop || 0;

      let candidateEl: HTMLElement | null = null;
      if (eventTarget instanceof HTMLElement) {
        const isSidebar = !!eventTarget.closest("aside");
        const hasVerticalScroll =
          eventTarget.scrollHeight > eventTarget.clientHeight + 20;
        if (
          !isSidebar &&
          hasVerticalScroll &&
          eventTarget.clientHeight >= 200
        ) {
          candidateEl = eventTarget;
          activeScrollerRef.current = eventTarget;
        }
      }

      const activeEl = activeScrollerRef.current;
      const maxTop = Math.max(
        refEl ? refEl.scrollTop : 0,
        candidateEl ? candidateEl.scrollTop : 0,
        activeEl ? activeEl.scrollTop : 0,
        winScroll,
      );

      setVisible(maxTop > threshold);
    };

    const handleScroll = (e: Event) => checkScrollState(e.target);

    checkScrollState();
    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("scroll", handleScroll, {
      capture: true,
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("scroll", handleScroll, { capture: true });
    };
  }, [scrollContainerRef, threshold]);

  useEffect(() => {
    const refEl = scrollContainerRef?.current ?? null;
    if (refEl) {
      refEl.scrollTo({ top: 0, behavior: "auto" });
    }
    if (activeScrollerRef.current && activeScrollerRef.current !== refEl) {
      activeScrollerRef.current.scrollTo({ top: 0, behavior: "auto" });
    }
    activeScrollerRef.current = null;
    window.scrollTo({ top: 0, behavior: "auto" });
    setVisible(false);
  }, [resetTrigger, scrollContainerRef]);

  const handleScrollToTop = () => {
    const refEl = scrollContainerRef?.current ?? null;
    if (refEl && refEl.scrollTop > 0) {
      refEl.scrollTo({ top: 0, behavior: "smooth" });
    }
    if (
      activeScrollerRef.current &&
      activeScrollerRef.current !== refEl &&
      activeScrollerRef.current.scrollTop > 0
    ) {
      activeScrollerRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
    if ((window.scrollY || document.documentElement.scrollTop || 0) > 0) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={handleScrollToTop}
          initial={{ opacity: 0, y: 12, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.94 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          aria-label={tr("Scroll to top", "সবার উপরে যান")}
          title={tr("Go to top", "উপরে যান")}
          className={`fixed right-6 z-50 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white px-3.5 py-2.5 text-xs font-semibold shadow-lg shadow-teal-950/25 ring-1 ring-white/20 transition-[bottom,background-color] cursor-pointer ${
            offsetForToast ? "bottom-16" : "bottom-6"
          }`}
        >
          <ArrowUp className="w-4 h-4 shrink-0" />
          <span>{tr("Top", "উপরে যান")}</span>
        </motion.button>
      )}
    </AnimatePresence>,
    document.body,
  );
};
