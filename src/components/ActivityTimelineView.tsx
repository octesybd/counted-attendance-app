import React, { useMemo, useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import {
  Activity,
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FileText,
  Monitor,
  Plus,
  SlidersHorizontal,
  Trash2,
  TrendingDown,
} from "lucide-react";
import {
  DEPARTMENTS_LIST,
  formatMinutesAsHours,
  getBangladeshDateKey,
} from "../data/bangladeshDefaults";
import { useLang } from "../data/i18n";
import { printUnicodePdfReport } from "../utils/bilingualPdf";
import type {
  ActivityCategory,
  ActivityLog,
  AppProductivityRule,
  AttendanceLog,
  UserProfile,
  WorkProject,
} from "../types";

interface ActivityTimelineViewProps {
  employees: UserProfile[];
  activities: ActivityLog[];
  attendanceLogs: AttendanceLog[];
  appRules?: AppProductivityRule[];
  projects?: WorkProject[];
  selectedEmployeeId: string;
  onSelectEmployee: (uid: string) => void;
  isManagerOrAdmin: boolean;
  onFlagSuspicious: (activityId: string, flagged: boolean) => Promise<void>;
  onApproveLog: (logId: string) => Promise<void>;
  onAddAppRule?: (rule: AppProductivityRule) => void;
  onDeleteAppRule?: (ruleId: string) => void;
  onAssignActivityProject?: (activityId: string, projectId: string) => void;
}

const CATEGORY_COLORS: Record<ActivityLog["category"], string> = {
  productive: "bg-teal-600 dark:bg-teal-500",
  communication: "bg-indigo-500",
  neutral: "bg-zinc-400",
  break: "bg-amber-500",
  idle: "bg-rose-500",
  unproductive: "bg-rose-700",
};

export const ActivityTimelineView: React.FC<ActivityTimelineViewProps> = ({
  employees,
  activities,
  attendanceLogs,
  appRules = [],
  projects = [],
  selectedEmployeeId,
  onSelectEmployee,
  isManagerOrAdmin,
  onFlagSuspicious,
  onApproveLog,
  onAddAppRule,
  onDeleteAppRule,
  onAssignActivityProject,
}) => {
  const { lang, isBn, tr, formatNum, formatDate, formatMinutes, formatDept } =
    useLang();
  const [lowHourThresholdMins, setLowHourThresholdMins] = useState(360);
  const [activityFilter, setActivityFilter] = useState<
    "all" | "productive" | "breaks" | "idle"
  >("all");
  const [newRulePattern, setNewRulePattern] = useState("");
  const [newRuleDept, setNewRuleDept] = useState("ALL");
  const [newRuleCat, setNewRuleCat] = useState<ActivityCategory>("productive");

  const todayKey = getBangladeshDateKey();

  const formatCategory = (cat: ActivityCategory | string): string => {
    switch (cat) {
      case "productive":
        return tr("Productive", "উৎপাদনশীল");
      case "communication":
        return tr("Communication", "যোগাযোগ");
      case "neutral":
        return tr("Neutral", "নিরপেক্ষ");
      case "break":
        return tr("Break", "বিরতি");
      case "idle":
        return tr("Idle", "নিষ্ক্রিয়");
      case "unproductive":
        return tr("Unproductive", "অনুৎপাদনশীল");
      default:
        return cat;
    }
  };

  const currentEmployee = useMemo(
    () => employees.find((e) => e.uid === selectedEmployeeId) || employees[0],
    [employees, selectedEmployeeId],
  );

  const resolveEffectiveCategory = (act: ActivityLog): ActivityCategory => {
    const dept = currentEmployee?.department || "ALL";
    const matched =
      appRules.find(
        (r) =>
          r.department === dept &&
          act.appName.toLowerCase().includes(r.pattern.toLowerCase()),
      ) ||
      appRules.find(
        (r) =>
          r.department === "ALL" &&
          act.appName.toLowerCase().includes(r.pattern.toLowerCase()),
      );
    return matched ? matched.category : act.category;
  };

  const empActivities = useMemo(
    () =>
      activities
        .filter((a) => !currentEmployee || a.userId === currentEmployee.uid)
        .map((a) => ({ ...a, effectiveCategory: resolveEffectiveCategory(a) })),
    [activities, currentEmployee, appRules],
  );

  const filteredEmpActivities = useMemo(() => {
    if (activityFilter === "all") return empActivities;
    if (activityFilter === "productive") {
      return empActivities.filter(
        (a) =>
          a.effectiveCategory === "productive" ||
          a.effectiveCategory === "communication",
      );
    }
    if (activityFilter === "breaks") {
      return empActivities.filter(
        (a) =>
          a.effectiveCategory === "break" || a.effectiveCategory === "neutral",
      );
    }
    return empActivities.filter(
      (a) =>
        a.effectiveCategory === "idle" ||
        a.effectiveCategory === "unproductive" ||
        a.flaggedSuspicious,
    );
  }, [empActivities, activityFilter]);

  const empAttendance = useMemo(
    () =>
      attendanceLogs.find(
        (l) =>
          currentEmployee &&
          l.userId === currentEmployee.uid &&
          l.date === todayKey,
      ) ||
      attendanceLogs.find(
        (l) => currentEmployee && l.userId === currentEmployee.uid,
      ),
    [attendanceLogs, currentEmployee, todayKey],
  );

  const totalBlockMinutes =
    empActivities.reduce((acc, a) => acc + a.durationMinutes, 0) || 1;
  const productiveMins = empActivities
    .filter(
      (a) =>
        a.effectiveCategory === "productive" ||
        a.effectiveCategory === "communication",
    )
    .reduce((acc, a) => acc + a.durationMinutes, 0);
  const idleMins = empActivities
    .filter(
      (a) =>
        a.effectiveCategory === "idle" ||
        a.effectiveCategory === "unproductive",
    )
    .reduce((acc, a) => acc + a.durationMinutes, 0);
  const breakMins = empActivities
    .filter((a) => a.effectiveCategory === "break")
    .reduce((acc, a) => acc + a.durationMinutes, 0);

  const isLowHoursFlag =
    (empAttendance?.activeMinutes ?? productiveMins) < lowHourThresholdMins;

  const screenshots = empActivities.filter((a) => a.screenshotUrl);

  const teamBottlenecks = useMemo(() => {
    const map = new Map<
      string,
      {
        appName: string;
        category: ActivityLog["category"];
        totalMins: number;
        users: Set<string>;
      }
    >();
    for (const act of activities) {
      const existing = map.get(act.appName);
      if (existing) {
        existing.totalMins += act.durationMinutes;
        existing.users.add(act.userName);
      } else {
        map.set(act.appName, {
          appName: act.appName,
          category: act.category,
          totalMins: act.durationMinutes,
          users: new Set([act.userName]),
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.totalMins - a.totalMins);
  }, [activities]);

  const teamEfficiencyRanking = useMemo(() => {
    return employees
      .filter((emp) => emp.status === "active")
      .map((emp) => {
        const empTodayLog = attendanceLogs.find(
          (l) => l.userId === emp.uid && l.date === todayKey,
        );
        const empActs = activities.filter((a) => a.userId === emp.uid);
        const actMins =
          empTodayLog?.activeMinutes ??
          empActs
            .filter(
              (a) =>
                a.category === "productive" || a.category === "communication",
            )
            .reduce((s, a) => s + a.durationMinutes, 0);
        const idleMin =
          empTodayLog?.idleMinutes ??
          empActs
            .filter(
              (a) => a.category === "idle" || a.category === "unproductive",
            )
            .reduce((s, a) => s + a.durationMinutes, 0);
        const total = actMins + idleMin;
        const efficiencyPct =
          total > 0 ? Math.round((actMins / total) * 100) : 0;
        const flaggedCount = empActs.filter((a) => a.flaggedSuspicious).length;
        return {
          emp,
          activeMins: actMins,
          idleMins: idleMin,
          breakMins: empTodayLog?.breakMinutes ?? 0,
          efficiencyPct,
          flaggedCount,
          lowHourAlert: actMins > 0 && actMins < lowHourThresholdMins,
        };
      })
      .sort(
        (a, b) =>
          b.efficiencyPct - a.efficiencyPct || b.activeMins - a.activeMins,
      );
  }, [employees, attendanceLogs, activities, todayKey, lowHourThresholdMins]);

  const handleAddRuleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRulePattern.trim() || !onAddAppRule) return;
    onAddAppRule({
      id: `rule_${Date.now()}`,
      pattern: newRulePattern.trim(),
      department: newRuleDept,
      category: newRuleCat,
    });
    setNewRulePattern("");
  };

  const handleExportScorecardPDF = () => {
    if (isBn) {
      printUnicodePdfReport({
        lang: "bn",
        title: "Counted সাপ্তাহিক উৎপাদনশীলতা ও কমপ্লায়েন্স স্কোরকার্ড",
        subtitle: `প্রস্তুতকৃত: ${formatDate(todayKey)} (Asia/Dhaka) · পাওয়ার্ড বাই অক্টেসি`,
        columns: [
          "কর্মচারী",
          "বিভাগ",
          "সক্রিয় সময়",
          "বিরতির সময়",
          "নিষ্ক্রিয় সময়",
          "ফোকাস স্কোর",
        ],
        rows: teamEfficiencyRanking.map((r) => [
          r.emp.displayName,
          formatDept(r.emp.department),
          formatMinutes(r.activeMins),
          `${formatNum(r.breakMins)} মি.`,
          `${formatNum(r.idleMins)} মি.`,
          r.activeMins > 0 ? `${formatNum(r.efficiencyPct)}%` : "--",
        ]),
        summaryLines: [
          `মোট মূল্যায়নকৃত কর্মী: ${formatNum(teamEfficiencyRanking.length)} জন`,
        ],
      });
      return;
    }

    const doc = new jsPDF({
      orientation: "portrait",
      unit: "pt",
      format: "a4",
    });
    doc.setFontSize(16);
    doc.setTextColor(15, 118, 110);
    doc.text("Counted Weekly Productivity & Compliance Scorecard", 40, 44);
    doc.setFontSize(9.5);
    doc.setTextColor(82, 82, 91);
    doc.text(`Generated ${todayKey} (Asia/Dhaka) · Powered by Octesy`, 40, 62);

    autoTable(doc, {
      startY: 82,
      head: [
        [
          "Employee",
          "Department",
          "Active Time",
          "Break Time",
          "Idle Time",
          "Focus Score",
        ],
      ],
      body: teamEfficiencyRanking.map((r) => [
        r.emp.displayName,
        r.emp.department,
        formatMinutesAsHours(r.activeMins),
        `${r.breakMins}m`,
        `${r.idleMins}m`,
        r.activeMins > 0 ? `${r.efficiencyPct}%` : "--",
      ]),
      headStyles: { fillColor: [15, 118, 110], textColor: [255, 255, 255] },
    });
    doc.save(`Counted_Productivity_Scorecard_${todayKey}.pdf`);
  };

  const handleExportScorecardExcel = () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(
      teamEfficiencyRanking.map((r) => ({
        [tr("Employee", "কর্মচারী")]: r.emp.displayName,
        [tr("Code", "কোড")]: r.emp.employeeCode,
        [tr("Department", "বিভাগ")]: formatDept(r.emp.department),
        [tr("Active Time", "সক্রিয় সময়")]:
          lang === "bn"
            ? formatMinutes(r.activeMins)
            : formatMinutesAsHours(r.activeMins),
        [tr("Break (mins)", "বিরতি (মি.)")]: r.breakMins,
        [tr("Idle (mins)", "নিষ্ক্রিয় (মি.)")]: r.idleMins,
        [tr("Focus Efficiency (%)", "ফোকাস দক্ষতা (%)")]: r.efficiencyPct,
      })),
    );
    XLSX.utils.book_append_sheet(wb, ws, "Scorecard");
    XLSX.writeFile(wb, `Counted_Productivity_Scorecard_${todayKey}.xlsx`);
  };

  return (
    <div className="space-y-6">
      {/* Header & Employee Selector */}
      <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-white">
              {tr(
                "Apps, Project Billing & Weekly Scorecards",
                "অ্যাপ ব্যবহার, প্রজেক্ট বিলিং ও সাপ্তাহিক স্কোরকার্ড",
              )}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {tr(
                "See the work behind each person's hours, classify app productivity rules by department, and tag project hours.",
                "প্রতিটি কর্মীর কর্মঘণ্টার বিস্তারিত দেখুন, বিভাগ অনুযায়ী অ্যাপের নিয়ম নির্ধারণ করুন এবং প্রজেক্টে সময় ট্যাগ করুন।",
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={currentEmployee?.uid || ""}
              onChange={(e) => onSelectEmployee(e.target.value)}
              className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs font-medium text-zinc-950 dark:text-white"
            >
              {employees.map((emp) => (
                <option key={emp.uid} value={emp.uid}>
                  {emp.displayName} — {formatDept(emp.department)}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleExportScorecardExcel}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-teal-600" />
              <span>{tr("Scorecard Excel", "স্কোরকার্ড এক্সেল")}</span>
            </button>
            <button
              type="button"
              onClick={handleExportScorecardPDF}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-800 text-white text-xs font-medium hover:opacity-90 whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{tr("Scorecard PDF", "স্কোরকার্ড পিডিএফ")}</span>
            </button>

            {isManagerOrAdmin &&
              empAttendance &&
              empAttendance.approvalStatus === "pending" && (
                <button
                  onClick={() => void onApproveLog(empAttendance.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-xs font-medium whitespace-nowrap"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {tr("Approve Day Log", "দিনের লগ অনুমোদন")}
                </button>
              )}
          </div>
        </div>

        {/* Summary Metrics & Low Hour Alert */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              {tr("Productive App Time", "উৎপাদনশীল অ্যাপ সময়")}
            </div>
            <div className="mt-1 font-mono text-xl font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
              {formatMinutes(empAttendance?.activeMinutes ?? productiveMins)}
            </div>
          </div>
          <div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              {tr("Break & Meal Compliance", "বিরতি ও খাবারের সময়")}
            </div>
            <div className="mt-1 font-mono text-xl font-semibold text-zinc-950 dark:text-white tabular-nums">
              {formatNum(empAttendance?.breakMinutes ?? breakMins)}{" "}
              {tr("m", "মি.")}
            </div>
          </div>
          <div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              {tr("Idle / Inactive Periods", "নিষ্ক্রিয় / অলস সময়")}
            </div>
            <div className="mt-1 font-mono text-xl font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
              {formatNum(empAttendance?.idleMinutes ?? idleMins)}{" "}
              {tr("m", "মি.")}
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>{tr("Low-Hours Rule", "ন্যূনতম ঘণ্টার নিয়ম")}</span>
              <select
                value={lowHourThresholdMins}
                onChange={(e) =>
                  setLowHourThresholdMins(Number(e.target.value))
                }
                className="font-mono bg-transparent text-zinc-700 dark:text-zinc-300"
              >
                <option value={240}>
                  &lt; {formatNum(4)}
                  {tr("h", " ঘ.")}
                </option>
                <option value={360}>
                  &lt; {formatNum(6)}
                  {tr("h", " ঘ.")}
                </option>
                <option value={450}>
                  &lt; {formatNum(7.5)}
                  {tr("h", " ঘ.")}
                </option>
              </select>
            </div>
            <div
              className={`mt-1 text-sm font-semibold flex items-center gap-1.5 ${
                isLowHoursFlag
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-teal-700 dark:text-teal-400"
              }`}
            >
              {isLowHoursFlag ? (
                <>
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    {tr("Below", "কম")} {formatMinutes(lowHourThresholdMins)}
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{tr("Compliant", "নীতিমালা সম্মত")}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Visual Segmented Timeline Bar */}
        <div className="space-y-2 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span>
              {tr(
                "Shift Activity Timeline (09:00 – 18:00 BST)",
                "শিফট অ্যাক্টিভিটি টাইমলাইন (০৯:০০ – ১৮:০০ BST)",
              )}
            </span>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-teal-600" />{" "}
                {tr("Productive", "উৎপাদনশীল")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-amber-500" />{" "}
                {tr("Meal Break", "বিরতি")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-rose-500" />{" "}
                {tr("Idle / Unproductive", "নিষ্ক্রিয় / অনুৎপাদনশীল")}
              </span>
            </div>
          </div>

          <div className="h-7 w-full rounded-lg overflow-hidden bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex">
            {empActivities.length === 0 ? (
              <div className="w-full h-full flex items-center justify-center text-xs text-zinc-400">
                {tr(
                  "No desktop timeline blocks logged yet for this employee.",
                  "এই কর্মীর কোনো ডেস্কটপ টাইমলাইন ব্লক এখনো লগ হয়নি।",
                )}
              </div>
            ) : (
              empActivities.map((act) => {
                const widthPct = Math.max(
                  8,
                  (act.durationMinutes / totalBlockMinutes) * 100,
                );
                return (
                  <div
                    key={act.id}
                    style={{ width: `${widthPct}%` }}
                    title={`${act.appName} (${formatNum(act.startTime)}–${formatNum(act.endTime)}, ${formatNum(act.durationMinutes)}${tr("m", " মি.")})`}
                    className={`${CATEGORY_COLORS[act.effectiveCategory]} h-full border-r border-white/25 dark:border-zinc-900/40 transition-opacity hover:opacity-85`}
                  />
                );
              })
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Application Usage & Project Tagging */}
        <section className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <Monitor className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                {tr(
                  "Individual App & Project Time Tagging",
                  "ব্যক্তিগত অ্যাপ ও প্রজেক্ট সময় ট্যাগিং",
                )}
              </h3>
            </div>
            <div className="inline-flex items-center gap-1 p-0.5 bg-zinc-100 dark:bg-zinc-950 rounded-lg">
              {(
                [
                  { id: "all", label: tr("All", "সকল") },
                  { id: "productive", label: tr("Productive", "উৎপাদনশীল") },
                  { id: "breaks", label: tr("Breaks", "বিরতি") },
                  {
                    id: "idle",
                    label: tr("Idle & Flagged", "নিষ্ক্রিয় ও ফ্ল্যাগড"),
                  },
                ] as const
              ).map((tab) => (
                <button
                  type="button"
                  key={tab.id}
                  onClick={() => setActivityFilter(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    activityFilter === tab.id
                      ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                      : "text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredEmpActivities.length === 0 ? (
            <div className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
              {empActivities.length === 0
                ? tr(
                    'Use "Log Snapshot" in the Time Terminal to record workstation activity.',
                    'ওয়ার্কস্টেশন অ্যাক্টিভিটি লগ করতে টাইম টার্মিনালে "স্ন্যাপশট লগ করুন" ব্যবহার করুন।',
                  )
                : tr(
                    "No timeline blocks match the selected category filter.",
                    "নির্বাচিত ফিল্টারে কোনো টাইমলাইন ব্লক পাওয়া যায়নি।",
                  )}
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {filteredEmpActivities.map((act) => (
                <div
                  key={act.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5 flex-1">
                    <div className="flex items-center gap-2 text-sm font-medium text-zinc-950 dark:text-white">
                      <Activity className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span className="truncate">{act.appName}</span>
                      {act.flaggedSuspicious && (
                        <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                          · {tr("Flagged Anomaly", "অসঙ্গতি চিহ্নিত")}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                      {act.windowTitle} ·{" "}
                      <span>{formatCategory(act.effectiveCategory)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {projects.length > 0 && onAssignActivityProject && (
                      <select
                        aria-label={`${tr("Project for", "প্রজেক্ট:")} ${act.appName}`}
                        value={act.projectId || ""}
                        onChange={(e) =>
                          onAssignActivityProject(act.id, e.target.value)
                        }
                        className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-[11px] text-zinc-700 dark:text-zinc-200 max-w-[140px]"
                      >
                        <option value="">
                          {tr(
                            "Internal / Non-Billable",
                            "অভ্যন্তরীণ / নন-বিলেবল",
                          )}
                        </option>
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.code}
                          </option>
                        ))}
                      </select>
                    )}

                    <div className="text-right font-mono text-xs text-zinc-700 dark:text-zinc-300 tabular-nums">
                      <div>
                        {formatNum(act.durationMinutes)} {tr("m", "মি.")}
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        {formatNum(act.startTime)}–{formatNum(act.endTime)}
                      </div>
                    </div>

                    {isManagerOrAdmin && (
                      <button
                        type="button"
                        onClick={() =>
                          void onFlagSuspicious(act.id, !act.flaggedSuspicious)
                        }
                        className={`px-2 py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                          act.flaggedSuspicious
                            ? "border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400"
                            : "border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                        }`}
                      >
                        {act.flaggedSuspicious
                          ? tr("Clear", "পরিষ্কার")
                          : tr("Flag", "ফ্ল্যাগ")}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* App Productivity Rules Engine */}
        <section className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                {tr(
                  "App Productivity Rules Engine",
                  "অ্যাপ উৎপাদনশীলতা নিয়ম ইঞ্জিন",
                )}
              </h3>
            </div>
            <span className="font-mono text-xs text-zinc-500">
              {formatNum(appRules.length)} {tr("rules", "টি নিয়ম")}
            </span>
          </div>

          {isManagerOrAdmin && onAddAppRule && (
            <form
              onSubmit={handleAddRuleSubmit}
              className="space-y-2.5 text-xs"
            >
              <input
                type="text"
                required
                value={newRulePattern}
                onChange={(e) => setNewRulePattern(e.target.value)}
                placeholder={tr(
                  "App / domain keyword (e.g., Figma, YouTube)...",
                  "অ্যাপ বা ডোমেইনের নাম (যেমন Figma, YouTube)...",
                )}
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white"
              />
              <div className="flex gap-2">
                <select
                  value={newRuleDept}
                  onChange={(e) => setNewRuleDept(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200"
                >
                  <option value="ALL">
                    {tr("All Departments", "সকল বিভাগ")}
                  </option>
                  {DEPARTMENTS_LIST.map((d) => (
                    <option key={d} value={d}>
                      {formatDept(d)}
                    </option>
                  ))}
                </select>
                <select
                  value={newRuleCat}
                  onChange={(e) =>
                    setNewRuleCat(e.target.value as ActivityCategory)
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200"
                >
                  <option value="productive">
                    {tr("Productive", "উৎপাদনশীল")}
                  </option>
                  <option value="communication">
                    {tr("Communication", "যোগাযোগ")}
                  </option>
                  <option value="neutral">{tr("Neutral", "নিরপেক্ষ")}</option>
                  <option value="unproductive">
                    {tr("Unproductive", "অনুৎপাদনশীল")}
                  </option>
                </select>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-700 text-white font-semibold whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{tr("Add", "যোগ")}</span>
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs max-h-60 overflow-y-auto pr-1">
            {appRules.map((rule) => (
              <div
                key={rule.id}
                className="py-2 flex items-center justify-between gap-2"
              >
                <div>
                  <span className="font-semibold text-zinc-900 dark:text-white">
                    {rule.pattern}
                  </span>
                  <span className="ml-2 text-zinc-500">
                    ·{" "}
                    {rule.department === "ALL"
                      ? tr("All Departments", "সকল বিভাগ")
                      : formatDept(rule.department)}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`font-semibold ${
                      rule.category === "productive"
                        ? "text-teal-700 dark:text-teal-400"
                        : rule.category === "unproductive"
                          ? "text-rose-600"
                          : "text-zinc-500"
                    }`}
                  >
                    {formatCategory(rule.category)}
                  </span>
                  {isManagerOrAdmin && onDeleteAppRule && (
                    <button
                      type="button"
                      onClick={() => onDeleteAppRule(rule.id)}
                      className="text-zinc-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Captures, Team Bottlenecks & Scorecards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                {tr("Workstation Captures", "ওয়ার্কস্টেশন ক্যাপচার")} (
                {formatNum(screenshots.length)})
              </h3>
            </div>
            <Briefcase className="w-4 h-4 text-zinc-400" />
          </div>

          {screenshots.length === 0 ? (
            <div className="py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
              {tr(
                "No periodic captures recorded for this employee yet.",
                "এই কর্মীর কোনো স্ক্রিন ক্যাপচার এখনো সংরক্ষিত হয়নি।",
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {screenshots.slice(0, 2).map((shot) => (
                <div
                  key={shot.id}
                  className="rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950"
                >
                  <div className="aspect-video bg-zinc-900 overflow-hidden">
                    <img
                      src={shot.screenshotUrl}
                      alt={`${shot.appName} workstation capture`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-2.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-950 dark:text-white truncate">
                      {shot.appName}
                    </span>
                    <span className="font-mono text-zinc-500 tabular-nums shrink-0">
                      {formatNum(shot.startTime)} BST
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                {tr(
                  "Team Bottleneck Monitor & Efficiency Scorecard",
                  "দলের প্রতিবন্ধকতা ও দক্ষতা স্কোরকার্ড",
                )}
              </h3>
            </div>
            <span className="font-mono text-xs text-zinc-500">
              {formatNum(teamEfficiencyRanking.length)}{" "}
              {tr("active", "জন সক্রিয়")}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {teamBottlenecks.slice(0, 4).map((item) => {
              const isBottleneck =
                item.category === "idle" || item.category === "unproductive";
              return (
                <div
                  key={item.appName}
                  className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-zinc-950 dark:text-white truncate">
                      {item.appName}
                    </div>
                    <div className="text-zinc-500">
                      {formatCategory(item.category)} ·{" "}
                      {formatNum(item.users.size)} {tr("staff", "জন কর্মী")}
                    </div>
                  </div>
                  <div
                    className={`font-mono font-semibold tabular-nums shrink-0 ${
                      isBottleneck
                        ? "text-rose-600"
                        : "text-teal-700 dark:text-teal-400"
                    }`}
                  >
                    {formatMinutes(item.totalMins)}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 pt-2">
            {teamEfficiencyRanking.map((row) => (
              <div
                key={row.emp.uid}
                className="py-2 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-zinc-950 dark:text-white truncate">
                    {row.emp.displayName}
                  </div>
                  <div className="text-[11px] text-zinc-500 font-mono tabular-nums">
                    {formatMinutes(row.activeMins)} {tr("active", "সক্রিয়")} ·{" "}
                    {formatNum(row.idleMins)}
                    {tr("m idle", " মি. নিষ্ক্রিয়")}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
                    {row.activeMins > 0
                      ? `${formatNum(row.efficiencyPct)}%`
                      : "--"}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectEmployee(row.emp.uid)}
                    className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 text-[11px] font-medium"
                  >
                    {tr("Inspect", "পরীক্ষা")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
