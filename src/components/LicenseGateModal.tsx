import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  ShieldCheck,
  X,
} from "lucide-react";
import { useLang } from "../data/i18n";
import {
  verifyOfflineLicenseKey,
  type LicenseRecord,
  type TrialEvaluationStatus,
} from "../utils/licenseManager";

interface LicenseGateModalProps {
  isOpen: boolean;
  trialStatus: TrialEvaluationStatus;
  onClose: () => void;
  onActivated: (record: LicenseRecord) => void;
  onDeactivateLicense?: () => void;
  onExitExpiredPreview?: () => void;
}

export const LicenseGateModal: React.FC<LicenseGateModalProps> = ({
  isOpen,
  trialStatus,
  onClose,
  onActivated,
  onDeactivateLicense,
  onExitExpiredPreview,
}) => {
  const { lang, tr, formatNum, formatDate } = useLang();
  const [keyInput, setKeyInput] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const isBlockingGate = trialStatus.isExpired;

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setVerifying(true);
    try {
      const result = await verifyOfflineLicenseKey(keyInput, lang);
      if (result.valid === false) {
        setErrorMsg(result.error);
        return;
      }
      setKeyInput("");
      onActivated(result.record);
    } finally {
      setVerifying(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => {
          if (!isBlockingGate) onClose();
        }}
        className="fixed inset-0 z-[75] bg-zinc-950/75 backdrop-blur-xs flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.98 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-6 space-y-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className={`p-2.5 rounded-lg shrink-0 ${
                  isBlockingGate
                    ? "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400"
                    : "bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-400"
                }`}
              >
                {isBlockingGate ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : (
                  <KeyRound className="w-5 h-5" />
                )}
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-zinc-950 dark:text-white">
                  {isBlockingGate
                    ? tr(
                        "Evaluation Period Ended — Activate Counted",
                        "মূল্যায়ন সময় শেষ — কাউন্টেড সক্রিয় করুন",
                      )
                    : trialStatus.isLicensed
                      ? tr(
                          "Commercial License Active",
                          "কমার্শিয়াল লাইসেন্স সক্রিয়",
                        )
                      : tr(
                          "License & 14-Day Demo Evaluation",
                          "লাইসেন্স ও ১৪-দিনের ডেমো মূল্যায়ন",
                        )}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {isBlockingGate
                    ? tr(
                        "Your 14-day evaluation period has concluded. Enter your Octesy license key to continue—all local records remain intact.",
                        "আপনার ১৪ দিনের মূল্যায়ন সময় শেষ হয়েছে। আপনার সব তথ্য সংরক্ষিত আছে—চালু রাখতে অক্টেসি লাইসেন্স কী দিন।",
                      )
                    : tr(
                        "Offline-verifiable signed licensing for desktop (.exe) and on-premise deployments.",
                        "ডেস্কটপ (.exe) ও অফলাইন ব্যবহারের জন্য স্বাক্ষরিত লাইসেন্স যাচাইকরণ।",
                      )}
                </p>
              </div>
            </div>
            {!isBlockingGate && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close license dialog"
                className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Current License / Trial Status Summary */}
          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2 text-xs">
            {trialStatus.isLicensed && trialStatus.license ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500">
                    {tr("Licensed Organization", "নিবন্ধিত প্রতিষ্ঠান")}
                  </span>
                  <span className="font-semibold text-zinc-950 dark:text-white">
                    {trialStatus.license.companyName}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500">
                    {tr("Plan Tier", "প্ল্যান")}
                  </span>
                  <span className="font-mono font-semibold uppercase text-teal-700 dark:text-teal-400">
                    {trialStatus.license.plan}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500">
                    {tr("Validity", "মেয়াদ")}
                  </span>
                  <span className="font-mono text-zinc-800 dark:text-zinc-200">
                    {trialStatus.license.expiresAtIso
                      ? formatDate(
                          trialStatus.license.expiresAtIso.slice(0, 10),
                        )
                      : tr("Perpetual License", "আজীবন লাইসেন্স")}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 pt-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    {tr(
                      "Offline cryptographic signature verified",
                      "অফলাইন ডিজিটাল সিগনেচার যাচাইকৃত",
                    )}
                  </span>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between">
                <span className="text-zinc-600 dark:text-zinc-300 font-medium">
                  {tr("Evaluation Remaining", "বাকি মূল্যায়ন সময়")}
                </span>
                <span
                  className={`font-mono font-bold ${
                    trialStatus.daysRemaining <= 3
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-teal-700 dark:text-teal-400"
                  }`}
                >
                  {formatNum(trialStatus.daysRemaining)} /{" "}
                  {formatNum(trialStatus.trialDaysTotal)} {tr("days", "দিন")}
                </span>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => void handleActivate(e)}
            className="space-y-3 text-xs"
          >
            <div>
              <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                {tr(
                  "Enter Octesy Signed License Key",
                  "অক্টেসি লাইসেন্স কী লিখুন",
                )}
              </label>
              <input
                type="text"
                required
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="OCT-PRO-20271231-APEX-... or CTD1...."
                className="w-full px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            {errorMsg && (
              <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300">
                {errorMsg}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {trialStatus.isLicensed && onDeactivateLicense ? (
                <button
                  type="button"
                  onClick={onDeactivateLicense}
                  className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                >
                  {tr("Remove License", "লাইসেন্স সরান")}
                </button>
              ) : onExitExpiredPreview ? (
                <button
                  type="button"
                  onClick={onExitExpiredPreview}
                  className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                >
                  {tr("Exit Trial Gate Preview", "প্রিভিউ বন্ধ করুন")}
                </button>
              ) : (
                <span className="text-[11px] text-zinc-400">
                  {tr(
                    "Powered by Octesy · octesybd@gmail.com",
                    "পাওয়ার্ড বাই অক্টেসি · octesybd@gmail.com",
                  )}
                </span>
              )}
              <button
                type="submit"
                disabled={verifying}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white font-semibold disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {verifying
                    ? tr("Verifying...", "যাচাই চলছে...")
                    : tr("Verify & Activate", "যাচাই ও সক্রিয় করুন")}
                </span>
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
