import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
import * as XLSX from "xlsx";
import {
  ArrowLeftRight,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  FastForward,
  FileSpreadsheet,
  Layers,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import {
  addMonths,
  DEPARTMENTS_LIST,
  getBangladeshDateKey,
  getMonthDates,
  getMonthHorizon,
  makeDefaultWeeklyPattern,
  parseShiftTimeToMinutes,
  resolveEmployeeRosterForDate,
  WEEKDAYS_BD,
} from "../data/bangladeshDefaults";
import { useLang } from "../data/i18n";
import type {
  RosterOverrideRequest,
  ShiftSwapPost,
  ShiftTemplate,
  UserProfile,
  WeekdayKey,
  WeeklyPattern,
  WeeklyRosterPlan,
} from "../types";

function computeRestHoursBetweenShifts(
  prevTpl: ShiftTemplate | null,
  nextTpl: ShiftTemplate | null,
): number | null {
  if (!prevTpl || !nextTpl) return null;
  const prevStart = parseShiftTimeToMinutes(prevTpl.startTime);
  let prevEnd = parseShiftTimeToMinutes(prevTpl.endTime);
  if (prevEnd <= prevStart) prevEnd += 24 * 60; // overnight shift ends next day
  const nextStart = 24 * 60 + parseShiftTimeToMinutes(nextTpl.startTime);
  const gapMins = nextStart - prevEnd;
  return Number((gapMins / 60).toFixed(1));
}

interface RosterPlannerViewProps {
  employees: UserProfile[];
  activeOperator: UserProfile;
  isManagerOrAdmin: boolean;
  canManageRoster: boolean;
  shiftTemplates: ShiftTemplate[];
  rosterPlans: WeeklyRosterPlan[];
  rosterOverrides: RosterOverrideRequest[];
  shiftSwaps?: ShiftSwapPost[];
  activeMonthAnchor: string;
  onAdvanceAnchorMonth: (nextMonthYm: string) => void;
  onCreateShiftTemplate: (tpl: ShiftTemplate) => void;
  onDeleteShiftTemplate: (id: string) => void;
  onSaveWeeklyRoster: (plan: WeeklyRosterPlan) => void;
  onDecideWeeklyRoster: (
    planId: string,
    decision: "approved" | "rejected",
  ) => void;
  onRequestTempOverride: (req: RosterOverrideRequest) => void;
  onDecideTempOverride: (
    overrideId: string,
    decision: "approved" | "rejected",
  ) => void;
  onCreateShiftSwap?: (post: ShiftSwapPost) => void;
  onClaimShiftSwap?: (swapId: string, claimer: UserProfile) => void;
  onDecideShiftSwap?: (
    swapId: string,
    decision: "approved" | "rejected",
  ) => void;
}

const TONE_BORDER_MAP: Record<ShiftTemplate["colorTone"], string> = {
  teal: "border-teal-300 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/30 text-teal-800 dark:text-teal-300",
  amber:
    "border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300",
  indigo:
    "border-indigo-300 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-800 dark:text-indigo-300",
  rose: "border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300",
  zinc: "border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200",
};

export const RosterPlannerView: React.FC<RosterPlannerViewProps> = ({
  employees,
  activeOperator,
  isManagerOrAdmin,
  canManageRoster,
  shiftTemplates,
  rosterPlans,
  rosterOverrides,
  shiftSwaps = [],
  activeMonthAnchor,
  onAdvanceAnchorMonth,
  onCreateShiftTemplate,
  onDeleteShiftTemplate,
  onSaveWeeklyRoster,
  onDecideWeeklyRoster,
  onRequestTempOverride,
  onDecideTempOverride,
  onCreateShiftSwap,
  onClaimShiftSwap,
  onDecideShiftSwap,
}) => {
  const {
    tr,
    formatNum,
    formatMonth,
    formatDate,
    formatWeekday,
    formatStatus,
    formatDept,
  } = useLang();
  const realCurrentMonth = getBangladeshDateKey().slice(0, 7);
  const horizonMonths = useMemo(
    () => getMonthHorizon(activeMonthAnchor),
    [activeMonthAnchor],
  );

  const [subTab, setSubTab] = useState<
    "calendar" | "builder" | "templates" | "marketplace" | "approvals"
  >("calendar");
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(0);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>(
    employees.find((e) => e.uid !== activeOperator.uid)?.uid ||
      activeOperator.uid,
  );
  const [selectedDateForSwap, setSelectedDateForSwap] = useState<string>(
    getBangladeshDateKey(),
  );
  const [swapShiftId, setSwapShiftId] = useState<string>(
    shiftTemplates[1]?.id || shiftTemplates[0]?.id || "OFF",
  );
  const [swapReason, setSwapReason] = useState<string>("");

  // Marketplace form state
  const [mktDate, setMktDate] = useState<string>(getBangladeshDateKey());
  const [mktOfferedId, setMktOfferedId] = useState<string>(
    shiftTemplates[0]?.id || "shift_it_morning",
  );
  const [mktWantedId, setMktWantedId] = useState<string>(
    shiftTemplates[1]?.id || shiftTemplates[0]?.id || "shift_admin_evening",
  );
  const [mktReason, setMktReason] = useState<string>("");

  // Weekly Roster Builder state
  const [builderTargetType, setBuilderTargetType] = useState<
    "department" | "employee"
  >(isManagerOrAdmin ? "department" : "employee");
  const [builderDept, setBuilderDept] = useState<string>(DEPARTMENTS_LIST[0]);
  const [builderEmpId, setBuilderEmpId] = useState<string>(activeOperator.uid);
  const [builderStartMonth, setBuilderStartMonth] =
    useState<string>(activeMonthAnchor);
  const [builderPattern, setBuilderPattern] = useState<WeeklyPattern>(() =>
    makeDefaultWeeklyPattern(
      shiftTemplates[0]?.id || "shift_corporate_day",
      false,
    ),
  );
  const [builderNotes, setBuilderNotes] = useState("");

  // Shift Template Creator state
  const [tplName, setTplName] = useState("");
  const [tplCode, setTplCode] = useState("");
  const [tplDeptTag, setTplDeptTag] = useState<string>("All Departments");
  const [tplStart, setTplStart] = useState("09:00");
  const [tplEnd, setTplEnd] = useState("18:00");
  const [tplGrace, setTplGrace] = useState(15);
  const [tplBreak, setTplBreak] = useState(60);
  const [tplOt, setTplOt] = useState(1.5);
  const [tplTone, setTplTone] = useState<ShiftTemplate["colorTone"]>("teal");

  const focusedMonth = horizonMonths[selectedMonthIdx] || horizonMonths[0];
  const focusedEmployee =
    employees.find((e) => e.uid === selectedEmployeeId) ||
    employees[0] ||
    activeOperator;

  const monthDates = useMemo(() => getMonthDates(focusedMonth), [focusedMonth]);

  const resolvedMonthDays = useMemo(() => {
    return monthDates.map((dateKey) =>
      resolveEmployeeRosterForDate({
        employee: focusedEmployee,
        dateKey,
        activeMonthAnchor,
        shiftTemplates,
        rosterPlans,
        overrides: rosterOverrides,
      }),
    );
  }, [
    monthDates,
    focusedEmployee,
    activeMonthAnchor,
    shiftTemplates,
    rosterPlans,
    rosterOverrides,
  ]);

  const leadingEmptyCells = useMemo(() => {
    if (monthDates.length === 0) return 0;
    const firstWeekday = resolvedMonthDays[0]?.weekday || "Sun";
    return WEEKDAYS_BD.indexOf(firstWeekday);
  }, [monthDates, resolvedMonthDays]);

  const pendingPlans = useMemo(
    () => rosterPlans.filter((p) => p.approvalStatus === "pending"),
    [rosterPlans],
  );
  const pendingOverrides = useMemo(
    () => rosterOverrides.filter((o) => o.approvalStatus === "pending"),
    [rosterOverrides],
  );
  const pendingMarketplaceSwaps = useMemo(
    () => shiftSwaps.filter((s) => s.status === "pending-approval"),
    [shiftSwaps],
  );
  const totalPendingRosterApprovals =
    pendingPlans.length +
    pendingOverrides.length +
    pendingMarketplaceSwaps.length;

  const tempOverridesInMonth = useMemo(
    () => resolvedMonthDays.filter((d) => d.isTemporary).length,
    [resolvedMonthDays],
  );

  // Bangladesh Labor Law Fatigue Guard (< 11h consecutive rest between shifts)
  const fatigueWarningsInMonth = useMemo(() => {
    const warnings: {
      prevDate: string;
      date: string;
      restHours: number;
      detail: string;
    }[] = [];
    for (let i = 1; i < resolvedMonthDays.length; i += 1) {
      const prev = resolvedMonthDays[i - 1];
      const curr = resolvedMonthDays[i];
      const gap = computeRestHoursBetweenShifts(
        prev.shiftTemplate,
        curr.shiftTemplate,
      );
      if (gap !== null && gap < 11) {
        warnings.push({
          prevDate: prev.date,
          date: curr.date,
          restHours: gap,
          detail: `${prev.shiftTemplate?.code} → ${curr.shiftTemplate?.code} (${formatNum(gap)} ${tr("h rest", "ঘণ্টা বিরতি")})`,
        });
      }
    }
    return warnings;
  }, [resolvedMonthDays, formatNum, tr]);

  const builderFatigueWarnings = useMemo(() => {
    const warnings: string[] = [];
    for (let i = 0; i < WEEKDAYS_BD.length; i += 1) {
      const currDay = WEEKDAYS_BD[i];
      const nextDay = WEEKDAYS_BD[(i + 1) % WEEKDAYS_BD.length];
      const currTpl =
        shiftTemplates.find((s) => s.id === builderPattern[currDay]) || null;
      const nextTpl =
        shiftTemplates.find((s) => s.id === builderPattern[nextDay]) || null;
      const gap = computeRestHoursBetweenShifts(currTpl, nextTpl);
      if (gap !== null && gap < 11) {
        warnings.push(
          `${formatWeekday(currDay)} (${currTpl?.code}) → ${formatWeekday(nextDay)} (${nextTpl?.code}): ${formatNum(gap)}${tr("h rest (<11h min)", " ঘণ্টা বিরতি (সর্বনিম্ন ১১ ঘণ্টা)")}`,
        );
      }
    }
    return warnings;
  }, [builderPattern, shiftTemplates, formatWeekday, formatNum, tr]);

  // Department Coverage Minimums check for focused month & builder department
  const departmentCoverageWarnings = useMemo(() => {
    const dept = focusedEmployee.department;
    const deptStaff = employees.filter(
      (e) => e.status === "active" && e.department === dept,
    );
    if (deptStaff.length === 0) return [];
    const understaffedDays: { date: string; scheduled: number }[] = [];
    monthDates.slice(0, 14).forEach((dateKey) => {
      const wd = resolvedMonthDays.find((d) => d.date === dateKey)?.weekday;
      if (wd === "Fri" || wd === "Sat") return;
      let scheduled = 0;
      deptStaff.forEach((emp) => {
        const res = resolveEmployeeRosterForDate({
          employee: emp,
          dateKey,
          activeMonthAnchor,
          shiftTemplates,
          rosterPlans,
          overrides: rosterOverrides,
        });
        if (res.shiftTemplate) scheduled += 1;
      });
      if (scheduled < 2) {
        understaffedDays.push({ date: dateKey, scheduled });
      }
    });
    return understaffedDays;
  }, [
    focusedEmployee.department,
    employees,
    monthDates,
    resolvedMonthDays,
    activeMonthAnchor,
    shiftTemplates,
    rosterPlans,
    rosterOverrides,
  ]);

  const handleSubmitMarketplaceSwap = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateShiftSwap || !mktReason.trim()) return;
    onCreateShiftSwap({
      id: `swap_${Date.now()}`,
      requesterId: activeOperator.uid,
      requesterName: activeOperator.displayName,
      department: activeOperator.department,
      date: mktDate,
      offeredShiftId: mktOfferedId,
      wantedShiftId: mktWantedId,
      reason: mktReason.trim(),
      status: "open",
    });
    setMktReason("");
  };

  const handleSubmitTempSwap = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDateForSwap || !swapReason.trim()) return;
    const currentResolved = resolveEmployeeRosterForDate({
      employee: focusedEmployee,
      dateKey: selectedDateForSwap,
      activeMonthAnchor,
      shiftTemplates,
      rosterPlans,
      overrides: rosterOverrides,
    });
    const req: RosterOverrideRequest = {
      id: `ovr_${Date.now()}_${focusedEmployee.uid}`,
      userId: focusedEmployee.uid,
      userName: focusedEmployee.displayName,
      department: focusedEmployee.department,
      date: selectedDateForSwap,
      originalShiftId: currentResolved.shiftId,
      requestedShiftId: swapShiftId,
      reason: swapReason.trim(),
      isTemporary: true,
      approvalStatus:
        isManagerOrAdmin && canManageRoster ? "approved" : "pending",
      reviewedBy:
        isManagerOrAdmin && canManageRoster
          ? activeOperator.displayName
          : undefined,
      createdAtIso: new Date().toISOString(),
    };
    onRequestTempOverride(req);
    setSwapReason("");
  };

  const handleCreateTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplName.trim()) return;
    const id = `shift_${Date.now()}`;
    const generatedCode =
      tplCode.trim().toUpperCase() ||
      tplName
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "-")
        .slice(0, 8);
    onCreateShiftTemplate({
      id,
      name: tplName.trim(),
      code: generatedCode,
      departmentTag: tplDeptTag,
      startTime: tplStart,
      endTime: tplEnd,
      graceMinutes: tplGrace,
      breakMinutes: tplBreak,
      overtimeMultiplier: tplOt,
      colorTone: tplTone,
    });
    setTplName("");
    setTplCode("");
  };

  const handlePublishWeeklyRoster = (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveType =
      isManagerOrAdmin && canManageRoster ? builderTargetType : "employee";
    const targetEmp =
      employees.find(
        (emp) =>
          emp.uid === (isManagerOrAdmin ? builderEmpId : activeOperator.uid),
      ) || activeOperator;

    const targetId =
      effectiveType === "department" ? builderDept : targetEmp.uid;
    const targetLabel =
      effectiveType === "department"
        ? `${builderDept} (Department)`
        : targetEmp.displayName;
    const dept =
      effectiveType === "department" ? builderDept : targetEmp.department;

    const plan: WeeklyRosterPlan = {
      id: `roster_${effectiveType}_${targetId}_${Date.now()}`,
      targetType: effectiveType,
      targetId,
      targetLabel,
      department: dept,
      weeklyPattern: { ...builderPattern },
      startMonth: builderStartMonth,
      horizonAnchorMonth: builderStartMonth,
      createdBy: activeOperator.displayName,
      createdByRole: activeOperator.role,
      approvalStatus:
        isManagerOrAdmin && canManageRoster ? "approved" : "pending",
      approvedBy:
        isManagerOrAdmin && canManageRoster
          ? activeOperator.displayName
          : undefined,
      notes:
        builderNotes.trim() ||
        `${tr("Weekly pattern auto-expanded for", "সাপ্তাহিক রোস্টার স্বয়ংক্রিয়ভাবে সম্প্রসারিত হয়েছে:")} ${formatMonth(builderStartMonth)} ${tr("through", "থেকে")} ${formatMonth(addMonths(builderStartMonth, 2))}.`,
      updatedAtIso: new Date().toISOString(),
    };
    onSaveWeeklyRoster(plan);
    setBuilderNotes("");
    setSubTab("calendar");
    if (effectiveType === "employee") {
      setSelectedEmployeeId(targetEmp.uid);
    }
  };

  const handleExport3MonthRosterExcel = () => {
    const rows: Record<string, string>[] = [];
    horizonMonths.forEach((ym) => {
      const dates = getMonthDates(ym);
      dates.forEach((dateKey) => {
        const res = resolveEmployeeRosterForDate({
          employee: focusedEmployee,
          dateKey,
          activeMonthAnchor,
          shiftTemplates,
          rosterPlans,
          overrides: rosterOverrides,
        });
        rows.push({
          [tr("Employee", "কর্মচারী")]: focusedEmployee.displayName,
          [tr("Code", "কোড")]: focusedEmployee.employeeCode,
          [tr("Department", "বিভাগ")]: formatDept(focusedEmployee.department),
          [tr("Month", "মাস")]: formatMonth(ym),
          [tr("Date", "তারিখ")]: dateKey,
          [tr("Weekday", "বার")]: formatWeekday(res.weekday),
          [tr("Shift", "শিফট")]: res.shiftTemplate
            ? res.shiftTemplate.name
            : tr("Weekly Off", "সাপ্তাহিক ছুটি"),
          [tr("Timing", "সময়সূচি")]: res.shiftTemplate
            ? `${res.shiftTemplate.startTime} - ${res.shiftTemplate.endTime} BST`
            : tr("OFF", "ছুটি"),
          [tr("AssignmentType", "বরাদ্দের ধরন")]: res.isTemporary
            ? tr("TEMPORARY SWAP", "সাময়িক পরিবর্তন")
            : res.source.replace("-", " ").toUpperCase(),
        });
      });
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(
      wb,
      ws,
      tr("3-Month Rolling Roster", "৩-মাসের রোলিং রোস্টার"),
    );
    XLSX.writeFile(
      wb,
      `Counted_Roster_${focusedEmployee.employeeCode}_${activeMonthAnchor}.xlsx`,
    );
  };

  return (
    <div className="space-y-6">
      {/* Executive Header + Rolling 3-Month Horizon Stepper */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-teal-700 dark:text-teal-400">
            <CalendarDays className="w-3.5 h-3.5 shrink-0" />
            <span>
              {tr("Rolling 3-Month Window:", "রোলিং ৩-মাসের সময়সীমা:")}{" "}
              {formatMonth(horizonMonths[0])} → {formatMonth(horizonMonths[2])}
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
            {tr(
              "Monthly & 3-Month Rolling Shift Roster",
              "মাসিক ও ৩-মাসের রোলিং শিফট রোস্টার",
            )}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-2xl">
            {tr(
              "Weekly rosters automatically populate the full month plus the next 2 months (3 months total) and roll forward automatically at every month-end. Single-day swaps stay strictly Temporary.",
              "সাপ্তাহিক রোস্টারগুলো স্বয়ংক্রিয়ভাবে চলতি মাস ও পরবর্তী ২ মাস (মোট ৩ মাস) পূরণ করে এবং প্রতি মাস শেষে এগিয়ে যায়। একদিনের শিফট পরিবর্তন শুধু সাময়িক হিসেবে থাকে।",
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              onAdvanceAnchorMonth(addMonths(activeMonthAnchor, 1))
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-800 hover:bg-zinc-800 dark:hover:bg-zinc-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <FastForward className="w-3.5 h-3.5 text-amber-400" />
            <span>
              {tr("Advance Month-End", "মাস-শেষ এগিয়ে নিন")} (
              {formatMonth(addMonths(activeMonthAnchor, 3))})
            </span>
          </button>

          {activeMonthAnchor !== realCurrentMonth && (
            <button
              type="button"
              onClick={() => {
                onAdvanceAnchorMonth(realCurrentMonth);
                setSelectedMonthIdx(0);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{tr("Reset to Current Month", "চলতি মাসে ফিরে যান")}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExport3MonthRosterExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>
              {tr("Export 3-Month Excel", "৩-মাসের এক্সেল এক্সপোর্ট")}
            </span>
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800">
          {[
            {
              id: "calendar",
              label: tr("Monthly & 3M Calendar", "মাসিক ও ৩-মাস ক্যালেন্ডার"),
              icon: CalendarDays,
            },
            {
              id: "builder",
              label: tr("Weekly Roster Builder", "সাপ্তাহিক রোস্টার নির্মাতা"),
              icon: Layers,
            },
            {
              id: "templates",
              label: `${tr("Shift Templates", "শিফট টেমপ্লেট")} (${formatNum(shiftTemplates.length)})`,
              icon: Clock,
            },
            {
              id: "marketplace",
              label: `${tr("Swap Marketplace", "শিফট অদলবদল বোর্ড")} (${formatNum(shiftSwaps.filter((s) => s.status === "open" || s.status === "pending-approval").length)})`,
              icon: ArrowLeftRight,
            },
            {
              id: "approvals",
              label: `${tr("Approvals & Temp Swaps", "অনুমোদন ও সাময়িক অদলবদল")} (${formatNum(totalPendingRosterApprovals)})`,
              icon: ShieldCheck,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => setSubTab(tab.id as typeof subTab)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  subTab === tab.id
                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="text-xs text-zinc-500 dark:text-zinc-400">
          {tr("Active Anchor:", "সক্রিয় মূল মাস:")}{" "}
          <strong className="font-mono text-zinc-900 dark:text-white">
            {formatMonth(activeMonthAnchor)}
          </strong>
        </div>
      </div>

      {/* TAB 1: MONTHLY & 3-MONTH ROLLING CALENDAR */}
      {subTab === "calendar" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Calendar Grid */}
          <section className="lg:col-span-8 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Users className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                <select
                  aria-label={tr(
                    "Select employee roster",
                    "কর্মচারীর রোস্টার নির্বাচন করুন",
                  )}
                  value={focusedEmployee.uid}
                  onChange={(e) => setSelectedEmployeeId(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold text-zinc-950 dark:text-white"
                >
                  {employees.map((emp) => (
                    <option key={emp.uid} value={emp.uid}>
                      {emp.displayName} — {formatDept(emp.department)} (
                      {emp.employeeCode})
                    </option>
                  ))}
                </select>
              </div>

              {/* 3-Month Horizon Switcher */}
              <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-950 rounded-lg">
                {horizonMonths.map((ym, idx) => (
                  <button
                    type="button"
                    key={ym}
                    onClick={() => setSelectedMonthIdx(idx)}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      selectedMonthIdx === idx
                        ? "bg-teal-700 text-white shadow-xs"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                    }`}
                  >
                    {formatMonth(ym)}
                  </button>
                ))}
              </div>
            </div>

            {/* Auto-Expansion Explanation Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-300">
              <span className="inline-flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                <span>
                  {tr("Viewing", "প্রদর্শিত মাস:")}{" "}
                  <strong>{formatMonth(focusedMonth)}</strong> (
                  {tr(
                    `Month ${selectedMonthIdx + 1} of 3 auto-expanded rolling schedule`,
                    `৩-মাসের স্বয়ংক্রিয় রোলিং সময়সূচির ${formatNum(selectedMonthIdx + 1)}ম মাস`,
                  )}
                  ).
                </span>
              </span>
              <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400 tabular-nums">
                {formatNum(tempOverridesInMonth)}{" "}
                {tr(
                  "Temporary day shift(s) this month",
                  "টি সাময়িক শিফট এই মাসে",
                )}
              </span>
            </div>

            {(fatigueWarningsInMonth.length > 0 ||
              departmentCoverageWarnings.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {fatigueWarningsInMonth.length > 0 && (
                  <div className="p-2.5 rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold">
                        {tr("Fatigue Guard:", "বিশ্রাম সতর্কতা:")}{" "}
                        {formatNum(fatigueWarningsInMonth.length)}{" "}
                        {tr("rest gap(s) < 11h", "টি শিফটে ১১ ঘণ্টার কম বিরতি")}
                      </div>
                      <div className="text-[11px] opacity-90">
                        {formatDate(fatigueWarningsInMonth[0].date)}:{" "}
                        {fatigueWarningsInMonth[0].detail}
                      </div>
                    </div>
                  </div>
                )}
                {departmentCoverageWarnings.length > 0 && (
                  <div className="p-2.5 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200 flex items-start gap-2">
                    <Users className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold">
                        {tr("Coverage Minimum Alert", "ন্যূনতম জনবল সতর্কতা")} (
                        {formatDept(focusedEmployee.department)})
                      </div>
                      <div className="text-[11px] opacity-90">
                        {formatNum(departmentCoverageWarnings.length)}{" "}
                        {tr(
                          "upcoming workday(s) below 2-staff minimum (next:",
                          "টি কর্মদিবসে ২ জনের কম কর্মী (পরবর্তী:",
                        )}{" "}
                        {formatDate(departmentCoverageWarnings[0].date)} ·{" "}
                        {formatNum(departmentCoverageWarnings[0].scheduled)}{" "}
                        {tr("staff", "জন")}).
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 7-Column Calendar Grid */}
            <div>
              <div className="grid grid-cols-7 gap-1.5 mb-1.5 text-center text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                {WEEKDAYS_BD.map((wd) => (
                  <div key={wd} className="py-1">
                    {formatWeekday(wd)}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: leadingEmptyCells }).map((_, idx) => (
                  <div
                    key={`empty-${idx}`}
                    className="h-20 rounded-lg bg-zinc-50/40 dark:bg-zinc-950/30"
                  />
                ))}

                {resolvedMonthDays.map((day) => {
                  const isSelected = selectedDateForSwap === day.date;
                  const tpl = day.shiftTemplate;
                  const toneClass = tpl
                    ? TONE_BORDER_MAP[tpl.colorTone]
                    : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-400";

                  return (
                    <button
                      type="button"
                      key={day.date}
                      onClick={() => setSelectedDateForSwap(day.date)}
                      className={`h-20 p-1.5 rounded-lg border text-left flex flex-col justify-between transition-all ${
                        day.isTemporary
                          ? "border-amber-500 dark:border-amber-500 bg-amber-50/80 dark:bg-amber-950/40 ring-1 ring-amber-400/50"
                          : toneClass
                      } ${isSelected ? "ring-2 ring-teal-600 dark:ring-teal-400" : ""}`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="font-mono text-xs font-bold tabular-nums">
                          {formatNum(day.date.slice(8, 10))}
                        </span>
                        {day.isTemporary ? (
                          <span className="text-[9px] font-bold uppercase tracking-tight text-amber-700 dark:text-amber-300">
                            {tr("Temp", "সাময়িক")}
                          </span>
                        ) : day.pendingOverride ? (
                          <span className="text-[9px] font-semibold text-rose-600 dark:text-rose-400">
                            {tr("Pending", "অপেক্ষমাণ")}
                          </span>
                        ) : null}
                      </div>

                      <div className="min-w-0 w-full">
                        <div className="text-[10.5px] font-semibold truncate">
                          {tpl ? tpl.code : tr("OFF", "ছুটি")}
                        </div>
                        <div className="font-mono text-[9px] opacity-80 truncate tabular-nums">
                          {tpl
                            ? `${tpl.startTime}-${tpl.endTime}`
                            : tr("Weekly Off", "সাপ্তাহিক ছুটি")}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Single-Day Temporary Shift Change Panel */}
          <section className="lg:col-span-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <div>
                <h3 className="font-display text-sm font-semibold text-zinc-950 dark:text-white">
                  {tr(
                    "Single-Day Temporary Shift Change",
                    "একদিনের সাময়িক শিফট পরিবর্তন",
                  )}
                </h3>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {tr(
                    "Marks only that specific date as Temporary—never alters next month's auto-roster.",
                    "শুধু নির্বাচিত তারিখটিকে সাময়িক হিসেবে চিহ্নিত করে—পরবর্তী মাসের স্বয়ংক্রিয় রোস্টার বদলায় না।",
                  )}
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmitTempSwap} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Target Employee", "নির্বাচিত কর্মচারী")}
                </label>
                <div className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold text-zinc-900 dark:text-white">
                  {focusedEmployee.displayName} (
                  {formatDept(focusedEmployee.department)})
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr(
                    "Selected Date (Single Day Only)",
                    "তারিখ নির্বাচন (শুধু ১ দিন)",
                  )}
                </label>
                <input
                  type="date"
                  required
                  value={selectedDateForSwap}
                  onChange={(e) => setSelectedDateForSwap(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Requested Temporary Shift", "প্রত্যাশিত সাময়িক শিফট")}
                </label>
                <select
                  value={swapShiftId}
                  onChange={(e) => setSwapShiftId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                >
                  {shiftTemplates.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.startTime}–{s.endTime})
                    </option>
                  ))}
                  <option value="OFF">
                    {tr(
                      "Day Off (Temporary Swap)",
                      "ছুটির দিন (সাময়িক পরিবর্তন)",
                    )}
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Reason for Single-Day Swap", "সাময়িক পরিবর্তনের কারণ")}
                </label>
                <textarea
                  rows={3}
                  required
                  value={swapReason}
                  onChange={(e) => setSwapReason(e.target.value)}
                  placeholder={tr(
                    "e.g., Night maintenance release or personal appointment...",
                    "যেমন: রাতের মেইনটেন্যান্স রিলিজ অথবা ব্যক্তিগত প্রয়োজন...",
                  )}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                {isManagerOrAdmin && canManageRoster
                  ? tr(
                      "Apply Temporary Shift (Instant)",
                      "তাৎক্ষণিক সাময়িক শিফট কার্যকর করুন",
                    )
                  : tr(
                      "Submit Temporary Shift Request for Approval",
                      "অনুমোদনের জন্য সাময়িক শিফট অনুরোধ পাঠান",
                    )}
              </button>
            </form>

            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
              <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                {tr("Active Temporary Days for", "সক্রিয় সাময়িক দিনসমূহ:")}{" "}
                {focusedEmployee.displayName}
              </div>
              {rosterOverrides.filter((o) => o.userId === focusedEmployee.uid)
                .length === 0 ? (
                <div className="text-xs text-zinc-500">
                  {tr(
                    "No temporary single-day overrides logged.",
                    "কোনো সাময়িক একদিনের পরিবর্তন নথিভুক্ত হয়নি।",
                  )}
                </div>
              ) : (
                <div className="space-y-1.5">
                  {rosterOverrides
                    .filter((o) => o.userId === focusedEmployee.uid)
                    .map((o) => {
                      const reqTpl = shiftTemplates.find(
                        (s) => s.id === o.requestedShiftId,
                      );
                      return (
                        <div
                          key={o.id}
                          className="p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs space-y-0.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-semibold text-zinc-900 dark:text-white">
                              {formatDate(o.date)}
                            </span>
                            <span
                              className={`font-semibold ${
                                o.approvalStatus === "approved"
                                  ? "text-amber-600 dark:text-amber-400"
                                  : o.approvalStatus === "rejected"
                                    ? "text-rose-600"
                                    : "text-zinc-500"
                              }`}
                            >
                              {o.approvalStatus === "approved"
                                ? tr("Temporary Active", "সাময়িক সক্রিয়")
                                : formatStatus(o.approvalStatus)}
                            </span>
                          </div>
                          <div className="text-zinc-600 dark:text-zinc-300">
                            {tr("Shift:", "শিফট:")}{" "}
                            {reqTpl
                              ? `${reqTpl.name} (${reqTpl.startTime}–${reqTpl.endTime})`
                              : tr("Weekly Off", "সাপ্তাহিক ছুটি")}
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: WEEKLY ROSTER BUILDER (AUTO-EXPANDS 3 MONTHS) */}
      {subTab === "builder" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                {tr(
                  "Weekly Roster Pattern Builder (Auto-Expands for 3 Months)",
                  "সাপ্তাহিক রোস্টার প্যাটার্ন নির্মাতা (স্বয়ংক্রিয়ভাবে ৩ মাস পূরণ করে)",
                )}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {isManagerOrAdmin && canManageRoster
                  ? tr(
                      "Assign a 7-day weekly roster to an entire Department or an individual Employee. Automatically populates the selected month + next 2 months and rolls forward every month.",
                      "সম্পূর্ণ বিভাগ অথবা নির্দিষ্ট কর্মচারীর জন্য ৭-দিনের সাপ্তাহিক রোস্টার নির্ধারণ করুন। এটি স্বয়ংক্রিয়ভাবে নির্বাচিত মাস ও পরবর্তী ২ মাসে প্রয়োগ হয়।",
                    )
                  : tr(
                      "Create your proposed weekly shift pattern and submit it to your Manager or IT Admin for approval.",
                      "আপনার প্রস্তাবিত সাপ্তাহিক শিফট প্যাটার্ন তৈরি করে ম্যানেজার বা আইটি অ্যাডমিনের অনুমোদনের জন্য পাঠান।",
                    )}
              </p>
            </div>

            <form onSubmit={handlePublishWeeklyRoster} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {isManagerOrAdmin && canManageRoster && (
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      {tr("Assignment Scope", "বরাদ্দের পরিসর")}
                    </label>
                    <select
                      value={builderTargetType}
                      onChange={(e) =>
                        setBuilderTargetType(
                          e.target.value as "department" | "employee",
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                    >
                      <option value="department">
                        {tr("Entire Department", "সম্পূর্ণ বিভাগ")}
                      </option>
                      <option value="employee">
                        {tr("Individual Employee", "একক কর্মচারী")}
                      </option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {isManagerOrAdmin &&
                    canManageRoster &&
                    builderTargetType === "department"
                      ? tr("Department", "বিভাগ")
                      : tr("Employee", "কর্মচারী")}
                  </label>
                  {isManagerOrAdmin &&
                  canManageRoster &&
                  builderTargetType === "department" ? (
                    <select
                      value={builderDept}
                      onChange={(e) => setBuilderDept(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                    >
                      {DEPARTMENTS_LIST.map((d) => (
                        <option key={d} value={d}>
                          {formatDept(d)}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <select
                      disabled={!isManagerOrAdmin}
                      value={
                        isManagerOrAdmin ? builderEmpId : activeOperator.uid
                      }
                      onChange={(e) => setBuilderEmpId(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white disabled:opacity-70"
                    >
                      {employees.map((emp) => (
                        <option key={emp.uid} value={emp.uid}>
                          {emp.displayName} ({formatDept(emp.department)})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr(
                      "Start Month (Auto-Expands +2M)",
                      "শুরুর মাস (+২ মাস স্বয়ংক্রিয়)",
                    )}
                  </label>
                  <input
                    type="month"
                    value={builderStartMonth}
                    onChange={(e) => setBuilderStartMonth(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                {WEEKDAYS_BD.map((dayKey: WeekdayKey) => (
                  <div
                    key={dayKey}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                  >
                    <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 w-12">
                      {formatWeekday(dayKey)}
                    </span>
                    <select
                      aria-label={`${tr("Shift for", "শিফট:")} ${formatWeekday(dayKey)}`}
                      value={builderPattern[dayKey]}
                      onChange={(e) =>
                        setBuilderPattern((prev) => ({
                          ...prev,
                          [dayKey]: e.target.value,
                        }))
                      }
                      className="flex-1 px-2.5 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-zinc-900 dark:text-white"
                    >
                      {shiftTemplates.map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          {tpl.name} ({tpl.startTime}–{tpl.endTime})
                        </option>
                      ))}
                      <option value="OFF">
                        {tr("Weekly Off", "সাপ্তাহিক ছুটি")}
                      </option>
                    </select>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Roster Notes / Context", "রোস্টার নোট / বিবরণ")}
                </label>
                <input
                  type="text"
                  value={builderNotes}
                  onChange={(e) => setBuilderNotes(e.target.value)}
                  placeholder={tr(
                    "Optional note about shift coverage or approval reason...",
                    "শিফট কভারেজ বা অনুমোদনের কারণ সম্পর্কে ঐচ্ছিক নোট...",
                  )}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                />
              </div>

              <div className="p-3 rounded-lg bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-900 flex flex-wrap items-center justify-between gap-2 text-xs text-teal-800 dark:text-teal-300">
                <span>
                  {tr("Auto-Expansion Preview:", "স্বয়ংক্রিয় সম্প্রসারণ:")}{" "}
                  <strong>{formatMonth(builderStartMonth)}</strong>
                </span>
                <span className="inline-flex items-center gap-1 font-mono">
                  <ArrowRight className="w-3.5 h-3.5" />
                  {formatMonth(addMonths(builderStartMonth, 1))} →{" "}
                  {formatMonth(addMonths(builderStartMonth, 2))}
                </span>
              </div>

              {builderFatigueWarnings.length > 0 && (
                <div className="p-3 rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50/80 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                  <div className="font-semibold inline-flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>
                      {tr(
                        "Bangladesh Labor Law Rest Warning (< 11h gap between shifts)",
                        "বাংলাদেশ শ্রম আইন বিশ্রাম সতর্কতা (শিফটের মাঝে ১১ ঘণ্টার কম বিরতি)",
                      )}
                    </span>
                  </div>
                  <div className="text-[11px]">
                    {builderFatigueWarnings.join(" · ")}
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                {isManagerOrAdmin && canManageRoster
                  ? tr(
                      "Publish Weekly Roster (Auto-Expand 3 Months)",
                      "সাপ্তাহিক রোস্টার প্রকাশ করুন (৩ মাস স্বয়ংক্রিয়)",
                    )
                  : tr(
                      "Submit Proposed Roster for Approval",
                      "অনুমোদনের জন্য প্রস্তাবিত রোস্টার পাঠান",
                    )}
              </button>
            </form>
          </section>

          {/* Active & Pending Roster Plans List */}
          <section className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-sm font-semibold text-zinc-950 dark:text-white pb-3 border-b border-zinc-100 dark:border-zinc-800">
              {tr(
                "Configured Weekly Roster Rules",
                "নির্ধারিত সাপ্তাহিক রোস্টার নিয়ম",
              )}{" "}
              ({formatNum(rosterPlans.length)})
            </h3>
            <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
              {rosterPlans.map((plan) => (
                <div
                  key={plan.id}
                  className="p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-zinc-950 dark:text-white">
                      {plan.targetLabel}
                    </span>
                    <span
                      className={`font-semibold ${
                        plan.approvalStatus === "approved"
                          ? "text-teal-700 dark:text-teal-400"
                          : plan.approvalStatus === "rejected"
                            ? "text-rose-600"
                            : "text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      {formatStatus(plan.approvalStatus)}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-zinc-500">
                    {tr("Start:", "শুরু:")} {formatMonth(plan.startMonth)} ·{" "}
                    {tr("Active Horizon:", "চলমান মেয়াদ:")}{" "}
                    {formatMonth(activeMonthAnchor)} →{" "}
                    {formatMonth(addMonths(activeMonthAnchor, 2))}
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {WEEKDAYS_BD.map((wd) => {
                      const sid = plan.weeklyPattern[wd];
                      const tpl = shiftTemplates.find((s) => s.id === sid);
                      return (
                        <span
                          key={wd}
                          className="px-1.5 py-0.5 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 font-mono text-[10px] text-zinc-700 dark:text-zinc-300"
                        >
                          {formatWeekday(wd)}:{" "}
                          {tpl ? tpl.code : tr("OFF", "ছুটি")}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: NAMED SHIFT TEMPLATES STUDIO */}
      {subTab === "templates" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white pb-3 border-b border-zinc-100 dark:border-zinc-800">
              {tr("Create Named Shift Structure", "নতুন শিফট কাঠামো তৈরি করুন")}
            </h3>
            <form onSubmit={handleCreateTemplate} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Shift Name", "শিফটের নাম")}
                  </label>
                  <input
                    type="text"
                    required
                    value={tplName}
                    onChange={(e) => setTplName(e.target.value)}
                    placeholder={tr(
                      "e.g., Admin - Evening",
                      "যেমন: অ্যাডমিন - বিকাল",
                    )}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Short Code", "সংক্ষিপ্ত কোড")}
                  </label>
                  <input
                    type="text"
                    value={tplCode}
                    onChange={(e) => setTplCode(e.target.value)}
                    placeholder="ADM-EVE"
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Department Tag", "বিভাগ ট্যাগ")}
                  </label>
                  <select
                    value={tplDeptTag}
                    onChange={(e) => setTplDeptTag(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                  >
                    <option value="All Departments">
                      {tr("All Departments", "সকল বিভাগ")}
                    </option>
                    {DEPARTMENTS_LIST.map((d) => (
                      <option key={d} value={d}>
                        {formatDept(d)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Calendar Color", "ক্যালেন্ডারের রঙ")}
                  </label>
                  <select
                    value={tplTone}
                    onChange={(e) =>
                      setTplTone(e.target.value as ShiftTemplate["colorTone"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                  >
                    <option value="teal">
                      {tr("Architectural Teal", "টিল সবুজ")}
                    </option>
                    <option value="amber">
                      {tr("Burnished Amber", "অ্যাম্বার সোনালি")}
                    </option>
                    <option value="indigo">
                      {tr("Cobalt Slate", "কোবাল্ট নীল")}
                    </option>
                    <option value="rose">
                      {tr("Crimson Night", "ক্রিমসন লাল")}
                    </option>
                    <option value="zinc">
                      {tr("Neutral Zinc", "নিরপেক্ষ ধূসর")}
                    </option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Start Time (BST)", "শুরুর সময় (BST)")}
                  </label>
                  <input
                    type="time"
                    value={tplStart}
                    onChange={(e) => setTplStart(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("End Time (BST)", "শেষের সময় (BST)")}
                  </label>
                  <input
                    type="time"
                    value={tplEnd}
                    onChange={(e) => setTplEnd(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                    {tr("Grace (m)", "ছাড় (মি.)")}
                  </label>
                  <input
                    type="number"
                    value={tplGrace}
                    onChange={(e) => setTplGrace(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                    {tr("Break (m)", "বিরতি (মি.)")}
                  </label>
                  <input
                    type="number"
                    value={tplBreak}
                    onChange={(e) => setTplBreak(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                    {tr("OT Mult", "ওভারটাইম গুণক")}
                  </label>
                  <input
                    type="number"
                    step="0.25"
                    value={tplOt}
                    onChange={(e) => setTplOt(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={!canManageRoster && !isManagerOrAdmin}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-xs font-semibold disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {tr("Add Shift Template", "শিফট টেমপ্লেট যোগ করুন")}
                </span>
              </button>
            </form>
          </section>

          <section className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white pb-3 border-b border-zinc-100 dark:border-zinc-800">
              {tr("Shift Structures Catalog", "শিফট কাঠামো তালিকা")} (
              {formatNum(shiftTemplates.length)})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {shiftTemplates.map((tpl) => (
                <motion.div
                  key={tpl.id}
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.15 }}
                  className={`p-4 rounded-xl border space-y-2 ${TONE_BORDER_MAP[tpl.colorTone]}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-sm">{tpl.name}</div>
                      <div className="font-mono text-[11px] opacity-80">
                        {tpl.code} ·{" "}
                        {tpl.departmentTag === "All Departments"
                          ? tr("All Departments", "সকল বিভাগ")
                          : formatDept(tpl.departmentTag)}
                      </div>
                    </div>
                    {isManagerOrAdmin && shiftTemplates.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteShiftTemplate(tpl.id)}
                        title={tr(
                          "Remove shift template",
                          "শিফট টেমপ্লেট মুছুন",
                        )}
                        className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="font-mono text-xs font-bold tabular-nums">
                    {tpl.startTime} – {tpl.endTime} BST
                  </div>
                  <div className="text-[11px] opacity-85 font-mono tabular-nums">
                    {tr("Grace", "ছাড়")} {formatNum(tpl.graceMinutes)}
                    {tr("m", "মি.")} · {tr("Break", "বিরতি")}{" "}
                    {formatNum(tpl.breakMinutes)}
                    {tr("m", "মি.")} · {tr("OT", "ওটি")}{" "}
                    {formatNum(tpl.overtimeMultiplier)}x
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: PEER-TO-PEER SHIFT SWAP MARKETPLACE */}
      {subTab === "marketplace" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
            <div className="pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <h3 className="font-display text-sm font-semibold text-zinc-950 dark:text-white flex items-center gap-2">
                <ArrowLeftRight className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>
                  {tr(
                    "Post a Shift to Swap Marketplace",
                    "অদলবদল বোর্ডে শিফট পোস্ট করুন",
                  )}
                </span>
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                {tr(
                  "Eligible peers can claim open shift trades; managers approve in one click.",
                  "যোগ্য সহকর্মীরা খোলা শিফট অদলবদলে অংশ নিতে পারবেন; ম্যানেজার এক ক্লিকে অনুমোদন করতে পারবেন।",
                )}
              </p>
            </div>

            <form onSubmit={handleSubmitMarketplaceSwap} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Swap Date", "অদলবদলের তারিখ")}
                </label>
                <input
                  type="date"
                  required
                  value={mktDate}
                  onChange={(e) => setMktDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Shift You Are Offering", "যে শিফটটি দিতে চাচ্ছেন")}
                </label>
                <select
                  value={mktOfferedId}
                  onChange={(e) => setMktOfferedId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                >
                  {shiftTemplates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.name} ({tpl.startTime}–{tpl.endTime})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Preferred Replacement Shift", "পছন্দের বিকল্প শিফট")}
                </label>
                <select
                  value={mktWantedId}
                  onChange={(e) => setMktWantedId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                >
                  {shiftTemplates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.name} ({tpl.startTime}–{tpl.endTime})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr(
                    "Reason / Handover Note",
                    "কারণ / দায়িত্ব হস্তান্তর নোট",
                  )}
                </label>
                <textarea
                  rows={2}
                  required
                  value={mktReason}
                  onChange={(e) => setMktReason(e.target.value)}
                  placeholder={tr(
                    "e.g., Need morning slot free for family errand...",
                    "যেমন: পারিবারিক কাজের জন্য সকালের শিফট পরিবর্তন প্রয়োজন...",
                  )}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={!onCreateShiftSwap}
                className="w-full py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {tr("Post to Swap Board", "অদলবদল বোর্ডে পোস্ট করুন")}
              </button>
            </form>
          </section>

          <section className="lg:col-span-8 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <h3 className="font-display text-sm font-semibold text-zinc-950 dark:text-white">
                {tr("Peer Shift Swap Board", "সহকর্মী শিফট অদলবদল বোর্ড")} (
                {formatNum(shiftSwaps.length)})
              </h3>
              <span className="text-xs text-zinc-500">
                {tr(
                  "1-click peer claim & manager approval",
                  "১-ক্লিকে গ্রহণ ও ম্যানেজার অনুমোদন",
                )}
              </span>
            </div>

            {shiftSwaps.length === 0 ? (
              <div className="py-10 text-center text-xs text-zinc-500">
                {tr(
                  "No shift swap listings posted yet.",
                  "এখনো কোনো শিফট অদলবদল পোস্ট নেই।",
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {shiftSwaps.map((sw) => {
                  const offeredTpl = shiftTemplates.find(
                    (s) => s.id === sw.offeredShiftId,
                  );
                  const wantedTpl = shiftTemplates.find(
                    (s) => s.id === sw.wantedShiftId,
                  );
                  return (
                    <div
                      key={sw.id}
                      className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-zinc-950 dark:text-white">
                            {sw.requesterName}
                          </span>
                          <span className="text-zinc-500">
                            · {formatDept(sw.department)}
                          </span>
                          <span className="font-mono text-teal-700 dark:text-teal-400">
                            {formatDate(sw.date)}
                          </span>
                          <span
                            className={`font-semibold ${
                              sw.status === "approved"
                                ? "text-teal-700 dark:text-teal-400"
                                : sw.status === "rejected"
                                  ? "text-rose-600"
                                  : sw.status === "pending-approval"
                                    ? "text-amber-600 dark:text-amber-400"
                                    : "text-indigo-600 dark:text-indigo-400"
                            }`}
                          >
                            {formatStatus(sw.status)}
                          </span>
                        </div>
                        <div className="text-zinc-700 dark:text-zinc-300">
                          {tr("Offers", "প্রস্তাবিত:")}{" "}
                          <strong>
                            {offeredTpl
                              ? `${offeredTpl.name} (${offeredTpl.startTime})`
                              : sw.offeredShiftId}
                          </strong>{" "}
                          → {tr("Wants", "প্রত্যাশিত:")}{" "}
                          <strong>
                            {wantedTpl
                              ? `${wantedTpl.name} (${wantedTpl.startTime})`
                              : sw.wantedShiftId}
                          </strong>
                        </div>
                        <div className="text-zinc-500">{sw.reason}</div>
                        {sw.claimedByName && (
                          <div className="text-amber-700 dark:text-amber-300 font-medium">
                            {tr("Claimed by peer:", "গ্রহণ করেছেন:")}{" "}
                            {sw.claimedByName}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {sw.status === "open" &&
                          sw.requesterId !== activeOperator.uid &&
                          onClaimShiftSwap && (
                            <button
                              type="button"
                              onClick={() =>
                                onClaimShiftSwap(sw.id, activeOperator)
                              }
                              className="px-3 py-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-800 hover:bg-zinc-800 text-white font-semibold"
                            >
                              {tr("Claim Peer Swap", "অদলবদল গ্রহণ করুন")}
                            </button>
                          )}
                        {sw.status === "pending-approval" &&
                          isManagerOrAdmin &&
                          onDecideShiftSwap && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  onDecideShiftSwap(sw.id, "approved")
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-teal-700 hover:bg-teal-800 text-white font-semibold"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>
                                  {tr("Approve Swap", "অদলবদল অনুমোদন")}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onDecideShiftSwap(sw.id, "rejected")
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 text-rose-600 font-semibold"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>{tr("Reject", "প্রত্যাখ্যান")}</span>
                              </button>
                            </>
                          )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 5: ROSTER & TEMPORARY SWAP APPROVALS */}
      {subTab === "approvals" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white pb-3 border-b border-zinc-100 dark:border-zinc-800">
              {tr(
                "Employee-Created Weekly Rosters",
                "কর্মচারীদের প্রস্তাবিত সাপ্তাহিক রোস্টার",
              )}{" "}
              ({formatNum(pendingPlans.length)} {tr("pending", "অপেক্ষমাণ")})
            </h3>
            {pendingPlans.length === 0 ? (
              <div className="py-8 text-center text-xs text-zinc-500">
                {tr(
                  "No pending weekly roster proposals.",
                  "কোনো অপেক্ষমাণ সাপ্তাহিক রোস্টার প্রস্তাব নেই।",
                )}
              </div>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {pendingPlans.map((plan) => (
                  <div key={plan.id} className="py-3.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="font-semibold text-zinc-950 dark:text-white">
                          {plan.targetLabel} ({formatDept(plan.department)})
                        </div>
                        <div className="text-zinc-500 font-mono">
                          {tr("Starts", "শুরু:")} {formatMonth(plan.startMonth)}{" "}
                          ({tr("Auto-expands 3 months", "৩ মাস স্বয়ংক্রিয়")})
                          · {tr("Proposed by", "প্রস্তাবকারী:")}{" "}
                          {plan.createdBy}
                        </div>
                      </div>
                      {isManagerOrAdmin && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              onDecideWeeklyRoster(plan.id, "approved")
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-teal-700 text-white font-medium"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{tr("Approve", "অনুমোদন")}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onDecideWeeklyRoster(plan.id, "rejected")
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 text-rose-600 font-medium"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>{tr("Reject", "প্রত্যাখ্যান")}</span>
                          </button>
                        </div>
                      )}
                    </div>
                    {plan.notes && (
                      <p className="text-zinc-600 dark:text-zinc-300">
                        {plan.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white pb-3 border-b border-zinc-100 dark:border-zinc-800">
              {tr(
                "Single-Day Temporary Shift Changes",
                "একদিনের সাময়িক শিফট পরিবর্তন",
              )}{" "}
              ({formatNum(pendingOverrides.length)} {tr("pending", "অপেক্ষমাণ")}
              )
            </h3>
            {pendingOverrides.length === 0 ? (
              <div className="py-8 text-center text-xs text-zinc-500">
                {tr(
                  "No pending temporary single-day shift requests.",
                  "কোনো অপেক্ষমাণ সাময়িক শিফট অনুরোধ নেই।",
                )}
              </div>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {pendingOverrides.map((ovr) => {
                  const reqTpl = shiftTemplates.find(
                    (s) => s.id === ovr.requestedShiftId,
                  );
                  return (
                    <div key={ovr.id} className="py-3.5 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="font-semibold text-zinc-950 dark:text-white">
                            {ovr.userName} ·{" "}
                            <span className="font-mono text-amber-600 dark:text-amber-400">
                              {formatDate(ovr.date)} (
                              {tr("Temporary", "সাময়িক")})
                            </span>
                          </div>
                          <div className="text-zinc-500">
                            {tr("Requested:", "অনুরোধকৃত:")}{" "}
                            {reqTpl
                              ? `${reqTpl.name} (${reqTpl.startTime}–${reqTpl.endTime})`
                              : tr("Day Off", "ছুটির দিন")}
                          </div>
                        </div>
                        {isManagerOrAdmin && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                onDecideTempOverride(ovr.id, "approved")
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-teal-700 text-white font-medium"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>
                                {tr("Approve Temp", "সাময়িক অনুমোদন")}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onDecideTempOverride(ovr.id, "rejected")
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 text-rose-600 font-medium"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>{tr("Reject", "প্রত্যাখ্যান")}</span>
                            </button>
                          </div>
                        )}
                      </div>
                      <p className="text-zinc-600 dark:text-zinc-300">
                        {ovr.reason}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
