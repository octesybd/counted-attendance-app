import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || "An unexpected error occurred.",
    };
  }

  render() {
    if (this.state.hasError) {
      const isBn =
        typeof document !== "undefined" &&
        document.documentElement.lang === "bn";
      let readable = this.state.message;
      if (readable === "An unexpected error occurred." && isBn) {
        readable = "একটি অপ্রত্যাশিত ত্রুটি ঘটেছে।";
      }
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed.error && parsed.operationType) {
          readable = isBn
            ? `ডাটাবেস অ্যাক্সেস (${parsed.path ?? "কালেকশন"}-এ ${parsed.operationType}) সম্পন্ন করা যায়নি: ${parsed.error}`
            : `Database access (${parsed.operationType} on ${parsed.path ?? "collection"}) could not be completed: ${parsed.error}`;
        }
      } catch {
        // Use raw message
      }

      return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                {isBn ? "সেশন বিচ্ছিন্ন হয়েছে" : "Session Interrupted"}
              </h2>
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {readable}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>
                {isBn ? "ওয়ার্কস্পেস রিলোড করুন" : "Reload Workspace"}
              </span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
