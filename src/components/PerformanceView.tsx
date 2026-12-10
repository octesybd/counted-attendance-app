import React, { useMemo, useState } from "react";
import { Award, CheckCircle2, Plus, TrendingUp } from "lucide-react";
import { getBangladeshDateKey } from "../data/bangladeshDefaults";
import { useLang } from "../data/i18n";
import type { PayrollConfig, PerformanceReview, UserProfile } from "../types";

interface PerformanceViewProps {
  employees: UserProfile[];
  reviews: PerformanceReview[];
  payrollProfiles: Record<string, PayrollConfig>;
  reviewerName: string;
  isManagerOrAdmin: boolean;
  onCreateReview: (review: PerformanceReview) => void;
  onApplyIncrementToPayroll: (
    reviewId: string,
    employeeId: string,
    incrementPct: number,
  ) => void;
}

export const PerformanceView: React.FC<PerformanceViewProps> = ({
  employees,
  reviews,
  payrollProfiles,
  reviewerName,
  isManagerOrAdmin,
  onCreateReview,
  onApplyIncrementToPayroll,
}) => {
  const { tr, formatNum, formatDate, formatStatus, formatDept } = useLang();
  const todayKey = getBangladeshDateKey();
  const [employeeId, setEmployeeId] = useState(
    employees[1]?.uid || employees[0]?.uid || "",
  );
  const [reviewCycle, setReviewCycle] =
    useState<PerformanceReview["reviewCycle"]>("Annual KPI");
  const [kpiScore, setKpiScore] = useState(85);
  const [ratingLabel, setRatingLabel] = useState<
    PerformanceReview["ratingLabel"]
  >("Exceeds Expectations");
  const [strengths, setStrengths] = useState("");
  const [incrementPct, setIncrementPct] = useState(10);

  const cycleLabel = (c: PerformanceReview["reviewCycle"]) => {
    switch (c) {
      case "3-Month Probation":
        return tr("3-Month Probation", "৩-মাসের প্রবেশন");
      case "6-Month Probation":
        return tr("6-Month Probation", "৬-মাসের প্রবেশন");
      case "Annual KPI":
        return tr("Annual KPI", "বার্ষিক কেপিআই");
      default:
        return c;
    }
  };

  const ratingDisplay = (r: PerformanceReview["ratingLabel"]) => {
    switch (r) {
      case "Exceeds Expectations":
        return tr("Exceeds Expectations", "প্রত্যাশার চেয়েও ভালো");
      case "Meets Expectations":
        return tr("Meets Expectations", "সন্তোষজনক");
      case "Needs Coaching":
        return tr("Needs Coaching", "প্রশিক্ষণ প্রয়োজন");
      default:
        return r;
    }
  };

  const avgKpi = useMemo(() => {
    if (reviews.length === 0) return 0;
    return Math.round(
      reviews.reduce((acc, r) => acc + r.kpiScore, 0) / reviews.length,
    );
  }, [reviews]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((u) => u.uid === employeeId);
    if (!emp || !strengths.trim()) return;
    onCreateReview({
      id: `rev_${Date.now()}`,
      employeeId: emp.uid,
      employeeName: emp.displayName,
      reviewerName,
      reviewCycle,
      kpiScore,
      ratingLabel,
      strengths: strengths.trim(),
      recommendedIncrementPct: incrementPct,
      status: "completed",
      reviewDate: todayKey,
    });
    setStrengths("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
            {tr(
              "Performance & Probation Reviews",
              "প্রবেশন ও কেপিআই মূল্যায়ন",
            )}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            {tr(
              "Conduct 3-month & 6-month probation confirmations and annual KPI appraisals, with 1-click BDT salary increment sync to Payroll.",
              "৩-মাস ও ৬-মাসের প্রবেশন স্থায়ীকরণ এবং বার্ষিক কেপিআই মূল্যায়ন পরিচালনা করুন এবং ১-ক্লিকে পেরোলে বেতন বৃদ্ধি সমন্বয় করুন।",
            )}
          </p>
        </div>

        <div className="flex items-center gap-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-2.5 text-xs">
          <div>
            <div className="text-zinc-500">
              {tr("Avg KPI Score", "গড় কেপিআই স্কোর")}
            </div>
            <div className="font-mono text-lg font-bold text-teal-700 dark:text-teal-400 tabular-nums">
              {formatNum(avgKpi)}%
            </div>
          </div>
          <div className="h-7 w-px bg-zinc-200 dark:bg-zinc-800" />
          <div>
            <div className="text-zinc-500">
              {tr("Appraisals Logged", "মোট মূল্যায়ন")}
            </div>
            <div className="font-mono text-lg font-bold text-zinc-950 dark:text-white tabular-nums">
              {formatNum(reviews.length)}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {isManagerOrAdmin && (
          <section className="lg:col-span-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
            <h2 className="font-display text-sm font-semibold text-zinc-950 dark:text-white pb-3 border-b border-zinc-100 dark:border-zinc-800 flex items-center gap-2">
              <Award className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>
                {tr(
                  "Log Appraisal / Probation Evaluation",
                  "মূল্যায়ন / প্রবেশন রিপোর্ট যোগ করুন",
                )}
              </span>
            </h2>

            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Employee", "কর্মচারী")}
                </label>
                <select
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                >
                  {employees.map((e) => (
                    <option key={e.uid} value={e.uid}>
                      {e.displayName} ({formatDept(e.department)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Review Cycle", "মূল্যায়ন চক্র")}
                  </label>
                  <select
                    value={reviewCycle}
                    onChange={(e) =>
                      setReviewCycle(
                        e.target.value as PerformanceReview["reviewCycle"],
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                  >
                    <option value="3-Month Probation">
                      {tr("3-Month Probation", "৩-মাসের প্রবেশন")}
                    </option>
                    <option value="6-Month Probation">
                      {tr("6-Month Probation", "৬-মাসের প্রবেশন")}
                    </option>
                    <option value="Annual KPI">
                      {tr("Annual KPI", "বার্ষিক কেপিআই")}
                    </option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("KPI Score (%)", "কেপিআই স্কোর (%)")}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={kpiScore}
                    onChange={(e) => setKpiScore(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Rating", "রেটিং")}
                  </label>
                  <select
                    value={ratingLabel}
                    onChange={(e) =>
                      setRatingLabel(
                        e.target.value as PerformanceReview["ratingLabel"],
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                  >
                    <option value="Exceeds Expectations">
                      {tr("Exceeds Expectations", "প্রত্যাশার চেয়েও ভালো")}
                    </option>
                    <option value="Meets Expectations">
                      {tr("Meets Expectations", "সন্তোষজনক")}
                    </option>
                    <option value="Needs Coaching">
                      {tr("Needs Coaching", "প্রশিক্ষণ প্রয়োজন")}
                    </option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Increment (%)", "বেতন বৃদ্ধি (%)")}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={incrementPct}
                    onChange={(e) => setIncrementPct(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr(
                    "Strengths & Probation Feedback",
                    "দক্ষতা ও প্রবেশন মন্তব্য",
                  )}
                </label>
                <textarea
                  rows={3}
                  required
                  value={strengths}
                  onChange={(e) => setStrengths(e.target.value)}
                  placeholder={tr(
                    "Key deliverables, punctuality, and attendance highlights...",
                    "গুরুত্বপূর্ণ সাফল্য, সময়ানুবর্তিতা ও উপস্থিতির সারসংক্ষেপ...",
                  )}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {tr("Save Performance Review", "মূল্যায়ন সংরক্ষণ করুন")}
                </span>
              </button>
            </form>
          </section>
        )}

        <section
          className={`${isManagerOrAdmin ? "lg:col-span-8" : "lg:col-span-12"} space-y-4`}
        >
          {reviews.map((rev) => {
            const currentBase =
              payrollProfiles[rev.employeeId]?.baseSalaryBdt || 50000;
            const projectedBase = Math.round(
              currentBase * (1 + rev.recommendedIncrementPct / 100),
            );
            return (
              <div
                key={rev.id}
                className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono text-teal-700 dark:text-teal-400">
                      {cycleLabel(rev.reviewCycle)} ·{" "}
                      {formatDate(rev.reviewDate)}
                    </div>
                    <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                      {rev.employeeName}
                    </h3>
                    <div className="text-xs text-zinc-500">
                      {tr("Reviewed by", "মূল্যায়নকারী:")} {rev.reviewerName} ·{" "}
                      {ratingDisplay(rev.ratingLabel)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-xl font-bold text-zinc-950 dark:text-white tabular-nums">
                      {formatNum(rev.kpiScore)} / {formatNum(100)}
                    </div>
                    <div className="font-mono text-xs text-teal-700 dark:text-teal-400 tabular-nums">
                      +{formatNum(rev.recommendedIncrementPct)}%{" "}
                      {tr("proposed", "প্রস্তাবিত")} (৳{formatNum(currentBase)}{" "}
                      → ৳{formatNum(projectedBase)})
                    </div>
                  </div>
                </div>

                <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      rev.kpiScore >= 85
                        ? "bg-teal-600"
                        : rev.kpiScore >= 70
                          ? "bg-amber-500"
                          : "bg-rose-600"
                    }`}
                    style={{ width: `${Math.min(100, rev.kpiScore)}%` }}
                  />
                </div>

                <p className="text-xs text-zinc-700 dark:text-zinc-300">
                  {rev.strengths}
                </p>

                <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-500">
                    {tr("Status:", "অবস্থা:")}{" "}
                    <strong className="text-zinc-900 dark:text-white">
                      {rev.status === "applied"
                        ? tr("Applied", "সমন্বয়কৃত")
                        : formatStatus(rev.status)}
                    </strong>
                  </span>
                  {rev.status === "applied" ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {tr(
                          "Applied to BDT Payroll",
                          "বিডিটি পেরোলে যুক্ত হয়েছে",
                        )}
                      </span>
                    </span>
                  ) : (
                    isManagerOrAdmin &&
                    rev.recommendedIncrementPct > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          onApplyIncrementToPayroll(
                            rev.id,
                            rev.employeeId,
                            rev.recommendedIncrementPct,
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold"
                      >
                        <TrendingUp className="w-3.5 h-3.5" />
                        <span>
                          {tr("Apply", "প্রয়োগ করুন")} +
                          {formatNum(rev.recommendedIncrementPct)}%{" "}
                          {tr("to Payroll", "পেরোলে")}
                        </span>
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
};
