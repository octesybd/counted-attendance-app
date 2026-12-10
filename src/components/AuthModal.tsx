import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  Cloud,
  Copy,
  KeyRound,
  LogIn,
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react";
import { DEMO_CREDENTIALS } from "../data/bangladeshDefaults";
import { useLang } from "../data/i18n";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
  onDemoSignIn: (email: string, passcode: string) => boolean;
  isSignedIn: boolean;
  isDemoSignedIn: boolean;
  userName?: string;
  userDesignation?: string;
  userEmail?: string | null;
  onSignOut: () => Promise<void>;
  authError: string | null;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onGoogleSignIn,
  onDemoSignIn,
  isSignedIn,
  isDemoSignedIn,
  userName,
  userDesignation,
  userEmail,
  onSignOut,
  authError,
}) => {
  const { tr } = useLang();
  const [busy, setBusy] = useState(false);
  const [emailInput, setEmailInput] = useState(DEMO_CREDENTIALS.email);
  const [passInput, setPassInput] = useState(DEMO_CREDENTIALS.passcode);
  const [localError, setLocalError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGoogleAuth = async () => {
    setBusy(true);
    try {
      await onGoogleSignIn();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleDemoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const ok = onDemoSignIn(emailInput, passInput);
    if (ok) {
      onClose();
    } else {
      setLocalError(
        tr(
          "Invalid demo credentials. Use the Mustaquim Ahmad IT Admin credentials shown below.",
          "ভুল ডেমো তথ্য। নিচে দেখানো মুস্তাকিম আহমাদ (আইটি অ্যাডমিন) এর তথ্য ব্যবহার করুন।",
        ),
      );
    }
  };

  const copyCreds = () => {
    void navigator.clipboard?.writeText(
      `Email: ${DEMO_CREDENTIALS.email}\nPassword: ${DEMO_CREDENTIALS.passcode}`,
    );
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-5 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-white">
                  {isSignedIn
                    ? tr(
                        "Cloud Workspace Connected",
                        "ক্লাউড ওয়ার্কস্পেস সংযুক্ত",
                      )
                    : isDemoSignedIn
                      ? tr(
                          "Demo IT Admin Session Active",
                          "ডেমো আইটি অ্যাডমিন সেশন চালু",
                        )
                      : tr("Sign In to Counted", "Counted-এ সাইন ইন করুন")}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {tr(
                    "Signed-in demo session for full IT Admin control, or connect Google Cloud Sync.",
                    "সম্পূর্ণ আইটি অ্যাডমিন নিয়ন্ত্রণের জন্য ডেমো সেশন চালু আছে, অথবা গুগল ক্লাউড সিঙ্ক যুক্ত করুন।",
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(authError || localError) && (
              <div className="p-3 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300">
                {localError || authError}
              </div>
            )}

            {/* Demo User Credentials Reference Box */}
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400">
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>
                    {tr(
                      "Demo IT Admin Credentials",
                      "ডেমো আইটি অ্যাডমিন লগইন তথ্য",
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={copyCreds}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 hover:text-teal-700 dark:hover:text-teal-400"
                >
                  {copied ? (
                    <Check className="w-3 h-3 text-teal-600" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>
                    {copied ? tr("Copied", "কপি হয়েছে") : tr("Copy", "কপি")}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <div className="text-[11px] text-zinc-500">
                    {tr("Demo User", "ডেমো ব্যবহারকারী")}
                  </div>
                  <div className="font-semibold text-zinc-900 dark:text-white">
                    {DEMO_CREDENTIALS.displayName} —{" "}
                    {DEMO_CREDENTIALS.designation}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-zinc-500">
                    {tr("Employee ID", "কর্মচারী আইডি")}
                  </div>
                  <div className="font-mono text-zinc-800 dark:text-zinc-200">
                    {DEMO_CREDENTIALS.employeeCode}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-zinc-500">
                    {tr("Login Email", "লগইন ইমেইল")}
                  </div>
                  <div className="font-mono text-zinc-800 dark:text-zinc-200 truncate">
                    {DEMO_CREDENTIALS.email}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-zinc-500">
                    {tr("Demo Password", "ডেমো পাসওয়ার্ড")}
                  </div>
                  <div className="font-mono text-zinc-800 dark:text-zinc-200">
                    {DEMO_CREDENTIALS.passcode}
                  </div>
                </div>
              </div>
            </div>

            {isSignedIn ? (
              <div className="space-y-4">
                <div className="p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center gap-3">
                  <Cloud className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs text-zinc-500 dark:text-zinc-400">
                      {tr(
                        "Authenticated Cloud Account",
                        "যাচাইকৃত ক্লাউড অ্যাকাউন্ট",
                      )}
                    </div>
                    <div className="text-sm font-medium text-zinc-900 dark:text-white truncate">
                      {userEmail}
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await onSignOut();
                      onClose();
                    }}
                    className="px-4 py-2 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-medium hover:bg-rose-50 dark:hover:bg-rose-950/40 whitespace-nowrap"
                  >
                    {tr(
                      "Switch Back to Demo IT Admin",
                      "ডেমো আইটি অ্যাডমিনে ফিরে যান",
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {isDemoSignedIn ? (
                  <div className="p-3.5 rounded-lg bg-teal-50/60 dark:bg-teal-950/20 border border-teal-200 dark:border-teal-900 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <UserCheck className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-zinc-950 dark:text-white truncate">
                          {tr("Signed in:", "সাইন ইন করা আছে:")} {userName} (
                          {userDesignation})
                        </div>
                        <div className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 truncate">
                          {userEmail}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleDemoSubmit} className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                        {tr("Email", "ইমেইল")}
                      </label>
                      <input
                        type="email"
                        required
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                        {tr("Password", "পাসওয়ার্ড")}
                      </label>
                      <input
                        type="password"
                        required
                        value={passInput}
                        onChange={(e) => setPassInput(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>
                        {tr(
                          "Sign In as Mustaquim Ahmad (IT Admin)",
                          "মুস্তাকিম আহমাদ (আইটি অ্যাডমিন) হিসেবে সাইন ইন",
                        )}
                      </span>
                    </button>
                  </form>
                )}

                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span>
                      {tr(
                        "Optional Multi-Device Firebase Cloud Sync",
                        "ঐচ্ছিক মাল্টি-ডিভাইস ফায়ারবেস ক্লাউড সিঙ্ক",
                      )}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleGoogleAuth}
                    disabled={busy}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
                  >
                    <Cloud className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    <span>
                      {busy
                        ? tr("Connecting...", "সংযোগ হচ্ছে...")
                        : tr(
                            "Connect Google Workspace Cloud Sync",
                            "গুগল ক্লাউড সিঙ্ক যুক্ত করুন",
                          )}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
