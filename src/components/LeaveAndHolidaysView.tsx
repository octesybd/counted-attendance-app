import React, { useMemo, useState } from "react";
import {
  Award,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  FilePlus2,
  Globe,
  Paperclip,
  Wallet,
  XCircle,
} from "lucide-react";
import type {
  AttendanceLog,
  CompOffClaim,
  Holiday,
  LeaveRequest,
  LeaveType,
  PayrollConfig,
  UserProfile,
} from "../types";
import {
  COUNTRY_HOLIDAY_OPTIONS,
  EXTRA_COUNTRY_HOLIDAYS_2026,
  getBangladeshDateKey,
} from "../data/bangladeshDefaults";
import { useLang } from "../data/i18n";
import { generateHolidaysAndLeavesICS } from "../utils/icsCalendar";

interface LeaveAndHolidaysViewProps {
  profile: UserProfile;
  companyName?: string;
  isManagerOrAdmin: boolean;
  leaveRequests: LeaveRequest[];
  attendanceLogs: AttendanceLog[];
  holidays: Holiday[];
  compOffClaims?: CompOffClaim[];
  payrollConfig?: PayrollConfig;
  onSubmitLeave: (payload: {
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    daysCount: number;
    reason: string;
    medicalCertName?: string;
    medicalCertSummary?: string;
  }) => Promise<void>;
  onDecideLeave: (
    requestId: string,
    decision: "approved" | "rejected",
    note: string,
  ) => Promise<void>;
  onDecideAttendance: (
    logId: string,
    decision: "approved" | "rejected",
  ) => Promise<void>;
  onSubmitCompOff?: (claim: Omit<CompOffClaim, "id" | "status">) => void;
  onDecideCompOff?: (
    claimId: string,
    decision: "approved" | "rejected",
  ) => void;
}

