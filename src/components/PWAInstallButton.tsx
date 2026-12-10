import React, { useState } from "react";
import { Download, Smartphone, WifiOff, X } from "lucide-react";
import { useOnlineStatus, usePWAInstall } from "../hooks/usePWAInstall";
import { useLang } from "../data/i18n";

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { tr } = useLang();

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5" />
        <span>{tr("Install App", "অ্যাপ ইনস্টল")}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
        >
          <Smartphone className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
          <span>{tr("Install Mobile App", "মোবাইল অ্যাপ ইনস্টল")}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 backdrop-blur-xs p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 shadow-xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                  {tr(
                    "Install Counted on iPhone / iPad",
                    "আইফোন / আইপ্যাডে Counted ইনস্টল করুন",
                  )}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded text-zinc-400 hover:text-zinc-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                {tr(
                  "1. Tap the Share icon in the Safari toolbar.",
                  "১. সাফারি টুলবারে শেয়ার (Share) আইকনে ট্যাপ করুন।",
                )}
                <br />
                {tr(
                  "2. Scroll down and tap Add to Home Screen to install Counted as a standalone mobile app.",
                  '২. নিচে স্ক্রল করে "Add to Home Screen"-এ ট্যাপ করে Counted অ্যাপ হিসেবে ইনস্টল করুন।',
                )}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-lg bg-teal-700 py-2 text-xs font-semibold text-white hover:bg-teal-800"
              >
                {tr("Done", "সম্পন্ন")}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineStatusBanner: React.FC<{ queuedCount: number }> = ({
  queuedCount,
}) => {
  const isOnline = useOnlineStatus();
  const { tr, formatNum } = useLang();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>
        {tr(
          `Offline Mode Active — Cached data & queue (${queuedCount} pending sync)`,
          `অফলাইন মোড চালু — ক্যাশড ডেটা ও কিউ (${formatNum(queuedCount)}টি সিঙ্ক বাকি)`,
        )}
      </span>
    </div>
  );
};
