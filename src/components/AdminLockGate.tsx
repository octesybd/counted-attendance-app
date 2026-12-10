import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { KeyRound, Lock, ShieldCheck, Unlock } from "lucide-react";
import { useLang } from "../data/i18n";

export const ADMIN_PIN_STORAGE_KEY = "counted_admin_pin_hash_v1";

export async function hashAdminPin(pin: string): Promise<string> {
  const salted = `octesy_counted_pin_${pin}`;
  if (typeof window !== "undefined" && window.crypto?.subtle) {
    const bytes = new TextEncoder().encode(salted);
    const digest = await window.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  let hash = 0;
  for (let i = 0; i < salted.length; i += 1) {
    hash = (hash * 31 + salted.charCodeAt(i)) | 0;
  }
  return String(hash);
}

interface AdminLockGateProps {
  title: string;
  description: string;
  lockEnabled?: boolean;
  adminToken: string | null;
  onUnlocked: (token: string) => void;
  children: React.ReactNode;
}

export const AdminLockGate: React.FC<AdminLockGateProps> = ({
  title,
  description,
  lockEnabled = true,
  adminToken,
  onUnlocked,
  children,
}) => {
  const { tr } = useLang();
  const [configured, setConfigured] = useState(false);
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(ADMIN_PIN_STORAGE_KEY);
      setConfigured(Boolean(saved));
    } catch {
      setConfigured(false);
    }
  }, [adminToken]);

  if (!lockEnabled || adminToken) {
    return <>{children}</>;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (pin.length < 4 || pin.length > 8) {
      setError(
        tr(
          "PIN must be 4 to 8 digits.",
          "পিন অবশ্যই ৪ থেকে ৮ সংখ্যার হতে হবে।",
        ),
      );
      return;
    }

    if (!configured && pin !== confirmPin) {
      setError(tr("PIN entries do not match.", "দুইবার দেওয়া পিন মিলছে না।"));
      return;
    }

    setSubmitting(true);
    try {
      const hashed = await hashAdminPin(pin);
      const existing = window.localStorage.getItem(ADMIN_PIN_STORAGE_KEY);
      if (!existing) {
        window.localStorage.setItem(ADMIN_PIN_STORAGE_KEY, hashed);
        setConfigured(true);
        setPin("");
        setConfirmPin("");
        onUnlocked(`local_${Date.now()}`);
      } else if (existing === hashed) {
        setPin("");
        setConfirmPin("");
        onUnlocked(`local_${Date.now()}`);
      } else {
        setError(
          tr(
            "Incorrect Security PIN. Try again or reset in Access & Settings.",
            "ভুল নিরাপত্তা পিন। আবার চেষ্টা করুন অথবা অ্যাক্সেস ও সেটিংস থেকে রিসেট করুন।",
          ),
        );
      }
    } catch {
      setError(
        tr(
          "Unable to verify local security PIN.",
          "লোকাল নিরাপত্তা পিন যাচাই করা যায়নি।",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="max-w-md mx-auto my-8 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-5"
    >
      <div className="flex items-start gap-3">
        <div className="p-2.5 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-400 shrink-0">
          <Lock className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
            {title}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {description}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-300 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
          <span>
            {configured
              ? tr(
                  "Enter your Admin 2FA Security PIN to unlock BDT payroll & bank export actions.",
                  "বিডিটি পেরোল ও ব্যাংক এক্সপোর্ট খুলতে আপনার অ্যাডমিন ২এফএ নিরাপত্তা পিন দিন।",
                )
              : tr(
                  "First-time security setup: Create a 4–8 digit Admin 2FA Lock PIN for sensitive sheets.",
                  "প্রথমবার নিরাপত্তা সেটআপ: সংবেদনশীল বেতন শিটের জন্য ৪–৮ সংখ্যার একটি অ্যাডমিন পিন তৈরি করুন।",
                )}
          </span>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
            {configured
              ? tr("Security PIN", "নিরাপত্তা পিন")
              : tr(
                  "Create Security PIN (4–8 digits)",
                  "নিরাপত্তা পিন তৈরি করুন (৪–৮ সংখ্যা)",
                )}
          </label>
          <div className="relative">
            <KeyRound className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              inputMode="numeric"
              pattern="\d{4,8}"
              required
              autoComplete="off"
              value={pin}
              onChange={(e) =>
                setPin(e.target.value.replace(/\D/g, "").slice(0, 8))
              }
              placeholder="••••"
              className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-sm tracking-widest text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>
        </div>

        {!configured && (
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
              {tr("Confirm Security PIN", "নিরাপত্তা পিন নিশ্চিত করুন")}
            </label>
            <input
              type="password"
              inputMode="numeric"
              pattern="\d{4,8}"
              required
              autoComplete="off"
              value={confirmPin}
              onChange={(e) =>
                setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 8))
              }
              placeholder="••••"
              className="w-full px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-sm tracking-widest text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>
        )}

        {error && (
          <div className="p-2.5 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
        >
          <Unlock className="w-4 h-4" />
          <span>
            {submitting
              ? tr("Verifying...", "যাচাই করা হচ্ছে...")
              : configured
                ? tr("Verify PIN & Unlock", "পিন যাচাই ও আনলক করুন")
                : tr("Set Admin PIN & Unlock", "পিন সেট ও আনলক করুন")}
          </span>
        </button>
      </form>
    </motion.section>
  );
};