export const LeaveAndHolidaysView: React.FC<LeaveAndHolidaysViewProps> = ({
  profile,
  companyName = "Octesy Bangladesh Ltd.",
  isManagerOrAdmin,
  leaveRequests,
  attendanceLogs,
  holidays,
  compOffClaims = [],
  payrollConfig,
  onSubmitLeave,
  onDecideLeave,
  onDecideAttendance,
  onSubmitCompOff,
  onDecideCompOff,
}) => {
  const { tr, formatNum, formatDate, formatStatus, formatDept } = useLang();
  const today = getBangladeshDateKey();
  const [leaveType, setLeaveType] = useState<LeaveType>("casual");
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [daysCount, setDaysCount] = useState(1);
  const [reason, setReason] = useState("");
  const [medicalCertName, setMedicalCertName] = useState("");
  const [medicalCertSummary, setMedicalCertSummary] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [filterStatus, setFilterStatus] = useState<
    "all" | "pending" | "approved" | "rejected"
  >("all");
  const [selectedCountry, setSelectedCountry] = useState<string>("BD");

  const [compHolidayDate, setCompHolidayDate] = useState(today);
  const [compReason, setCompReason] = useState("");
  const [encashDays, setEncashDays] = useState(
    Math.min(10, profile.leaveBalances.earned),
  );

  const leaveBalancesMeta: {
    key: keyof UserProfile["leaveBalances"];
    label: string;
    policy: string;
  }[] = [
    {
      key: "casual",
      label: tr("Casual Leave (CL)", "নৈমিত্তিক ছুটি (CL)"),
      policy: tr("10 days/yr · Paid", "১০ দিন/বছর · বেতনসহ"),
    },
    {
      key: "sick",
      label: tr("Sick / Medical (SL)", "অসুস্থতা / চিকিৎসা ছুটি (SL)"),
      policy: tr("14 days/yr · Paid", "১৪ দিন/বছর · বেতনসহ"),
    },
    {
      key: "earned",
      label: tr("Earned / Annual (EL)", "অর্জিত / বার্ষিক ছুটি (EL)"),
      policy: tr("18 days/yr · Carryover", "১৮ দিন/বছর · সঞ্চিত"),
    },
    {
      key: "maternity",
      label: tr("Maternity Leave", "মাতৃত্বকালীন ছুটি"),
      policy: tr("16 weeks · Paid", "১৬ সপ্তাহ · বেতনসহ"),
    },
    {
      key: "paternity",
      label: tr("Paternity Leave", "পিতৃত্বকালীন ছুটি"),
      policy: tr("7 days · Policy", "৭ দিন · নীতিমালা অনুযায়ী"),
    },
    {
      key: "compensatory",
      label: tr("Compensatory Off", "কম্পেনসেটরি অফ"),
      policy: tr("Holiday OT Credit", "ছুটির দিনে কাজের ক্রেডিট"),
    },
  ];

  const formatLeaveType = (type: LeaveType): string => {
    switch (type) {
      case "casual":
        return tr("Casual Leave (CL)", "নৈমিত্তিক ছুটি (CL)");
      case "sick":
        return tr("Sick / Medical (SL)", "চিকিৎসা ছুটি (SL)");
      case "earned":
        return tr("Earned / Annual (EL)", "অর্জিত ছুটি (EL)");
      case "maternity":
        return tr("Maternity Leave", "মাতৃত্বকালীন ছুটি");
      case "paternity":
        return tr("Paternity Leave", "পিতৃত্বকালীন ছুটি");
      case "compensatory":
        return tr("Compensatory Off", "কম্পেনসেটরি অফ");
      case "punch-correction":
        return tr("Punch-In Correction", "পাঞ্চ সংশোধন");
      default:
        return type;
    }
  };

  const formatHolidayCategory = (cat: string): string => {
    const key = cat.toLowerCase();
    if (key === "government" || key === "public")
      return tr("Government", "সরকারি");
    if (key === "festival" || key === "religious")
      return tr("Festival", "উৎসব");
    if (key === "corporate" || key === "company")
      return tr("Corporate", "প্রাতিষ্ঠানিক");
    if (key === "national") return tr("National", "জাতীয়");
    return cat;
  };

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setMedicalCertName(f.name);
    setMedicalCertSummary(
      `${formatNum(Math.max(1, Math.round(f.size / 1024)))} KB · ${tr("Attached", "সংযুক্ত")}`,
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < 2) return;
    setSubmitting(true);
    try {
      await onSubmitLeave({
        leaveType,
        startDate,
        endDate,
        daysCount,
        reason: reason.trim(),
        medicalCertName: medicalCertName || undefined,
        medicalCertSummary: medicalCertSummary || undefined,
      });
      setReason("");
      setMedicalCertName("");
      setMedicalCertSummary("");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitCompOffClaim = (e: React.FormEvent) => {
    e.preventDefault();
    if (!compReason.trim() || !onSubmitCompOff) return;
    onSubmitCompOff({
      userId: profile.uid,
      userName: profile.displayName,
      holidayDate: compHolidayDate,
      reason: compReason.trim(),
      days: 1,
    });
    setCompReason("");
  };

  const visibleRequests = leaveRequests.filter((r) =>
    filterStatus === "all" ? true : r.status === filterStatus,
  );

  const pendingAttendance = useMemo(
    () => attendanceLogs.filter((l) => l.approvalStatus === "pending"),
    [attendanceLogs],
  );

  const countryHolidays = useMemo(() => {
    const combined = [...holidays, ...EXTRA_COUNTRY_HOLIDAYS_2026];
    const unique = new Map<string, Holiday>();
    for (const h of combined) {
      if (h.country === selectedCountry) unique.set(h.id, h);
    }
    return Array.from(unique.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    );
  }, [holidays, selectedCountry]);

  const handleDownloadICS = () => {
    const ics = generateHolidaysAndLeavesICS(
      countryHolidays,
      leaveRequests,
      companyName,
    );
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Counted_${selectedCountry}_Holidays_Leaves_2026.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const baseSalaryBdt = payrollConfig?.baseSalaryBdt ?? 50000;
  const estimatedEncashmentBdt = Math.round(
    (baseSalaryBdt / 30) * Math.max(0, encashDays),
  );

  return (
    <div className="space-y-6">
      {/* Personal Leave Entitlements & Company Policies */}
      <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
              {tr(
                `${profile.displayName}'s Leave Balances & Company Policy Entitlements`,
                `${profile.displayName}-এর ছুটির হিসাব ও কোম্পানি নীতিমালা`,
              )}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {tr(
                "All statutory & corporate leaves integrated (with medical certificates, Comp-Off, and year-end EL encashment)",
                "সকল বিধিবদ্ধ ও প্রাতিষ্ঠানিক ছুটি (মেডিকেল সনদ, কম্প-অফ ও বছর-শেষে অর্জিত ছুটি নগদায়নসহ)",
              )}{" "}
              · {formatDept(profile.department)}
            </p>
          </div>
          <span className="text-xs font-mono text-zinc-500 tabular-nums">
            {profile.employeeCode}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-4">
          {leaveBalancesMeta.map((item) => (
            <div
              key={item.key}
              className="p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            >
              <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300 truncate">
                {item.label}
              </div>
              <div className="mt-1 font-mono text-2xl font-semibold text-zinc-950 dark:text-white tabular-nums">
                {formatNum(profile.leaveBalances[item.key])} {tr("d", "দিন")}
              </div>
              <div className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                {item.policy}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Apply for Leave / Punch Correction + Medical Cert Upload */}
        <section className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <FilePlus2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
              {tr(
                "Apply for Leave or Punch-In Request",
                "ছুটি বা পাঞ্চ-ইন সংশোধনের আবেদন",
              )}
            </h3>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                {tr("Request Category", "আবেদনের ধরন")}
              </label>
              <select
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value as LeaveType)}
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-950 dark:text-white"
              >
                <option value="casual">
                  {tr("Casual Leave (CL)", "নৈমিত্তিক ছুটি (CL)")}
                </option>
                <option value="sick">
                  {tr(
                    "Sick / Medical Leave (SL)",
                    "অসুস্থতা / চিকিৎসা ছুটি (SL)",
                  )}
                </option>
                <option value="earned">
                  {tr(
                    "Earned / Annual Leave (EL)",
                    "অর্জিত / বার্ষিক ছুটি (EL)",
                  )}
                </option>
                <option value="maternity">
                  {tr("Maternity Leave", "মাতৃত্বকালীন ছুটি")}
                </option>
                <option value="paternity">
                  {tr("Paternity Leave", "পিতৃত্বকালীন ছুটি")}
                </option>
                <option value="compensatory">
                  {tr("Compensatory Off", "কম্পেনসেটরি অফ")}
                </option>
                <option value="punch-correction">
                  {tr(
                    "Punch-In / Attendance Correction",
                    "পাঞ্চ-ইন / উপস্থিতি সংশোধন",
                  )}
                </option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Start Date", "শুরুর তারিখ")}
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono text-zinc-950 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("End Date", "শেষ তারিখ")}
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono text-zinc-950 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                {tr(
                  "Duration (Days · 0.5 for Half-Day)",
                  "সময়কাল (দিন · অর্ধদিবসের জন্য ০.৫)",
                )}
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="180"
                value={daysCount}
                onChange={(e) => setDaysCount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono text-zinc-950 dark:text-white"
              />
            </div>

            {(leaveType === "sick" || daysCount >= 3) && (
              <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2 text-xs">
                <label className="flex items-center justify-between font-medium text-zinc-700 dark:text-zinc-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Paperclip className="w-3.5 h-3.5 text-teal-600" />
                    <span>
                      {tr(
                        "Medical Certificate / Prescription Upload",
                        "মেডিকেল সনদ / প্রেসক্রিপশন আপলোড",
                      )}
                    </span>
                  </span>
                  {daysCount >= 3 && leaveType === "sick" && (
                    <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                      {tr("Recommended (3+ days)", "প্রয়োজনীয় (৩+ দিন)")}
                    </span>
                  )}
                </label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileAttach}
                  className="w-full text-xs text-zinc-600 dark:text-zinc-300"
                />
                {medicalCertName && (
                  <div className="font-mono text-[11px] text-teal-700 dark:text-teal-400">
                    {tr("Attached:", "সংযুক্ত:")} {medicalCertName} (
                    {medicalCertSummary})
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                {tr("Reason / Supporting Context", "কারণ / বিস্তারিত বিবরণ")}
              </label>
              <textarea
                rows={3}
                maxLength={400}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={tr(
                  "Provide reason for leave or missed punch justification...",
                  "ছুটি বা মিসড পাঞ্চের কারণ বিস্তারিত লিখুন...",
                )}
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-sm font-medium transition-colors whitespace-nowrap disabled:opacity-60"
            >
              {submitting
                ? tr("Submitting Request...", "আবেদন পাঠানো হচ্ছে...")
                : tr("Submit Request", "আবেদন জমা দিন")}
            </button>
          </form>
        </section>

        {/* Unified Approvals Hub */}
        <section className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
              {isManagerOrAdmin
                ? tr(
                    "One-Place Approvals (Leave, Punch-In & Timesheets)",
                    "একক অনুমোদন কেন্দ্র (ছুটি, পাঞ্চ-ইন ও টাইমশিট)",
                  )
                : tr("My Submitted Requests", "আমার জমাকৃত আবেদনসমূহ")}
            </h3>
            <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-950 rounded-lg">
              {(
                [
                  { id: "all", label: tr("All", "সকল") },
                  { id: "pending", label: tr("Pending", "অপেক্ষমাণ") },
                  { id: "approved", label: tr("Approved", "অনুমোদিত") },
                  { id: "rejected", label: tr("Rejected", "প্রত্যাখ্যাত") },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilterStatus(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    filterStatus === tab.id
                      ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                      : "text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {visibleRequests.length === 0 ? (
            <div className="py-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
              {tr(
                "No leave or punch correction requests match this filter.",
                "এই ফিল্টারে কোনো ছুটি বা পাঞ্চ সংশোধনের আবেদন নেই।",
              )}
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {visibleRequests.map((req) => (
                <div
                  key={req.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-semibold text-zinc-950 dark:text-white">
                        {req.userName}
                      </span>
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">
                        {formatDept(req.department)} ·{" "}
                        {formatLeaveType(req.leaveType)} ·{" "}
                        <span className="font-mono tabular-nums">
                          {formatDate(req.startDate)} (
                          {formatNum(req.daysCount)} {tr("d", "দিন")})
                        </span>
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300">
                      {req.reason}
                    </p>
                    {req.medicalCertName && (
                      <div className="inline-flex items-center gap-1 text-[11px] font-mono text-teal-700 dark:text-teal-400">
                        <Paperclip className="w-3 h-3" />
                        <span>
                          {tr("Document:", "ডকুমেন্ট:")} {req.medicalCertName}
                        </span>
                      </div>
                    )}
                    <div className="text-xs">
                      <span
                        className={`font-medium ${
                          req.status === "approved"
                            ? "text-teal-700 dark:text-teal-400"
                            : req.status === "rejected"
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-amber-600 dark:text-amber-400"
                        }`}
                      >
                        {tr("Status:", "অবস্থা:")} {formatStatus(req.status)}
                      </span>
                      {req.reviewerNote && (
                        <span className="ml-2 text-zinc-500 dark:text-zinc-400">
                          · {tr("Note:", "মন্তব্য:")} {req.reviewerNote}
                        </span>
                      )}
                    </div>
                  </div>

                  {isManagerOrAdmin && req.status === "pending" && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() =>
                          void onDecideLeave(
                            req.id,
                            "approved",
                            tr(
                              "Approved in Counted queue",
                              "Counted কিউ থেকে অনুমোদিত",
                            ),
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-xs font-medium whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {tr("Approve", "অনুমোদন")}
                      </button>
                      <button
                        onClick={() =>
                          void onDecideLeave(
                            req.id,
                            "rejected",
                            tr(
                              "Declined by manager",
                              "ম্যানেজার কর্তৃক প্রত্যাখ্যাত",
                            ),
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-medium whitespace-nowrap"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        {tr("Reject", "প্রত্যাখ্যান")}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {isManagerOrAdmin && pendingAttendance.length > 0 && (
            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
              <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                {tr(
                  "Pending Attendance Logs",
                  "অনুমোদনের অপেক্ষায় উপস্থিতি লগ",
                )}{" "}
                ({formatNum(pendingAttendance.length)})
              </div>
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {pendingAttendance.map((log) => (
                  <div
                    key={log.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-zinc-950 dark:text-white">
                        {log.userName}
                      </span>
                      <span className="ml-2 font-mono text-zinc-500 tabular-nums">
                        {formatDate(log.date)} ·{" "}
                        {formatNum(log.clockInIso.slice(11, 16))} BST
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() =>
                          void onDecideAttendance(log.id, "approved")
                        }
                        className="px-2.5 py-1 rounded-md bg-teal-700 dark:bg-teal-600 text-white font-medium"
                      >
                        {tr("Approve", "অনুমোদন")}
                      </button>
                      <button
                        onClick={() =>
                          void onDecideAttendance(log.id, "rejected")
                        }
                        className="px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 text-rose-600 dark:text-rose-400 font-medium"
                      >
                        {tr("Reject", "প্রত্যাখ্যান")}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Compensatory Off Grants & Earned Leave Encashment */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <Award className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
              {tr(
                "Compensatory Off (Holiday / Weekend Duty Credit)",
                "কম্পেনসেটরি অফ (ছুটি / সাপ্তাহিক ছুটির দিনের কাজের ক্রেডিট)",
              )}
            </h3>
          </div>

          <form
            onSubmit={handleSubmitCompOffClaim}
            className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs"
          >
            <input
              type="date"
              value={compHolidayDate}
              onChange={(e) => setCompHolidayDate(e.target.value)}
              className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-900 dark:text-white"
            />
            <input
              type="text"
              required
              value={compReason}
              onChange={(e) => setCompReason(e.target.value)}
              placeholder={tr(
                "Holiday work summary (grants +1 Comp-Off day)...",
                "ছুটির দিনের কাজের বিবরণ (+১ কম্প-অফ)...",
              )}
              className="sm:col-span-2 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold whitespace-nowrap"
            >
              {tr("Claim +1 Comp-Off", "+১ কম্প-অফ দাবি করুন")}
            </button>
          </form>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
            {compOffClaims.map((claim) => (
              <div
                key={claim.id}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="font-semibold text-zinc-900 dark:text-white">
                    {claim.userName} ·{" "}
                    <span className="font-mono">
                      {formatDate(claim.holidayDate)}
                    </span>{" "}
                    (+{formatNum(claim.days)} {tr("d", "দিন")})
                  </div>
                  <div className="text-zinc-500">{claim.reason}</div>
                </div>
                {claim.status === "pending" &&
                isManagerOrAdmin &&
                onDecideCompOff ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onDecideCompOff(claim.id, "approved")}
                      className="px-2.5 py-1 rounded bg-teal-700 text-white font-medium"
                    >
                      {tr("Grant Credit", "ক্রেডিট দিন")}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDecideCompOff(claim.id, "rejected")}
                      className="px-2.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 text-rose-600"
                    >
                      {tr("Decline", "বাতিল")}
                    </button>
                  </div>
                ) : (
                  <span className="font-semibold text-zinc-600 dark:text-zinc-300">
                    {formatStatus(claim.status)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <Wallet className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
              {tr(
                "Year-End Earned Leave Encashment",
                "বছর-শেষে অর্জিত ছুটি নগদায়ন",
              )}
            </h3>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {tr(
              `Bangladesh Labor Act permits carry-forward of Earned Leave or cash encashment at daily basic salary rate (৳${Math.round(baseSalaryBdt / 30).toLocaleString()}/day).`,
              `বাংলাদেশ শ্রম আইন অনুযায়ী অর্জিত ছুটি পরবর্তী বছরে স্থানান্তর বা দৈনিক মূল বেতনের হারে (৳${formatNum(Math.round(baseSalaryBdt / 30))}/দিন) নগদায়ন করা যায়।`,
            )}
          </p>
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="text-zinc-700 dark:text-zinc-300 font-medium">
              {tr(
                `Days to Encash (Max ${profile.leaveBalances.earned}d)`,
                `নগদায়নের দিন সংখ্যা (সর্বোচ্চ ${formatNum(profile.leaveBalances.earned)} দিন)`,
              )}
            </span>
            <input
              type="number"
              min={0}
              max={profile.leaveBalances.earned}
              value={encashDays}
              onChange={(e) =>
                setEncashDays(
                  Math.min(
                    profile.leaveBalances.earned,
                    Math.max(0, Number(e.target.value)),
                  ),
                )
              }
              className="w-24 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-right text-zinc-900 dark:text-white"
            />
          </div>
          <div className="p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
            <span className="text-xs text-zinc-600 dark:text-zinc-300">
              {tr("Estimated Payout", "আনুমানিক প্রদেয়")}
            </span>
            <span className="font-mono text-lg font-bold text-teal-700 dark:text-teal-400 tabular-nums">
              ৳{formatNum(estimatedEncashmentBdt)}
            </span>
          </div>
        </section>
      </div>

      {/* Country-Based Government & Company Holidays + ICS Sync */}
      <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
              {tr(
                "Country-Based Government & Corporate Holidays (2026)",
                "দেশভিত্তিক সরকারি ও প্রাতিষ্ঠানিক ছুটির তালিকা (২০২৬)",
              )}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Globe className="w-4 h-4 text-zinc-400 shrink-0" />
            <select
              value={selectedCountry}
              onChange={(e) => setSelectedCountry(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs font-medium text-zinc-950 dark:text-white"
            >
              {COUNTRY_HOLIDAY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleDownloadICS}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-teal-600/40 bg-teal-50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-300 text-xs font-semibold hover:bg-teal-100 dark:hover:bg-teal-900/40 whitespace-nowrap"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              <span>
                {tr("Export Calendar (.ics)", "ক্যালেন্ডার এক্সপোর্ট (.ics)")}
              </span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500 dark:text-zinc-400">
                <th className="py-2.5 pr-4 font-medium">
                  {tr("Date", "তারিখ")}
                </th>
                <th className="py-2.5 pr-4 font-medium">
                  {tr("Holiday Title", "ছুটির শিরোনাম")}
                </th>
                <th className="py-2.5 pr-4 font-medium">
                  {tr("Classification", "শ্রেণিবিভাগ")}
                </th>
                <th className="py-2.5 pr-4 font-medium">
                  {tr("Payroll", "বেতন অবস্থা")}
                </th>
                <th className="py-2.5 font-medium">{tr("Notes", "বিবরণ")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {countryHolidays.map((h) => (
                <tr
                  key={h.id}
                  className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                >
                  <td className="py-2.5 pr-4 font-mono text-xs text-zinc-700 dark:text-zinc-300 tabular-nums whitespace-nowrap">
                    {formatDate(h.date)}
                  </td>
                  <td className="py-2.5 pr-4 font-medium text-zinc-950 dark:text-white">
                    {h.title}
                  </td>
                  <td className="py-2.5 pr-4 text-xs text-zinc-600 dark:text-zinc-300">
                    {formatHolidayCategory(h.category)}
                  </td>
                  <td className="py-2.5 pr-4 text-xs text-teal-700 dark:text-teal-400 font-medium">
                    {h.isPaid
                      ? tr("Paid Holiday", "সবেতন ছুটি")
                      : tr("Optional", "ঐচ্ছিক")}
                  </td>
                  <td className="py-2.5 text-xs text-zinc-500 dark:text-zinc-400">
                    {h.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
