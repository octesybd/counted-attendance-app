import React, { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Building2,
  Calendar,
  CalendarClock,
  CheckCheck,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  Mail,
  MapPin,
  MessageSquare,
  PieChart,
  RotateCcw,
  Search,
  Send,
  TrendingDown,
  Users,
  X,
  XCircle,
} from "lucide-react";
import {
  DEPARTMENTS_LIST,
  formatMinutesAsHours,
  getBangladeshDateKey,
  getBangladeshTimeString,
  getPreviousDateKey,
} from "../data/bangladeshDefaults";
import type {
  AttendanceLog,
  DepartmentOtBudget,
  LeaveRequest,
  OfficeBranch,
  PayrollConfig,
  SavedDashboardFilter,
  ScheduledDigestConfig,
  ShiftPolicy,
  UserProfile,
  WeekdayKey,
} from "../types";
import {
  exportAttendanceToCSV,
  exportAttendanceToExcel,
  exportAttendanceToPDF,
} from "../utils/exportReports";
import { printUnicodePdfReport } from "../utils/bilingualPdf";
import { useLang } from "../data/i18n";
import { ResizableDataTable, type ResizableColumn } from "./ResizableDataTable";

interface ManagerDashboardProps {
  employees: UserProfile[];
  attendanceLogs: AttendanceLog[];
  leaveRequests: LeaveRequest[];
  offices?: OfficeBranch[];
  departmentOtBudgets?: DepartmentOtBudget[];
  payrollProfiles?: Record<string, PayrollConfig>;
  digestConfigs?: ScheduledDigestConfig[];
  companyName?: string;
  shift: ShiftPolicy;
  isManagerOrAdmin: boolean;
  canExport?: boolean;
  savedFilters?: SavedDashboardFilter[];
  onSaveFilter?: (filter: SavedDashboardFilter) => void;
  onDeleteFilter?: (id: string) => void;
  onApproveRejectLog: (
    logId: string,
    decision: "approved" | "rejected",
  ) => Promise<void>;
  onBulkApproveLogs?: (logIds: string[]) => Promise<void>;
  onDecideLeave?: (
    requestId: string,
    decision: "approved" | "rejected",
    note: string,
  ) => Promise<void>;
  onSendExecutiveDigest?: (
    channel: "slack" | "email" | "whatsapp",
    summaryText: string,
  ) => Promise<void> | void;
  onInspectTimeline: (userId: string) => void;
  onQuickNavigate?: (
    tab:
      | "clock"
      | "roster"
      | "payroll"
      | "expenses"
      | "projects"
      | "kiosk"
      | "employees"
      | "leaves"
      | "performance"
      | "recruitment"
      | "assets"
      | "announcements"
      | "helpdesk"
      | "timeline"
      | "alerts",
  ) => void;
}

function getDateWindowEndingAt(endKey: string, count: number): string[] {
  const parts = endKey.split("-").map(Number);
  const baseUtc =
    parts.length === 3
      ? Date.UTC(parts[0], parts[1] - 1, parts[2])
      : Date.now();
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(baseUtc - i * 86400000);
    keys.push(d.toISOString().slice(0, 10));
  }
  return keys;
}

const WEEKDAY_KEYS: WeekdayKey[] = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
];

function getShortDayInfo(dateKey: string): {
  weekdayKey: WeekdayKey;
  dayNum: number;
  ym: string;
} {
  const parts = dateKey.split("-").map(Number);
  if (parts.length !== 3)
    return { weekdayKey: "Sun", dayNum: 1, ym: dateKey.slice(0, 7) };
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return {
    weekdayKey: WEEKDAY_KEYS[d.getUTCDay()] || "Sun",
    dayNum: d.getUTCDate(),
    ym: dateKey.slice(0, 7),
  };
}

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export const ManagerDashboard: React.FC<ManagerDashboardProps> = ({
  employees,
  attendanceLogs,
  leaveRequests,
  offices = [],
  departmentOtBudgets = [],
  payrollProfiles = {},
  digestConfigs = [],
  companyName = "Octesy Bangladesh Ltd.",
  shift,
  isManagerOrAdmin,
  canExport = true,
  savedFilters = [],
  onSaveFilter,
  onDeleteFilter,
  onApproveRejectLog,
  onBulkApproveLogs,
  onDecideLeave,
  onSendExecutiveDigest,
  onInspectTimeline,
  onQuickNavigate,
}) => {
  const {
    lang,
    isBn,
    tr,
    formatNum,
    formatDate,
    formatMonth,
    formatMinutes,
    formatWeekday,
    formatStatus,
    formatDept,
  } = useLang();
  const todayKey = getBangladeshDateKey();
  const [liveTime, setLiveTime] = useState(() => getBangladeshTimeString());

  // Multi-dimensional filters
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [selectedPersonId, setSelectedPersonId] = useState<string>("all");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "late" | "pending"
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [savingViewName, setSavingViewName] = useState("");
  const [showSaveViewInput, setShowSaveViewInput] = useState(false);

  // Interactive chart & queue UI state
  const [chartMode, setChartMode] = useState<"hours" | "headcount">("hours");
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);
  const [hoveredDonutId, setHoveredDonutId] = useState<string | null>(null);
  const [queueTab, setQueueTab] = useState<"approvals" | "late">("approvals");
  const [digestModalOpen, setDigestModalOpen] = useState(false);
  const [digestSending, setDigestSending] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(
      () => setLiveTime(getBangladeshTimeString()),
      1000,
    );
    return () => window.clearInterval(id);
  }, []);

  const departmentOptions = useMemo(() => {
    const set = new Set<string>(DEPARTMENTS_LIST);
    employees.forEach((e) => set.add(e.department));
    attendanceLogs.forEach((l) => set.add(l.department));
    return Array.from(set).sort();
  }, [employees, attendanceLogs]);

  // Scoped logs (Person + Department + Search, independent of single-day click filter for 7-day trend chart)
  const scopedLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return attendanceLogs.filter((log) => {
      if (selectedPersonId !== "all" && log.userId !== selectedPersonId)
        return false;
      if (selectedDepartment !== "all" && log.department !== selectedDepartment)
        return false;
      if (!q) return true;
      return (
        log.userName.toLowerCase().includes(q) ||
        log.department.toLowerCase().includes(q) ||
        log.locationLabel.toLowerCase().includes(q)
      );
    });
  }, [attendanceLogs, selectedPersonId, selectedDepartment, searchQuery]);

  // Fully filtered logs (adds date range + status filter)
  const filteredLogs = useMemo(() => {
    return scopedLogs.filter((log) => {
      if (startDate && log.date < startDate) return false;
      if (endDate && log.date > endDate) return false;
      if (statusFilter === "active" && log.clockOutIso !== "") return false;
      if (statusFilter === "late" && !log.isLate) return false;
      if (statusFilter === "pending" && log.approvalStatus !== "pending")
        return false;
      return true;
    });
  }, [scopedLogs, startDate, endDate, statusFilter]);

  const targetReferenceDate = endDate || todayKey;

  const todayLogs = useMemo(
    () => scopedLogs.filter((l) => l.date === todayKey),
    [scopedLogs, todayKey],
  );

  const liveClockedOnNow = useMemo(
    () => todayLogs.filter((l) => !l.clockOutIso),
    [todayLogs],
  );

  const lateTodayLogs = useMemo(
    () => todayLogs.filter((l) => l.isLate),
    [todayLogs],
  );

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return employees.filter((e) => {
      if (selectedPersonId !== "all" && e.uid !== selectedPersonId)
        return false;
      if (selectedDepartment !== "all" && e.department !== selectedDepartment)
        return false;
      if (!q) return true;
      return (
        e.displayName.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q) ||
        e.designation.toLowerCase().includes(q)
      );
    });
  }, [employees, selectedPersonId, selectedDepartment, searchQuery]);

  const activeStaffHeadcount = useMemo(
    () => filteredEmployees.filter((e) => e.status === "active").length,
    [filteredEmployees],
  );

  // KPI computations
  const totalFilteredActiveMins = useMemo(
    () => filteredLogs.reduce((acc, l) => acc + l.activeMinutes, 0),
    [filteredLogs],
  );
  const totalFilteredOTMins = useMemo(
    () => filteredLogs.reduce((acc, l) => acc + l.overtimeMinutes, 0),
    [filteredLogs],
  );
  const totalFilteredIdleMins = useMemo(
    () => filteredLogs.reduce((acc, l) => acc + l.idleMinutes, 0),
    [filteredLogs],
  );
  const onTimeRatePct = useMemo(() => {
    if (filteredLogs.length === 0) return 100;
    const onTime = filteredLogs.filter((l) => !l.isLate).length;
    return Math.round((onTime / filteredLogs.length) * 100);
  }, [filteredLogs]);

  const pendingTimesheets = useMemo(
    () => filteredLogs.filter((l) => l.approvalStatus === "pending"),
    [filteredLogs],
  );
  const pendingLeaves = useMemo(
    () =>
      leaveRequests.filter((r) => {
        if (r.status !== "pending") return false;
        if (selectedPersonId !== "all" && r.userId !== selectedPersonId)
          return false;
        if (selectedDepartment !== "all" && r.department !== selectedDepartment)
          return false;
        return true;
      }),
    [leaveRequests, selectedPersonId, selectedDepartment],
  );
  const pendingApprovalsCount = pendingTimesheets.length + pendingLeaves.length;

  const forgottenPreviousLogs = useMemo(
    () => scopedLogs.filter((l) => l.date < todayKey && !l.clockOutIso),
    [scopedLogs, todayKey],
  );

  // 7-Day Trend Series for Interactive Bar + Trendline SVG Chart
  const trendSeries = useMemo(() => {
    const windowDates = getDateWindowEndingAt(targetReferenceDate, 7);
    return windowDates.map((dateKey) => {
      const dayLogs = scopedLogs.filter((l) => l.date === dateKey);
      const activeHours = Number(
        (dayLogs.reduce((s, l) => s + l.activeMinutes, 0) / 60).toFixed(1),
      );
      const overtimeHours = Number(
        (dayLogs.reduce((s, l) => s + l.overtimeMinutes, 0) / 60).toFixed(1),
      );
      const totalHours = Number((activeHours + overtimeHours).toFixed(1));
      const presentCount = dayLogs.length;
      const lateCount = dayLogs.filter((l) => l.isLate).length;
      const onTimeCount = Math.max(0, presentCount - lateCount);
      const info = getShortDayInfo(dateKey);
      const shortDay = formatWeekday(info.weekdayKey);
      const shortDate = isBn
        ? `${formatNum(info.dayNum)} ${formatMonth(info.ym).split(" ")[0]}`
        : new Date(
            Date.UTC(
              Number(dateKey.slice(0, 4)),
              Number(dateKey.slice(5, 7)) - 1,
              info.dayNum,
            ),
          ).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            timeZone: "UTC",
          });

      return {
        date: dateKey,
        shortDay,
        shortDate,
        activeHours,
        overtimeHours,
        totalHours,
        presentCount,
        onTimeCount,
        lateCount,
        isToday: dateKey === todayKey,
        isFilteredSingleDay: startDate === dateKey && endDate === dateKey,
      };
    });
  }, [
    scopedLogs,
    targetReferenceDate,
    todayKey,
    startDate,
    endDate,
    isBn,
    formatWeekday,
    formatNum,
    formatMonth,
  ]);

  // Interactive SVG Donut Breakdown (mutually exclusive buckets across active filtered staff on reference date)
  const compositionData = useMemo(() => {
    const activeRoster = filteredEmployees.filter((e) => e.status === "active");
    const refLogs = scopedLogs.filter((l) => l.date === targetReferenceDate);

    let working = 0;
    let onBreak = 0;
    let completed = 0;
    let notClocked = 0;

    activeRoster.forEach((emp) => {
      const log = refLogs.find((l) => l.userId === emp.uid);
      if (!log) {
        notClocked += 1;
      } else if (!log.clockOutIso && log.status === "on-break") {
        onBreak += 1;
      } else if (!log.clockOutIso) {
        working += 1;
      } else {
        completed += 1;
      }
    });

    const total = Math.max(1, activeRoster.length);
    const slices = [
      {
        id: "working",
        label: tr("Active Live", "সক্রিয় কর্মরত"),
        count: working,
        pct: Math.round((working / total) * 100),
        strokeClass: "stroke-teal-700 dark:stroke-teal-500",
        dotClass: "bg-teal-700 dark:bg-teal-500",
        filterAction: "active" as const,
      },
      {
        id: "break",
        label: tr("On Break", "বিরতিতে"),
        count: onBreak,
        pct: Math.round((onBreak / total) * 100),
        strokeClass: "stroke-amber-600 dark:stroke-amber-500",
        dotClass: "bg-amber-600 dark:bg-amber-500",
        filterAction: "active" as const,
      },
      {
        id: "completed",
        label: tr("Shift Completed", "শিফট সম্পন্ন"),
        count: completed,
        pct: Math.round((completed / total) * 100),
        strokeClass: "stroke-zinc-600 dark:stroke-zinc-400",
        dotClass: "bg-zinc-600 dark:bg-zinc-400",
        filterAction: "all" as const,
      },
      {
        id: "absent",
        label: tr("Not Clocked ON", "ক্লক অন হয়নি"),
        count: notClocked,
        pct: Math.round((notClocked / total) * 100),
        strokeClass: "stroke-zinc-300 dark:stroke-zinc-700",
        dotClass: "bg-zinc-300 dark:bg-zinc-700",
        filterAction: "all" as const,
      },
    ];

    return {
      totalStaff: activeRoster.length,
      lateRefCount: refLogs.filter((l) => l.isLate).length,
      slices,
    };
  }, [filteredEmployees, scopedLogs, targetReferenceDate, tr]);

  // Department Utilization Share
  const departmentBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { dept: string; headcount: number; live: number; activeMins: number }
    >();
    filteredEmployees.forEach((emp) => {
      const entry = map.get(emp.department) || {
        dept: emp.department,
        headcount: 0,
        live: 0,
        activeMins: 0,
      };
      if (emp.status === "active") entry.headcount += 1;
      map.set(emp.department, entry);
    });
    filteredLogs.forEach((log) => {
      const entry = map.get(log.department) || {
        dept: log.department,
        headcount: 0,
        live: 0,
        activeMins: 0,
      };
      if (log.date === todayKey && !log.clockOutIso) entry.live += 1;
      entry.activeMins += log.activeMinutes;
      map.set(log.department, entry);
    });
    return Array.from(map.values())
      .filter((d) => d.headcount > 0 || d.activeMins > 0)
      .sort((a, b) => b.activeMins - a.activeMins);
  }, [filteredEmployees, filteredLogs, todayKey]);

  const maxDeptMins = Math.max(
    1,
    ...departmentBreakdown.map((d) => d.activeMins),
  );

  // Department OT Budget & Cap Alerts (Current Month)
  const otBudgetAlerts = useMemo(() => {
    const monthPrefix = todayKey.slice(0, 7);
    const activeBudgets =
      departmentOtBudgets.length > 0
        ? departmentOtBudgets
        : Array.from(new Set(employees.map((e) => e.department))).map(
            (dept) => ({
              department: dept,
              monthlyBudgetBdt: 35000,
            }),
          );

    return activeBudgets
      .map((b) => {
        const deptLogs = attendanceLogs.filter(
          (l) =>
            l.department === b.department && l.date.startsWith(monthPrefix),
        );
        const otMinutes = deptLogs.reduce(
          (acc, l) => acc + l.overtimeMinutes,
          0,
        );
        const estimatedOtBdt = deptLogs.reduce((acc, l) => {
          const base = payrollProfiles[l.userId]?.baseSalaryBdt || 50000;
          const hourly = base / 208;
          return (
            acc +
            Math.round(
              (l.overtimeMinutes / 60) * hourly * shift.overtimeMultiplier,
            )
          );
        }, 0);
        const utilizationPct =
          b.monthlyBudgetBdt > 0
            ? Math.round((estimatedOtBdt / b.monthlyBudgetBdt) * 100)
            : 0;
        return {
          department: b.department,
          monthlyBudgetBdt: b.monthlyBudgetBdt,
          otMinutes,
          estimatedOtBdt,
          utilizationPct,
        };
      })
      .sort((a, b) => b.utilizationPct - a.utilizationPct);
  }, [
    departmentOtBudgets,
    employees,
    attendanceLogs,
    payrollProfiles,
    shift.overtimeMultiplier,
    todayKey,
  ]);

  // 5-Day Clickable Department Attendance Heatmap
  const heatmapDates = useMemo(
    () => getDateWindowEndingAt(todayKey, 5),
    [todayKey],
  );
  const heatmapRows = useMemo(() => {
    const depts = Array.from(new Set(employees.map((e) => e.department))).slice(
      0,
      6,
    );
    return depts.map((dept) => {
      const deptStaffCount = Math.max(
        1,
        employees.filter((e) => e.status === "active" && e.department === dept)
          .length,
      );
      const cells = heatmapDates.map((dKey) => {
        const present = attendanceLogs.filter(
          (l) => l.department === dept && l.date === dKey,
        ).length;
        const pct = Math.min(100, Math.round((present / deptStaffCount) * 100));
        return { dateKey: dKey, present, total: deptStaffCount, pct };
      });
      return { dept, cells };
    });
  }, [employees, attendanceLogs, heatmapDates]);

  // 7-Day Absenteeism Trendline
  const absenteeismSeries = useMemo(() => {
    const totalActive = Math.max(
      1,
      employees.filter((e) => e.status === "active").length,
    );
    return trendSeries.map((day) => {
      const absentCount = Math.max(0, totalActive - day.presentCount);
      const absentRatePct = Math.round((absentCount / totalActive) * 100);
      return {
        date: day.date,
        shortDay: day.shortDay,
        absentCount,
        absentRatePct,
      };
    });
  }, [employees, trendSeries]);

  // Live Branch Occupancy Counters
  const branchOccupancy = useMemo(() => {
    return offices
      .filter((o) => o.active)
      .map((branch) => {
        const assigned = employees.filter(
          (e) => e.status === "active" && e.officeLocation === branch.name,
        ).length;
        const liveInBranch = attendanceLogs.filter(
          (l) =>
            l.date === todayKey &&
            !l.clockOutIso &&
            l.locationLabel
              .toLowerCase()
              .includes(branch.name.split(" ")[0].toLowerCase()),
        ).length;
        return {
          id: branch.id,
          name: branch.name,
          assigned: Math.max(assigned, liveInBranch),
          live: liveInBranch,
        };
      });
  }, [offices, employees, attendanceLogs, todayKey]);

  const reportSubtitle = [
    startDate || endDate
      ? `${startDate ? formatDate(startDate) : "..."} ${tr("to", "থেকে")} ${endDate ? formatDate(endDate) : "..."}`
      : tr("All Dates", "সকল তারিখ"),
    selectedDepartment === "all"
      ? tr("All Departments", "সকল বিভাগ")
      : formatDept(selectedDepartment),
    selectedPersonId === "all"
      ? tr("All Staff", "সকল কর্মী")
      : employees.find((e) => e.uid === selectedPersonId)?.displayName ||
        tr("Selected Member", "নির্বাচিত সদস্য"),
  ].join(" · ");

  const executiveSummaryText = useMemo(() => {
    const otFlagged = otBudgetAlerts.filter((b) => b.utilizationPct >= 80);
    if (isBn) {
      return [
        `${companyName} — দৈনিক অপারেশনস ডাইজেস্ট (${formatDate(todayKey)} · ${formatNum(liveTime)} BST)`,
        `লাইভ ক্লক অন: ${formatNum(liveClockedOnNow.length)}/${formatNum(activeStaffHeadcount)} | সময়মতো উপস্থিতির হার: ${formatNum(onTimeRatePct)}% | আজ বিলম্বিত: ${formatNum(lateTodayLogs.length)}`,
        `অপেক্ষমাণ অনুমোদন: ${formatNum(pendingTimesheets.length)}টি টাইমশিট, ${formatNum(pendingLeaves.length)}টি ছুটির আবেদন`,
        otFlagged.length > 0
          ? `ওভারটাইম সীমা সতর্কতা: ${otFlagged.map((o) => `${formatDept(o.department)} (${formatNum(o.utilizationPct)}%)`).join(", ")}`
          : "সকল বিভাগ মাসিক ওভারটাইম বাজেট সীমার মধ্যে রয়েছে।",
      ].join("\n");
    }
    return [
      `${companyName} — Daily Operations Digest (${todayKey} · ${liveTime} BST)`,
      `Live Clocked ON: ${liveClockedOnNow.length}/${activeStaffHeadcount} | On-Time Arrival Rate: ${onTimeRatePct}% | Late Today: ${lateTodayLogs.length}`,
      `Pending Approvals: ${pendingTimesheets.length} timesheets, ${pendingLeaves.length} leave requests`,
      otFlagged.length > 0
        ? `OT Cap Watch: ${otFlagged.map((o) => `${o.department} (${o.utilizationPct}%)`).join(", ")}`
        : "All departments within monthly OT budget caps.",
    ].join("\n");
  }, [
    isBn,
    companyName,
    todayKey,
    liveTime,
    liveClockedOnNow.length,
    activeStaffHeadcount,
    onTimeRatePct,
    lateTodayLogs.length,
    pendingTimesheets.length,
    pendingLeaves.length,
    otBudgetAlerts,
    formatDate,
    formatNum,
    formatDept,
  ]);

  const handleGenerateExecutiveDigestPDF = () => {
    if (isBn) {
      printUnicodePdfReport({
        title: `${companyName} — নির্বাহী উপস্থিতি ও ওভারটাইম ডাইজেস্ট`,
        subtitle: `প্রস্তুতকৃত ${formatDate(todayKey)} · ${formatNum(liveTime)} BST | ${reportSubtitle}`,
        lang: "bn",
        columns: [
          "মেট্রিক / বিভাগ",
          "অবস্থা / ব্যয়",
          "লক্ষ্য / মাসিক সীমা",
          "ব্যবহার হার",
        ],
        rows: [
          [
            "লাইভ ক্লক অন",
            `${formatNum(liveClockedOnNow.length)} / ${formatNum(activeStaffHeadcount)}`,
            "সক্রিয় জনবল",
            "—",
          ],
          [
            "সময়মতো উপস্থিতির হার",
            `${formatNum(onTimeRatePct)}%`,
            `${formatNum(lateTodayLogs.length)} জন বিলম্বিত`,
            "—",
          ],
          [
            "কার্যকর ও ওভারটাইম ঘণ্টা",
            formatMinutes(totalFilteredActiveMins),
            `+${formatMinutes(totalFilteredOTMins)} ওটি`,
            `${formatNum(totalFilteredIdleMins)} মি. নিষ্ক্রিয়`,
          ],
          [
            "অপেক্ষমাণ অনুমোদন",
            `${formatNum(pendingApprovalsCount)}টি`,
            `${formatNum(pendingTimesheets.length)} লগ · ${formatNum(pendingLeaves.length)} ছুটি`,
            "—",
          ],
          ...otBudgetAlerts.map((b) => [
            formatDept(b.department),
            `৳${formatNum(b.estimatedOtBdt)}`,
            `৳${formatNum(b.monthlyBudgetBdt)}`,
            `${formatNum(b.utilizationPct)}%`,
          ]),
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
    doc.text(`${companyName} — Executive Attendance & OT Digest`, 40, 46);
    doc.setFontSize(10);
    doc.setTextColor(90);
    doc.text(
      `Generated ${todayKey} · ${liveTime} BST | ${reportSubtitle}`,
      40,
      64,
    );

    autoTable(doc, {
      startY: 82,
      head: [["Metric", "Value"]],
      body: [
        [
          "Live Clocked ON",
          `${liveClockedOnNow.length} / ${activeStaffHeadcount}`,
        ],
        [
          "On-Time Arrival Rate",
          `${onTimeRatePct}% (${lateTodayLogs.length} late today)`,
        ],
        [
          "Productive & OT Hours",
          `${formatMinutesAsHours(totalFilteredActiveMins)} (+${formatMinutesAsHours(totalFilteredOTMins)} OT)`,
        ],
        [
          "Pending Approvals",
          `${pendingTimesheets.length} logs · ${pendingLeaves.length} leaves`,
        ],
      ],
      headStyles: { fillColor: [15, 118, 110] },
    });

    const afterMetricsY =
      (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
        ?.finalY || 220;
    autoTable(doc, {
      startY: afterMetricsY + 18,
      head: [
        ["Department", "Est. OT (BDT)", "Monthly Cap (BDT)", "Utilization"],
      ],
      body: otBudgetAlerts.map((b) => [
        b.department,
        `BDT ${b.estimatedOtBdt.toLocaleString("en-US")}`,
        `BDT ${b.monthlyBudgetBdt.toLocaleString("en-US")}`,
        `${b.utilizationPct}%`,
      ]),
      headStyles: { fillColor: [24, 24, 27] },
    });

    doc.save(`Counted_Executive_Digest_${todayKey}.pdf`);
  };

  const hasActiveFilters =
    !!startDate ||
    !!endDate ||
    selectedPersonId !== "all" ||
    selectedDepartment !== "all" ||
    statusFilter !== "all" ||
    searchQuery.trim().length > 0;

  const applyDatePreset = (preset: "today" | "7d" | "all") => {
    if (preset === "today") {
      setStartDate(todayKey);
      setEndDate(todayKey);
    } else if (preset === "7d") {
      setStartDate(getPreviousDateKey(6));
      setEndDate(todayKey);
    } else {
      setStartDate("");
      setEndDate("");
    }
  };

  const resetFilters = () => {
    setStartDate("");
    setEndDate("");
    setSelectedPersonId("all");
    setSelectedDepartment("all");
    setStatusFilter("all");
    setSearchQuery("");
  };

  const handleToggleDayBarFilter = (dateKey: string) => {
    if (startDate === dateKey && endDate === dateKey) {
      setStartDate("");
      setEndDate("");
    } else {
      setStartDate(dateKey);
      setEndDate(dateKey);
    }
  };

  // Chart SVG Geometry
  const chartWidth = 640;
  const chartHeight = 232;
  const padLeft = 40;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 34;
  const plotWidth = chartWidth - padLeft - padRight;
  const plotHeight = chartHeight - padTop - padBottom;
  const slotWidth = plotWidth / Math.max(1, trendSeries.length);

  const maxChartY = useMemo(() => {
    if (chartMode === "hours") {
      const peak = Math.max(10, ...trendSeries.map((d) => d.totalHours));
      return Math.ceil(peak / 5) * 5;
    }
    const peak = Math.max(4, ...trendSeries.map((d) => d.presentCount));
    return Math.ceil(peak / 2) * 2;
  }, [trendSeries, chartMode]);

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => {
    const val = Math.round(maxChartY * ratio);
    return {
      ratio,
      y: padTop + plotHeight * (1 - ratio),
      label:
        chartMode === "hours"
          ? isBn
            ? `${formatNum(val)}ঘ`
            : `${val}h`
          : formatNum(val),
    };
  });

  const trendCurvePoints = useMemo(() => {
    return trendSeries.map((d, idx) => {
      const cx = padLeft + idx * slotWidth + slotWidth / 2;
      const val = chartMode === "hours" ? d.activeHours : d.onTimeCount;
      const cy =
        padTop + plotHeight * (1 - Math.min(1, val / Math.max(1, maxChartY)));
      return { x: cx, y: cy };
    });
  }, [trendSeries, slotWidth, plotHeight, maxChartY, chartMode]);

  const trendPathD = useMemo(
    () => buildSmoothPath(trendCurvePoints),
    [trendCurvePoints],
  );
  const hoveredDay = hoveredDayIdx !== null ? trendSeries[hoveredDayIdx] : null;

  // Donut SVG Geometry
  const donutSize = 188;
  const donutCenter = donutSize / 2;
  const donutRadius = 68;
  const donutCircumference = 2 * Math.PI * donutRadius;

  const donutSegments = useMemo(() => {
    const total = Math.max(
      1,
      compositionData.slices.reduce((acc, s) => acc + s.count, 0),
    );
    let cumulative = 0;
    return compositionData.slices.map((slice) => {
      const fraction = slice.count / total;
      const dashLength = fraction * donutCircumference;
      const dashOffset = -cumulative * donutCircumference;
      cumulative += fraction;
      return {
        ...slice,
        dashLength,
        dashOffset,
      };
    });
  }, [compositionData.slices, donutCircumference]);

  const activeHoveredSlice = hoveredDonutId
    ? compositionData.slices.find((s) => s.id === hoveredDonutId) || null
    : null;

  const attendanceTableColumns: ResizableColumn<AttendanceLog>[] = useMemo(
    () => [
      {
        id: "employee",
        label: tr("Employee", "কর্মচারী"),
        defaultWidth: 210,
        minWidth: 150,
        renderCell: (log) => (
          <button
            type="button"
            onClick={() => onInspectTimeline(log.userId)}
            className="text-left group min-w-0 max-w-full"
          >
            <div className="font-medium text-zinc-950 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-400 truncate">
              {log.userName}
            </div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
              {formatDept(log.department)} · {log.source}
              {log.syncedOffline
                ? tr(" · offline-synced", " · অফলাইন-সিঙ্ক")
                : ""}
            </div>
          </button>
        ),
      },
      {
        id: "date",
        label: tr("Date", "তারিখ"),
        defaultWidth: 110,
        minWidth: 95,
        renderCell: (log) => (
          <span className="font-mono text-xs text-zinc-600 dark:text-zinc-300 tabular-nums whitespace-nowrap">
            {formatDate(log.date)}
          </span>
        ),
      },
      {
        id: "clock",
        label: tr("Clock ON / OUT", "ক্লক অন / আউট"),
        defaultWidth: 135,
        minWidth: 115,
        renderCell: (log) => (
          <span className="font-mono text-xs text-zinc-800 dark:text-zinc-200 tabular-nums whitespace-nowrap">
            {log.clockInIso ? formatNum(log.clockInIso.slice(11, 16)) : "--"} –{" "}
            {log.clockOutIso
              ? formatNum(log.clockOutIso.slice(11, 16))
              : tr("Active", "সক্রিয়")}
          </span>
        ),
      },
      {
        id: "geofence",
        label: tr("Geolocation", "জিওলোকেশন"),
        defaultWidth: 205,
        minWidth: 150,
        renderCell: (log) => (
          <div className="text-xs min-w-0">
            <div className="flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300">
              <MapPin
                className={`w-3.5 h-3.5 shrink-0 ${
                  log.withinGeofence
                    ? "text-teal-600 dark:text-teal-400"
                    : "text-amber-600"
                }`}
              />
              <span className="truncate">{log.locationLabel}</span>
            </div>
            <div className="text-[11px] font-mono text-zinc-500 tabular-nums truncate">
              {log.withinGeofence
                ? tr("Inside Geofence", "জিওফেন্সের ভেতরে")
                : tr(
                    `${log.distanceMeters}m from site`,
                    `সাইট থেকে ${formatNum(log.distanceMeters)} মি.`,
                  )}
            </div>
          </div>
        ),
      },
      {
        id: "activeIdle",
        label: tr("Active / Idle", "কার্যকর / নিষ্ক্রিয়"),
        defaultWidth: 145,
        minWidth: 115,
        align: "right",
        renderCell: (log) => {
          const totalTracked = log.activeMinutes + log.idleMinutes;
          const focusPct =
            totalTracked > 0
              ? Math.round((log.activeMinutes / totalTracked) * 100)
              : 100;
          return (
            <div className="font-mono text-xs tabular-nums whitespace-nowrap text-right">
              <div className="text-zinc-700 dark:text-zinc-300">
                {formatMinutes(log.activeMinutes)} /{" "}
                {formatNum(log.idleMinutes)}
                {tr("m", " মি.")}
              </div>
              <div
                className={`text-[11px] ${
                  focusPct >= 88
                    ? "text-teal-700 dark:text-teal-400"
                    : focusPct >= 75
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {formatNum(focusPct)}% {tr("focus", "মনোযোগ")}
              </div>
            </div>
          );
        },
      },
      {
        id: "lateOt",
        label: tr("Late / OT", "বিলম্ব / ওভারটাইম"),
        defaultWidth: 155,
        minWidth: 125,
        align: "right",
        renderCell: (log) => (
          <div className="font-mono text-xs tabular-nums whitespace-nowrap">
            <span
              className={
                log.isLate
                  ? "text-rose-600 dark:text-rose-400 font-semibold"
                  : "text-zinc-500"
              }
            >
              {formatNum(log.lateMinutes)}
              {tr("m late", " মি. বিলম্ব")}
            </span>
            <span className="mx-1 text-zinc-400">/</span>
            <span className="text-teal-700 dark:text-teal-400">
              {formatNum(log.overtimeMinutes)}
              {tr("m OT", " মি. ওটি")}
            </span>
          </div>
        ),
      },
      {
        id: "approval",
        label: tr("Approval", "অনুমোদন"),
        defaultWidth: 100,
        minWidth: 85,
        renderCell: (log) => (
          <span
            className={`text-xs font-medium ${
              log.approvalStatus === "approved"
                ? "text-teal-700 dark:text-teal-400"
                : log.approvalStatus === "rejected"
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-amber-600 dark:text-amber-400"
            }`}
          >
            {formatStatus(log.approvalStatus)}
          </span>
        ),
      },
      {
        id: "actions",
        label: tr("Actions", "কার্যক্রম"),
        defaultWidth: 165,
        minWidth: 140,
        align: "right",
        renderCell: (log) =>
          isManagerOrAdmin ? (
            <div className="inline-flex items-center gap-1.5 justify-end">
              {log.approvalStatus !== "approved" && (
                <button
                  type="button"
                  onClick={() => void onApproveRejectLog(log.id, "approved")}
                  title={tr("Approve time log", "লগ অনুমোদন করুন")}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-xs font-medium whitespace-nowrap"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{tr("Approve", "অনুমোদন")}</span>
                </button>
              )}
              {log.approvalStatus !== "rejected" && (
                <button
                  type="button"
                  onClick={() => void onApproveRejectLog(log.id, "rejected")}
                  title={tr("Reject time log", "লগ প্রত্যাখ্যান করুন")}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-medium whitespace-nowrap"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>{tr("Reject", "প্রত্যাখ্যান")}</span>
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onInspectTimeline(log.userId)}
              className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
            >
              {tr("View Timeline", "টাইমলাইন দেখুন")}
            </button>
          ),
      },
    ],
    [
      isManagerOrAdmin,
      onInspectTimeline,
      onApproveRejectLog,
      tr,
      formatNum,
      formatDate,
      formatMinutes,
      formatStatus,
      formatDept,
    ],
  );

  return (
    <div className="space-y-6">
      {/* Unboxed Executive Header + Exports */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono text-teal-700 dark:text-teal-400 tabular-nums">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>
              {tr("Asia/Dhaka", "এশিয়া/ঢাকা")} · {formatNum(liveTime)} BST
            </span>
            <span className="text-zinc-300 dark:text-zinc-700">|</span>
            <span className="text-zinc-500 dark:text-zinc-400 font-sans">
              {tr(
                `${filteredLogs.length} records in scope`,
                `আওতাধীন ${formatNum(filteredLogs.length)}টি রেকর্ড`,
              )}
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
            {tr("Live Operations Dashboard", "লাইভ অপারেশনস ড্যাশবোর্ড")}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canExport && (
            <>
              <button
                type="button"
                onClick={() =>
                  exportAttendanceToExcel(
                    filteredLogs,
                    leaveRequests,
                    `Counted_Report_${todayKey}`,
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>{tr("Excel Export", "এক্সেল এক্সপোর্ট")}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  exportAttendanceToPDF(
                    filteredLogs,
                    tr(
                      "Counted Workforce Attendance & Overtime Report",
                      "Counted জনবল উপস্থিতি ও ওভারটাইম প্রতিবেদন",
                    ),
                    reportSubtitle,
                    lang,
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-800 hover:bg-zinc-800 dark:hover:bg-zinc-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{tr("PDF Report", "পিডিএফ প্রতিবেদন")}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  exportAttendanceToCSV(
                    filteredLogs,
                    `Counted_Payroll_${todayKey}`,
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{tr("CSV", "সিএসভি")}</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setDigestModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>{tr("Executive Digest", "নির্বাহী ডাইজেস্ট")}</span>
          </button>
          {onQuickNavigate && (
            <button
              type="button"
              onClick={() => onQuickNavigate("clock")}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-teal-200 dark:border-teal-800/70 bg-teal-50/50 dark:bg-teal-950/20 text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/40 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Activity className="w-3.5 h-3.5" />
              <span>{tr("Time Terminal", "টাইম টার্মিনাল")}</span>
            </button>
          )}
        </div>
      </div>

      {/* Slim Single-Row Filter Strip */}
      <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 mr-1">
            <Filter className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span className="hidden sm:inline">
              {tr("Filter:", "ফিল্টার:")}
            </span>
          </div>

          <div className="inline-flex items-center gap-1 p-0.5 bg-zinc-100 dark:bg-zinc-950 rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => applyDatePreset("today")}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                startDate === todayKey && endDate === todayKey
                  ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              {tr("Today", "আজ")}
            </button>
            <button
              type="button"
              onClick={() => applyDatePreset("7d")}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                startDate === getPreviousDateKey(6) && endDate === todayKey
                  ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              {tr("7 Days", "৭ দিন")}
            </button>
            <button
              type="button"
              onClick={() => applyDatePreset("all")}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                !startDate && !endDate
                  ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              {tr("All", "সকল")}
            </button>
          </div>

          <div className="relative w-36 shrink-0">
            <Calendar className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              aria-label={tr("From date", "শুরুর তারিখ")}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full pl-8 pr-2 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="relative w-36 shrink-0">
            <Calendar className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              aria-label={tr("To date", "শেষ তারিখ")}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full pl-8 pr-2 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <select
            aria-label={tr("Filter by person", "কর্মী অনুযায়ী ফিল্টার")}
            value={selectedPersonId}
            onChange={(e) => setSelectedPersonId(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 min-w-[140px]"
          >
            <option value="all">
              {tr(
                `All Staff (${employees.length})`,
                `সকল কর্মী (${formatNum(employees.length)})`,
              )}
            </option>
            {employees.map((emp) => (
              <option key={emp.uid} value={emp.uid}>
                {emp.displayName}
              </option>
            ))}
          </select>

          <select
            aria-label={tr("Filter by department", "বিভাগ অনুযায়ী ফিল্টার")}
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 min-w-[145px]"
          >
            <option value="all">{tr("All Departments", "সকল বিভাগ")}</option>
            {departmentOptions.map((dept) => (
              <option key={dept} value={dept}>
                {formatDept(dept)}
              </option>
            ))}
          </select>

          <div className="relative flex-1 min-w-[150px]">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr(
                "Search member or office...",
                "সদস্য বা অফিস খুঁজুন...",
              )}
              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{tr("Reset", "রিসেট")}</span>
            </button>
          )}
        </div>

        {(savedFilters.length > 0 || onSaveFilter) && (
          <div className="mt-2.5 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mr-1">
                {tr("Saved Views:", "সংরক্ষিত ভিউ:")}
              </span>
              {savedFilters.map((view) => (
                <div
                  key={view.id}
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2 py-1"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setStartDate(view.startDate);
                      setEndDate(view.endDate);
                      setSelectedPersonId(view.personId);
                      setSelectedDepartment(view.department);
                      setStatusFilter(view.status);
                    }}
                    className="font-medium text-zinc-700 dark:text-zinc-200 hover:text-teal-700 dark:hover:text-teal-400 whitespace-nowrap"
                  >
                    {view.name}
                  </button>
                  {onDeleteFilter && (
                    <button
                      type="button"
                      onClick={() => onDeleteFilter(view.id)}
                      aria-label={tr(
                        `Remove ${view.name}`,
                        `${view.name} মুছুন`,
                      )}
                      className="text-zinc-400 hover:text-rose-500 ml-0.5"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>

            {onSaveFilter && (
              <div className="flex items-center gap-1.5">
                {showSaveViewInput ? (
                  <>
                    <input
                      type="text"
                      value={savingViewName}
                      onChange={(e) => setSavingViewName(e.target.value)}
                      placeholder={tr("View name...", "ভিউয়ের নাম...")}
                      className="px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white w-36"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean = savingViewName.trim();
                        if (!clean) return;
                        onSaveFilter({
                          id: `view_${Date.now()}`,
                          name: clean,
                          startDate,
                          endDate,
                          personId: selectedPersonId,
                          department: selectedDepartment,
                          status: statusFilter,
                        });
                        setSavingViewName("");
                        setShowSaveViewInput(false);
                      }}
                      className="px-2.5 py-1 rounded-md bg-teal-700 text-white font-medium whitespace-nowrap"
                    >
                      {tr("Save", "সংরক্ষণ")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSaveViewInput(false)}
                      className="px-2 py-1 text-zinc-500 hover:text-zinc-800 dark:hover:text-white"
                    >
                      {tr("Cancel", "বাতিল")}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowSaveViewInput(true)}
                    className="text-[11px] font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
                  >
                    {tr("+ Save Current View", "+ বর্তমান ভিউ সংরক্ষণ")}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 4 Interactive Hover-Elevated KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            id: "active",
            label: tr("Live Clocked ON", "সরাসরি ক্লক অন"),
            value: `${formatNum(liveClockedOnNow.length)} / ${formatNum(activeStaffHeadcount)}`,
            sub: tr(
              `${todayLogs.length} clocked in today`,
              `আজ ${formatNum(todayLogs.length)} জন উপস্থিত`,
            ),
            tone: "text-teal-700 dark:text-teal-400",
            icon: Users,
            onClick: () =>
              setStatusFilter((prev) => (prev === "active" ? "all" : "active")),
            activeRing: statusFilter === "active",
          },
          {
            id: "late",
            label: tr("On-Time Arrival Rate", "সময়মতো উপস্থিতির হার"),
            value: `${formatNum(onTimeRatePct)}%`,
            sub: tr(
              `${lateTodayLogs.length} late today · ${shift.graceMinutes}m grace`,
              `আজ ${formatNum(lateTodayLogs.length)} জন বিলম্বিত · ${formatNum(shift.graceMinutes)} মি. ছাড়`,
            ),
            tone:
              lateTodayLogs.length > 0
                ? "text-amber-600 dark:text-amber-400"
                : "text-teal-700 dark:text-teal-400",
            icon: AlertTriangle,
            onClick: () =>
              setStatusFilter((prev) => (prev === "late" ? "all" : "late")),
            activeRing: statusFilter === "late",
          },
          {
            id: "hours",
            label: tr("Productive & OT Hours", "কার্যকর ও ওভারটাইম ঘণ্টা"),
            value: formatMinutes(totalFilteredActiveMins),
            sub: tr(
              `+${formatMinutes(totalFilteredOTMins)} OT · ${totalFilteredIdleMins}m idle`,
              `+${formatMinutes(totalFilteredOTMins)} ওটি · ${formatNum(totalFilteredIdleMins)} মি. নিষ্ক্রিয়`,
            ),
            tone: "text-zinc-950 dark:text-white",
            icon: Clock,
            onClick: () =>
              setChartMode((prev) =>
                prev === "hours" ? "headcount" : "hours",
              ),
            activeRing: false,
          },
          {
            id: "pending",
            label: tr("Pending Approvals", "অপেক্ষমাণ অনুমোদন"),
            value: formatNum(pendingApprovalsCount),
            sub: tr(
              `${pendingTimesheets.length} logs · ${pendingLeaves.length} leave requests`,
              `${formatNum(pendingTimesheets.length)}টি লগ · ${formatNum(pendingLeaves.length)}টি ছুটির আবেদন`,
            ),
            tone:
              pendingApprovalsCount > 0
                ? "text-rose-600 dark:text-rose-400"
                : "text-zinc-950 dark:text-white",
            icon: CalendarClock,
            onClick: () => {
              setQueueTab("approvals");
              setStatusFilter((prev) =>
                prev === "pending" ? "all" : "pending",
              );
            },
            activeRing: statusFilter === "pending",
          },
        ].map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.button
              type="button"
              key={kpi.id}
              onClick={kpi.onClick}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -2 }}
              transition={{
                duration: 0.18,
                delay: idx * 0.04,
                ease: [0.16, 1, 0.3, 1],
              }}
              className={`text-left bg-white dark:bg-zinc-900 border rounded-xl p-4 transition-colors ${
                kpi.activeRing
                  ? "border-teal-600 dark:border-teal-500 ring-1 ring-teal-600/30"
                  : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  {kpi.label}
                </span>
                <Icon className="w-4 h-4 text-zinc-400 dark:text-zinc-500 shrink-0" />
              </div>
              <div
                className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${kpi.tone}`}
              >
                {kpi.value}
              </div>
              <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums truncate">
                {kpi.sub}
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Interactive Graphical Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* 7-Day Interactive SVG Column & Trend Chart */}
        <section className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                <h2 className="font-display text-sm font-semibold text-zinc-950 dark:text-white">
                  {tr(
                    "7-Day Attendance & Productivity Trend",
                    "৭ দিনের উপস্থিতি ও উৎপাদনশীলতা প্রবণতা",
                  )}
                </h2>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {tr(
                  "Hover bars for daily breakdown · Click a day to filter report",
                  "দৈনিক বিবরণ দেখতে বারে মাউস নিন · প্রতিবেদন ফিল্টার করতে দিনে ক্লিক করুন",
                )}
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-0.5 bg-zinc-100 dark:bg-zinc-950 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => setChartMode("hours")}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  chartMode === "hours"
                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                    : "text-zinc-600 dark:text-zinc-400"
                }`}
              >
                {tr("Hours & OT", "ঘণ্টা ও ওভারটাইম")}
              </button>
              <button
                type="button"
                onClick={() => setChartMode("headcount")}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  chartMode === "headcount"
                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                    : "text-zinc-600 dark:text-zinc-400"
                }`}
              >
                {tr("Staff & Lates", "জনবল ও বিলম্ব")}
              </button>
            </div>
          </div>

          <div className="relative select-none">
            {/* Floating Hover Tooltip */}
            {hoveredDay && hoveredDayIdx !== null && (
              <motion.div
                initial={{ opacity: 0, y: 4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.12 }}
                style={{
                  left: `${Math.min(
                    72,
                    Math.max(
                      4,
                      ((hoveredDayIdx + 0.5) / trendSeries.length) * 100 - 14,
                    ),
                  )}%`,
                }}
                className="pointer-events-none absolute top-1 z-20 w-52 rounded-lg bg-zinc-950 dark:bg-zinc-800 text-white border border-zinc-800 dark:border-zinc-700 shadow-xl px-3 py-2.5 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between border-b border-zinc-800 dark:border-zinc-700 pb-1">
                  <span className="font-semibold">
                    {hoveredDay.shortDay}, {hoveredDay.shortDate}
                  </span>
                  <span className="font-mono text-[10px] text-teal-400">
                    {hoveredDay.isToday
                      ? tr("TODAY", "আজ")
                      : formatDate(hoveredDay.date)}
                  </span>
                </div>
                <div className="flex items-center justify-between tabular-nums">
                  <span className="text-zinc-400">
                    {tr("Active Hours", "কার্যকর ঘণ্টা")}
                  </span>
                  <span className="font-mono font-semibold text-teal-400">
                    {formatNum(hoveredDay.activeHours)}
                    {tr("h", " ঘণ্টা")}
                  </span>
                </div>
                <div className="flex items-center justify-between tabular-nums">
                  <span className="text-zinc-400">
                    {tr("Overtime", "ওভারটাইম")}
                  </span>
                  <span className="font-mono font-semibold text-amber-400">
                    +{formatNum(hoveredDay.overtimeHours)}
                    {tr("h", " ঘণ্টা")}
                  </span>
                </div>
                <div className="flex items-center justify-between tabular-nums">
                  <span className="text-zinc-400">
                    {tr("Staff / Late", "উপস্থিত / বিলম্ব")}
                  </span>
                  <span className="font-mono">
                    {formatNum(hoveredDay.presentCount)} {tr("in", "জন")} ·{" "}
                    <span
                      className={
                        hoveredDay.lateCount > 0
                          ? "text-rose-400 font-semibold"
                          : ""
                      }
                    >
                      {formatNum(hoveredDay.lateCount)} {tr("late", "বিলম্ব")}
                    </span>
                  </span>
                </div>
              </motion.div>
            )}

            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full h-56 overflow-visible"
              onMouseLeave={() => setHoveredDayIdx(null)}
            >
              {/* Horizontal Gridlines & Y-Axis Labels */}
              {yTicks.map((tick) => (
                <g key={tick.ratio}>
                  <line
                    x1={padLeft}
                    y1={tick.y}
                    x2={chartWidth - padRight}
                    y2={tick.y}
                    stroke="currentColor"
                    strokeDasharray={tick.ratio === 0 ? undefined : "3 3"}
                    className={
                      tick.ratio === 0
                        ? "text-zinc-200 dark:text-zinc-800"
                        : "text-zinc-100 dark:text-zinc-800/80"
                    }
                    strokeWidth={1}
                  />
                  <text
                    x={padLeft - 8}
                    y={tick.y + 3.5}
                    textAnchor="end"
                    className="fill-zinc-400 dark:fill-zinc-500 font-mono text-[10px]"
                  >
                    {tick.label}
                  </text>
                </g>
              ))}

              {/* Columns per Day */}
              {trendSeries.map((day, idx) => {
                const slotX = padLeft + idx * slotWidth;
                const centerX = slotX + slotWidth / 2;
                const isHovered = hoveredDayIdx === idx;
                const baseY = padTop + plotHeight;

                if (chartMode === "hours") {
                  const barW = Math.min(34, slotWidth * 0.44);
                  const activeH = Math.max(
                    day.activeHours > 0 ? 4 : 0,
                    (day.activeHours / Math.max(1, maxChartY)) * plotHeight,
                  );
                  const otH = Math.max(
                    day.overtimeHours > 0 ? 3 : 0,
                    (day.overtimeHours / Math.max(1, maxChartY)) * plotHeight,
                  );
                  const activeY = baseY - activeH;
                  const otY = activeY - otH;

                  return (
                    <g
                      key={day.date}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredDayIdx(idx)}
                      onClick={() => handleToggleDayBarFilter(day.date)}
                    >
                      {/* Hover column highlight */}
                      {isHovered && (
                        <>
                          <rect
                            x={slotX + 4}
                            y={padTop}
                            width={slotWidth - 8}
                            height={plotHeight}
                            rx={6}
                            className="fill-zinc-100/80 dark:fill-zinc-800/50"
                          />
                          <line
                            x1={centerX}
                            y1={padTop}
                            x2={centerX}
                            y2={baseY}
                            stroke="#0f766e"
                            strokeWidth={1}
                            strokeDasharray="3 3"
                            opacity={0.55}
                          />
                        </>
                      )}

                      {/* Active Hours Bar */}
                      <motion.rect
                        key={`act-${day.date}-${chartMode}-${selectedDepartment}-${selectedPersonId}`}
                        x={centerX - barW / 2}
                        width={barW}
                        rx={4}
                        initial={{ y: baseY, height: 0 }}
                        animate={{ y: activeY, height: activeH }}
                        transition={{
                          duration: 0.42,
                          delay: idx * 0.04,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className={
                          day.isFilteredSingleDay || isHovered
                            ? "fill-teal-600 dark:fill-teal-400"
                            : "fill-teal-700/85 dark:fill-teal-500/80"
                        }
                      />

                      {/* Overtime Stacked Bar */}
                      {otH > 0 && (
                        <motion.rect
                          key={`ot-${day.date}-${chartMode}-${selectedDepartment}-${selectedPersonId}`}
                          x={centerX - barW / 2}
                          width={barW}
                          rx={3}
                          initial={{ y: baseY, height: 0 }}
                          animate={{ y: otY, height: Math.max(0, otH - 1.5) }}
                          transition={{
                            duration: 0.42,
                            delay: idx * 0.04 + 0.06,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className={
                            isHovered
                              ? "fill-amber-400"
                              : "fill-amber-500/90 dark:fill-amber-500"
                          }
                        />
                      )}

                      {/* X Axis Labels */}
                      <text
                        x={centerX}
                        y={baseY + 15}
                        textAnchor="middle"
                        className={`font-sans text-[11px] font-medium ${
                          day.isFilteredSingleDay || isHovered
                            ? "fill-teal-700 dark:fill-teal-400 font-semibold"
                            : "fill-zinc-600 dark:fill-zinc-400"
                        }`}
                      >
                        {day.shortDay}
                      </text>
                      <text
                        x={centerX}
                        y={baseY + 27}
                        textAnchor="middle"
                        className="fill-zinc-400 dark:fill-zinc-500 font-mono text-[9.5px]"
                      >
                        {day.shortDate}
                      </text>

                      {/* Generous invisible hit area */}
                      <rect
                        x={slotX}
                        y={padTop}
                        width={slotWidth}
                        height={plotHeight + padBottom}
                        fill="transparent"
                      />
                    </g>
                  );
                }

                // Headcount & Late Grouped Bars
                const barW = Math.min(18, slotWidth * 0.25);
                const onTimeH = Math.max(
                  day.onTimeCount > 0 ? 4 : 0,
                  (day.onTimeCount / Math.max(1, maxChartY)) * plotHeight,
                );
                const lateH = Math.max(
                  day.lateCount > 0 ? 4 : 0,
                  (day.lateCount / Math.max(1, maxChartY)) * plotHeight,
                );
                return (
                  <g
                    key={day.date}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredDayIdx(idx)}
                    onClick={() => handleToggleDayBarFilter(day.date)}
                  >
                    {isHovered && (
                      <rect
                        x={slotX + 4}
                        y={padTop}
                        width={slotWidth - 8}
                        height={plotHeight}
                        rx={6}
                        className="fill-zinc-100/80 dark:fill-zinc-800/50"
                      />
                    )}
                    <motion.rect
                      key={`ontime-${day.date}-${chartMode}`}
                      x={centerX - barW - 2}
                      width={barW}
                      rx={3}
                      initial={{ y: baseY, height: 0 }}
                      animate={{ y: baseY - onTimeH, height: onTimeH }}
                      transition={{
                        duration: 0.4,
                        delay: idx * 0.04,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className={
                        isHovered
                          ? "fill-teal-600 dark:fill-teal-400"
                          : "fill-teal-700/85 dark:fill-teal-500/85"
                      }
                    />
                    <motion.rect
                      key={`late-${day.date}-${chartMode}`}
                      x={centerX + 2}
                      width={barW}
                      rx={3}
                      initial={{ y: baseY, height: 0 }}
                      animate={{ y: baseY - lateH, height: lateH }}
                      transition={{
                        duration: 0.4,
                        delay: idx * 0.04 + 0.05,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className={
                        isHovered ? "fill-rose-500" : "fill-rose-500/85"
                      }
                    />
                    <text
                      x={centerX}
                      y={baseY + 15}
                      textAnchor="middle"
                      className={`font-sans text-[11px] font-medium ${
                        day.isFilteredSingleDay || isHovered
                          ? "fill-teal-700 dark:fill-teal-400 font-semibold"
                          : "fill-zinc-600 dark:fill-zinc-400"
                      }`}
                    >
                      {day.shortDay}
                    </text>
                    <text
                      x={centerX}
                      y={baseY + 27}
                      textAnchor="middle"
                      className="fill-zinc-400 dark:fill-zinc-500 font-mono text-[9.5px]"
                    >
                      {day.shortDate}
                    </text>
                    <rect
                      x={slotX}
                      y={padTop}
                      width={slotWidth}
                      height={plotHeight + padBottom}
                      fill="transparent"
                    />
                  </g>
                );
              })}

              {/* Smooth Trend Curve Overlay */}
              {trendPathD && (
                <motion.path
                  key={`curve-${chartMode}-${selectedDepartment}-${selectedPersonId}`}
                  d={trendPathD}
                  fill="none"
                  stroke="#14b8a6"
                  strokeWidth={2}
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 0.9 }}
                  transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none"
                />
              )}

              {/* Highlight Node on Hover */}
              {hoveredDayIdx !== null && trendCurvePoints[hoveredDayIdx] && (
                <g className="pointer-events-none">
                  <circle
                    cx={trendCurvePoints[hoveredDayIdx].x}
                    cy={trendCurvePoints[hoveredDayIdx].y}
                    r={6}
                    fill="#14b8a6"
                    opacity={0.22}
                  />
                  <circle
                    cx={trendCurvePoints[hoveredDayIdx].x}
                    cy={trendCurvePoints[hoveredDayIdx].y}
                    r={3.5}
                    className="fill-white dark:fill-zinc-900"
                    stroke="#0f766e"
                    strokeWidth={2}
                  />
                </g>
              )}
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs">
            <div className="flex items-center gap-4 text-zinc-600 dark:text-zinc-400">
              {chartMode === "hours" ? (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-teal-700 dark:bg-teal-500" />
                    {tr("Active Hours", "কার্যকর ঘণ্টা")}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-amber-500" />
                    {tr("Overtime", "ওভারটাইম")}
                  </span>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-teal-700 dark:bg-teal-500" />
                    {tr("On-Time Staff", "সময়মতো কর্মী")}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-rose-500" />
                    {tr("Late Arrivals", "বিলম্বে উপস্থিতি")}
                  </span>
                </>
              )}
            </div>
            {(startDate || endDate) && (
              <span className="font-mono text-[11px] text-teal-700 dark:text-teal-400">
                {tr("Range:", "সীমা:")}{" "}
                {startDate ? formatDate(startDate) : "..."} {tr("to", "থেকে")}{" "}
                {endDate ? formatDate(endDate) : "..."}
              </span>
            )}
          </div>
        </section>

        {/* Interactive Animated Workforce Composition Donut + Department Share */}
        <section className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PieChart className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <h2 className="font-display text-sm font-semibold text-zinc-950 dark:text-white">
                {tr(
                  "Workforce Status & Dept Share",
                  "জনবলের অবস্থা ও বিভাগীয় অংশ",
                )}
              </h2>
            </div>
            <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
              {targetReferenceDate === todayKey
                ? tr("Live Today", "আজ লাইভ")
                : formatDate(targetReferenceDate)}
            </span>
          </div>

          {/* Interactive SVG Donut + Dynamic Center Readout */}
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div
              className="relative shrink-0"
              style={{ width: donutSize, height: donutSize }}
            >
              <svg
                width={donutSize}
                height={donutSize}
                viewBox={`0 0 ${donutSize} ${donutSize}`}
                className="-rotate-90"
                onMouseLeave={() => setHoveredDonutId(null)}
              >
                <circle
                  cx={donutCenter}
                  cy={donutCenter}
                  r={donutRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={18}
                  className="text-zinc-100 dark:text-zinc-800"
                />
                {donutSegments.map((seg) => {
                  if (seg.count <= 0) return null;
                  const isHovered = hoveredDonutId === seg.id;
                  const dimmed = hoveredDonutId !== null && !isHovered;
                  return (
                    <motion.circle
                      key={`${seg.id}-${targetReferenceDate}-${selectedDepartment}`}
                      cx={donutCenter}
                      cy={donutCenter}
                      r={donutRadius}
                      fill="none"
                      strokeDasharray={`${seg.dashLength} ${donutCircumference}`}
                      strokeDashoffset={seg.dashOffset}
                      strokeLinecap="butt"
                      initial={{ opacity: 0, strokeWidth: 14 }}
                      animate={{
                        opacity: dimmed ? 0.42 : 1,
                        strokeWidth: isHovered ? 24 : 18,
                      }}
                      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                      className={`cursor-pointer ${seg.strokeClass}`}
                      onMouseEnter={() => setHoveredDonutId(seg.id)}
                      onClick={() => setStatusFilter(seg.filterAction)}
                    />
                  );
                })}
              </svg>

              {/* Center Interactive Label */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                <div className="font-mono text-2xl font-bold text-zinc-950 dark:text-white tabular-nums">
                  {activeHoveredSlice
                    ? `${formatNum(activeHoveredSlice.pct)}%`
                    : formatNum(compositionData.totalStaff)}
                </div>
                <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 leading-tight">
                  {activeHoveredSlice
                    ? `${activeHoveredSlice.label} (${formatNum(activeHoveredSlice.count)})`
                    : tr("Active Roster", "সক্রিয় রোস্টার")}
                </div>
              </div>
            </div>

            {/* Interactive Donut Legend */}
            <div className="flex-1 w-full space-y-2">
              {compositionData.slices.map((slice) => {
                const isHovered = hoveredDonutId === slice.id;
                return (
                  <button
                    type="button"
                    key={slice.id}
                    onMouseEnter={() => setHoveredDonutId(slice.id)}
                    onMouseLeave={() => setHoveredDonutId(null)}
                    onClick={() => setStatusFilter(slice.filterAction)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                      isHovered
                        ? "bg-zinc-100 dark:bg-zinc-800"
                        : "hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                    }`}
                  >
                    <span className="flex items-center gap-2 text-zinc-700 dark:text-zinc-200">
                      <span
                        className={`w-2.5 h-2.5 rounded-xs shrink-0 ${slice.dotClass}`}
                      />
                      <span className="font-medium">{slice.label}</span>
                    </span>
                    <span className="font-mono tabular-nums text-zinc-900 dark:text-white font-semibold">
                      {formatNum(slice.count)}{" "}
                      <span className="text-zinc-400 font-normal">
                        ({formatNum(slice.pct)}%)
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clickable Department Utilization Bars */}
          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-500 dark:text-zinc-400">
                {tr(
                  "Department Hours Share (Click to filter)",
                  "বিভাগীয় কর্মঘণ্টার অংশ (ফিল্টার করতে ক্লিক করুন)",
                )}
              </span>
              {selectedDepartment !== "all" && (
                <button
                  type="button"
                  onClick={() => setSelectedDepartment("all")}
                  className="text-teal-700 dark:text-teal-400 font-medium hover:underline"
                >
                  {tr("Show All", "সকল দেখান")}
                </button>
              )}
            </div>
            <div className="space-y-2">
              {departmentBreakdown.slice(0, 4).map((d, i) => {
                const widthPct = Math.max(
                  8,
                  Math.round((d.activeMins / maxDeptMins) * 100),
                );
                const isSelected = selectedDepartment === d.dept;
                return (
                  <button
                    type="button"
                    key={d.dept}
                    onClick={() =>
                      setSelectedDepartment((prev) =>
                        prev === d.dept ? "all" : d.dept,
                      )
                    }
                    className={`w-full text-left space-y-1 rounded-lg px-2 py-1 transition-colors ${
                      isSelected
                        ? "bg-teal-50/70 dark:bg-teal-950/30"
                        : "hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-zinc-900 dark:text-white truncate">
                        {formatDept(d.dept)}
                      </span>
                      <span className="font-mono text-zinc-500 dark:text-zinc-400 tabular-nums shrink-0">
                        {formatMinutes(d.activeMins)} · {formatNum(d.live)}{" "}
                        {tr("live", "সক্রিয়")}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{
                          duration: 0.4,
                          delay: i * 0.05,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        style={{
                          width: `${widthPct}%`,
                          transformOrigin: "left",
                        }}
                        className="h-full bg-teal-700 dark:bg-teal-500 rounded-full"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Department OT Budget Caps, Heatmap, Absenteeism & Branch Occupancy */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Department OT Budget & Cap Alerts */}
        <section className="lg:col-span-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3.5">
          <div className="flex items-center justify-between pb-2.5 border-b border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <h3 className="font-display text-sm font-semibold text-zinc-950 dark:text-white">
                {tr(
                  "Department OT Budget Caps",
                  "বিভাগীয় ওভারটাইম বাজেট সীমা",
                )}
              </h3>
            </div>
            {onQuickNavigate && (
              <button
                type="button"
                onClick={() => onQuickNavigate("alerts")}
                className="text-[11px] font-medium text-teal-700 dark:text-teal-400 hover:underline"
              >
                {tr("Adjust Caps", "সীমা সমন্বয়")}
              </button>
            )}
          </div>

          <div className="space-y-3">
            {otBudgetAlerts.slice(0, 5).map((b) => {
              const barWidth = Math.min(100, b.utilizationPct);
              const tone =
                b.utilizationPct >= 100
                  ? "bg-rose-600"
                  : b.utilizationPct >= 80
                    ? "bg-amber-500"
                    : "bg-teal-600 dark:bg-teal-500";
              return (
                <button
                  type="button"
                  key={b.department}
                  onClick={() =>
                    setSelectedDepartment((prev) =>
                      prev === b.department ? "all" : b.department,
                    )
                  }
                  className="w-full text-left space-y-1 hover:opacity-90"
                >
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-medium text-zinc-900 dark:text-white truncate">
                      {formatDept(b.department)}
                    </span>
                    <span
                      className={`font-mono text-[11px] tabular-nums shrink-0 font-semibold ${
                        b.utilizationPct >= 100
                          ? "text-rose-600 dark:text-rose-400"
                          : b.utilizationPct >= 80
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-zinc-600 dark:text-zinc-300"
                      }`}
                    >
                      ৳{formatNum(b.estimatedOtBdt)} / ৳
                      {formatNum(b.monthlyBudgetBdt)} (
                      {formatNum(b.utilizationPct)}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${tone}`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Clickable Department Attendance Heatmap */}
        <section className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3.5">
          <div className="flex items-center justify-between pb-2.5 border-b border-zinc-100 dark:border-zinc-800">
            <h3 className="font-display text-sm font-semibold text-zinc-950 dark:text-white">
              {tr(
                "Department Attendance Heatmap (5-Day)",
                "বিভাগীয় উপস্থিতি হিটম্যাপ (৫-দিন)",
              )}
            </h3>
            <span className="text-[11px] text-zinc-500">
              {tr("Click cell to drill down", "বিস্তারিত দেখতে ঘরে ক্লিক করুন")}
            </span>
          </div>

          <div className="space-y-2 overflow-x-auto">
            <div className="grid grid-cols-6 gap-1.5 text-[10px] font-mono text-zinc-500">
              <div className="col-span-1">{tr("Dept", "বিভাগ")}</div>
              {heatmapDates.map((dKey) => (
                <div key={dKey} className="text-center">
                  {formatNum(dKey.slice(5))}
                </div>
              ))}
            </div>
            {heatmapRows.map((row) => (
              <div
                key={row.dept}
                className="grid grid-cols-6 gap-1.5 items-center text-xs"
              >
                <div className="col-span-1 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 truncate">
                  {formatDept(row.dept).split(" ")[0]}
                </div>
                {row.cells.map((cell) => {
                  const tone =
                    cell.pct >= 80
                      ? "bg-teal-700 text-white"
                      : cell.pct >= 40
                        ? "bg-teal-100 dark:bg-teal-900/50 text-teal-900 dark:text-teal-200"
                        : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400";
                  return (
                    <button
                      type="button"
                      key={`${row.dept}_${cell.dateKey}`}
                      onClick={() => {
                        setSelectedDepartment(row.dept);
                        setStartDate(cell.dateKey);
                        setEndDate(cell.dateKey);
                      }}
                      title={
                        isBn
                          ? `${formatDate(cell.dateKey)} তারিখে ${formatDept(row.dept)}: ${formatNum(cell.present)}/${formatNum(cell.total)} জন উপস্থিত`
                          : `${row.dept} on ${cell.dateKey}: ${cell.present}/${cell.total} present`
                      }
                      className={`py-1.5 rounded-md font-mono text-[10.5px] font-semibold tabular-nums transition-transform hover:scale-[1.03] ${tone}`}
                    >
                      {formatNum(cell.pct)}%
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </section>

        {/* Absenteeism Trendline + Live Branch Occupancy */}
        <section className="lg:col-span-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <TrendingDown className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                <h3 className="font-display text-sm font-semibold text-zinc-950 dark:text-white">
                  {tr("7D Absenteeism", "৭-দিনের অনুপস্থিতি")}
                </h3>
              </div>
              <span className="font-mono text-xs text-rose-600 dark:text-rose-400 tabular-nums">
                {formatNum(
                  absenteeismSeries[absenteeismSeries.length - 1]
                    ?.absentRatePct ?? 0,
                )}
                % {tr("today", "আজ")}
              </span>
            </div>
            <svg viewBox="0 0 220 56" className="w-full h-14 overflow-visible">
              <path
                d={buildSmoothPath(
                  absenteeismSeries.map((pt, i) => ({
                    x:
                      8 + (i / Math.max(1, absenteeismSeries.length - 1)) * 204,
                    y: 46 - (Math.min(100, pt.absentRatePct) / 100) * 36,
                  })),
                )}
                fill="none"
                stroke="#e11d48"
                strokeWidth={2}
              />
              {absenteeismSeries.map((pt, i) => {
                const x =
                  8 + (i / Math.max(1, absenteeismSeries.length - 1)) * 204;
                const y = 46 - (Math.min(100, pt.absentRatePct) / 100) * 36;
                return (
                  <g key={pt.date}>
                    <circle cx={x} cy={y} r={2.5} fill="#e11d48" />
                    <text
                      x={x}
                      y={55}
                      textAnchor="middle"
                      className="fill-zinc-400 font-mono text-[8px]"
                    >
                      {isBn ? pt.shortDay : pt.shortDay.slice(0, 2)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              <Building2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>{tr("Branch Occupancy", "শাখা অনুযায়ী উপস্থিতি")}</span>
            </div>
            <div className="space-y-1.5">
              {branchOccupancy.slice(0, 4).map((br) => (
                <div
                  key={br.id}
                  className="flex items-center justify-between text-[11px] gap-2"
                >
                  <span className="text-zinc-600 dark:text-zinc-300 truncate">
                    {br.name}
                  </span>
                  <span className="font-mono font-semibold text-teal-700 dark:text-teal-400 tabular-nums shrink-0">
                    {formatNum(br.live)} / {formatNum(br.assigned)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Live Team Presence + Actionable Approvals & Late Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <h3 className="font-display text-sm font-semibold text-zinc-950 dark:text-white">
                {tr(
                  "Live Employee Tracking & Daily Utilization",
                  "লাইভ কর্মচারী ট্র্যাকিং ও দৈনিক কর্মঘণ্টা",
                )}
              </h3>
            </div>
            <span className="text-xs font-mono text-zinc-500 tabular-nums">
              {tr(
                `${filteredEmployees.length} staff`,
                `${formatNum(filteredEmployees.length)} জন কর্মী`,
              )}
            </span>
          </div>

          <div className="space-y-3.5">
            {filteredEmployees.map((emp, i) => {
              const todayLog = attendanceLogs.find(
                (l) => l.userId === emp.uid && l.date === todayKey,
              );
              const isInactiveAccount = emp.status === "inactive";
              const totalMins = todayLog
                ? Math.max(
                    1,
                    todayLog.activeMinutes +
                      todayLog.idleMinutes +
                      todayLog.breakMinutes,
                  )
                : 1;
              const activePct = todayLog
                ? Math.round((todayLog.activeMinutes / totalMins) * 100)
                : 0;
              const breakPct = todayLog
                ? Math.round((todayLog.breakMinutes / totalMins) * 100)
                : 0;
              const idlePct = todayLog
                ? Math.max(0, 100 - activePct - breakPct)
                : 0;

              const presenceLabel = isInactiveAccount
                ? tr("Account Inactive", "অ্যাকাউন্ট নিষ্ক্রিয়")
                : !todayLog
                  ? tr("Not Clocked ON", "ক্লক অন হয়নি")
                  : todayLog.clockOutIso
                    ? `${tr("Clocked OUT", "ক্লক আউট")} · ${formatNum(todayLog.clockOutIso.slice(11, 16))}`
                    : todayLog.status === "on-break"
                      ? tr("On Break", "বিরতিতে")
                      : `${tr("Live · ON", "লাইভ · অন")} ${formatNum(todayLog.clockInIso.slice(11, 16))} BST`;

              return (
                <div key={emp.uid} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => onInspectTimeline(emp.uid)}
                      className="flex items-center gap-2.5 text-left min-w-0 group"
                    >
                      <img
                        src={emp.avatarUrl}
                        alt={emp.displayName}
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded-full object-cover border border-zinc-200 dark:border-zinc-700 shrink-0"
                      />
                      <div className="min-w-0 truncate">
                        <span className="font-semibold text-zinc-950 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-400">
                          {emp.displayName}
                        </span>
                        <span className="ml-2 text-zinc-500 dark:text-zinc-400">
                          {formatDept(emp.department)}
                        </span>
                      </div>
                    </button>

                    <span
                      className={`font-mono tabular-nums whitespace-nowrap shrink-0 font-medium ${
                        isInactiveAccount
                          ? "text-zinc-400"
                          : !todayLog
                            ? "text-zinc-500"
                            : todayLog.clockOutIso
                              ? "text-zinc-600 dark:text-zinc-300"
                              : todayLog.status === "on-break"
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-teal-700 dark:text-teal-400"
                      }`}
                    >
                      {presenceLabel}
                    </span>
                  </div>

                  <div className="h-1.5 w-full rounded-full overflow-hidden bg-zinc-100 dark:bg-zinc-800 flex">
                    {todayLog && (
                      <>
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{
                            duration: 0.4,
                            delay: i * 0.03,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          style={{
                            width: `${activePct}%`,
                            transformOrigin: "left",
                          }}
                          className="bg-teal-600 dark:bg-teal-500 h-full"
                        />
                        <div
                          style={{ width: `${breakPct}%` }}
                          className="bg-amber-500 h-full"
                        />
                        <div
                          style={{ width: `${idlePct}%` }}
                          className="bg-rose-500 h-full"
                        />
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Actionable Approvals & Late Arrivals Queue */}
        <section className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 flex flex-col space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <div className="inline-flex items-center gap-1 p-0.5 bg-zinc-100 dark:bg-zinc-950 rounded-lg">
              <button
                type="button"
                onClick={() => setQueueTab("approvals")}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  queueTab === "approvals"
                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                    : "text-zinc-600 dark:text-zinc-400"
                }`}
              >
                {tr(
                  `Approvals (${pendingApprovalsCount})`,
                  `অনুমোদন (${formatNum(pendingApprovalsCount)})`,
                )}
              </button>
              <button
                type="button"
                onClick={() => setQueueTab("late")}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  queueTab === "late"
                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                    : "text-zinc-600 dark:text-zinc-400"
                }`}
              >
                {tr(
                  `Late Today (${lateTodayLogs.length})`,
                  `আজ বিলম্ব (${formatNum(lateTodayLogs.length)})`,
                )}
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {queueTab === "approvals" &&
                isManagerOrAdmin &&
                pendingTimesheets.length > 0 &&
                onBulkApproveLogs && (
                  <button
                    type="button"
                    onClick={() =>
                      void onBulkApproveLogs(pendingTimesheets.map((l) => l.id))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-xs font-medium whitespace-nowrap transition-colors"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>
                      {tr(
                        `Approve All (${pendingTimesheets.length})`,
                        `সব অনুমোদন (${formatNum(pendingTimesheets.length)})`,
                      )}
                    </span>
                  </button>
                )}
              {onQuickNavigate && (
                <button
                  type="button"
                  onClick={() => onQuickNavigate("leaves")}
                  className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
                >
                  {tr("All Leaves", "সকল ছুটি")}
                </button>
              )}
            </div>
          </div>

          {forgottenPreviousLogs.length > 0 && (
            <div className="px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/80 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 min-w-0">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="truncate">
                  <strong className="font-semibold">
                    {tr(
                      `${forgottenPreviousLogs.length} unclosed`,
                      `${formatNum(forgottenPreviousLogs.length)}টি অসমাপ্ত`,
                    )}
                  </strong>{" "}
                  {tr(
                    "prior-day shift(s) pending clock-out",
                    "পূর্ববর্তী দিনের শিফটের ক্লক-আউট বাকি আছে",
                  )}
                </span>
              </div>
              {onQuickNavigate && (
                <button
                  type="button"
                  onClick={() => onQuickNavigate("leaves")}
                  className="font-medium text-amber-800 dark:text-amber-300 hover:underline whitespace-nowrap shrink-0"
                >
                  {tr("Inspect Logs", "লগ দেখুন")}
                </button>
              )}
            </div>
          )}

          {queueTab === "approvals" ? (
            pendingApprovalsCount === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
                {tr(
                  "All pending timesheets and leave requests are cleared.",
                  "সকল অপেক্ষমাণ টাইমশিট ও ছুটির আবেদন নিষ্পত্তি হয়েছে।",
                )}
              </div>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-80 overflow-y-auto pr-1">
                {pendingLeaves.map((req) => {
                  const leaveLabel =
                    req.leaveType === "casual"
                      ? tr("casual leave", "নৈমিত্তিক ছুটি")
                      : req.leaveType === "sick"
                        ? tr("sick leave", "অসুস্থতাজনিত ছুটি")
                        : req.leaveType === "earned"
                          ? tr("earned leave", "অর্জিত ছুটি")
                          : req.leaveType === "maternity"
                            ? tr("maternity leave", "মাতৃত্বকালীন ছুটি")
                            : req.leaveType === "paternity"
                              ? tr("paternity leave", "পিতৃত্বকালীন ছুটি")
                              : tr("comp-off leave", "কম্প-অফ ছুটি");
                  return (
                    <div
                      key={req.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-zinc-950 dark:text-white truncate">
                          {req.userName}{" "}
                          <span className="font-normal text-amber-600 dark:text-amber-400">
                            · {leaveLabel}
                          </span>
                        </div>
                        <div className="text-zinc-500 dark:text-zinc-400 font-mono text-[11px]">
                          {formatDate(req.startDate)} →{" "}
                          {formatDate(req.endDate)} ({formatNum(req.daysCount)}
                          {tr("d", " দিন")})
                        </div>
                      </div>
                      {isManagerOrAdmin && onDecideLeave && (
                        <div className="inline-flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              void onDecideLeave(
                                req.id,
                                "approved",
                                "Approved from Dashboard",
                              )
                            }
                            title={tr("Approve leave", "ছুটি অনুমোদন করুন")}
                            className="p-1.5 rounded-md bg-teal-700 hover:bg-teal-800 text-white"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void onDecideLeave(
                                req.id,
                                "rejected",
                                "Rejected from Dashboard",
                              )
                            }
                            title={tr("Reject leave", "ছুটি প্রত্যাখ্যান করুন")}
                            className="p-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                {pendingTimesheets.slice(0, 6).map((log) => (
                  <div
                    key={log.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onInspectTimeline(log.userId)}
                        className="font-semibold text-zinc-950 dark:text-white hover:text-teal-700 dark:hover:text-teal-400 truncate block text-left"
                      >
                        {log.userName}
                      </button>
                      <div className="text-zinc-500 dark:text-zinc-400 font-mono text-[11px]">
                        {formatDate(log.date)} ·{" "}
                        {formatNum(log.clockInIso.slice(11, 16))} BST ·{" "}
                        {formatMinutes(log.activeMinutes)}
                      </div>
                    </div>
                    {isManagerOrAdmin && (
                      <div className="inline-flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            void onApproveRejectLog(log.id, "approved")
                          }
                          title={tr("Approve time log", "লগ অনুমোদন করুন")}
                          className="p-1.5 rounded-md bg-teal-700 hover:bg-teal-800 text-white"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void onApproveRejectLog(log.id, "rejected")
                          }
                          title={tr("Reject time log", "লগ প্রত্যাখ্যান করুন")}
                          className="p-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )
          ) : lateTodayLogs.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
              {tr(
                "No late arrivals recorded for today.",
                "আজ কোনো বিলম্বে উপস্থিতির রেকর্ড নেই।",
              )}
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {lateTodayLogs.map((log) => (
                <div
                  key={log.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onInspectTimeline(log.userId)}
                      className="font-semibold text-zinc-950 dark:text-white hover:text-teal-700 dark:hover:text-teal-400"
                    >
                      {log.userName}
                    </button>
                    <div className="text-zinc-500 dark:text-zinc-400">
                      {formatDept(log.department)} ·{" "}
                      {formatNum(log.clockInIso.slice(11, 16))} BST
                    </div>
                  </div>
                  <span className="font-mono font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    +{formatNum(log.lateMinutes)}
                    {tr("m late", " মি. বিলম্ব")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Filtered Team Day Report & Automatic Timesheets */}
      <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
              {tr(
                "Team Attendance & Automatic Timesheets",
                "দলের উপস্থিতি ও স্বয়ংক্রিয় টাইমশিট",
              )}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {reportSubtitle}
            </p>
          </div>

          <div className="flex items-center gap-1 p-0.5 bg-zinc-100 dark:bg-zinc-950 rounded-lg self-start">
            {(
              [
                { id: "all", label: tr("All", "সকল") },
                { id: "active", label: tr("Live Now", "এখন সক্রিয়") },
                { id: "late", label: tr("Late Only", "শুধু বিলম্বিত") },
                { id: "pending", label: tr("Pending", "অপেক্ষমাণ") },
              ] as const
            ).map((tab) => (
              <button
                type="button"
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === tab.id
                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                    : "text-zinc-600 dark:text-zinc-400"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <div className="text-sm text-zinc-500 dark:text-zinc-400">
              {tr(
                "No attendance entries match the selected filters.",
                "নির্বাচিত ফিল্টারের সাথে কোনো উপস্থিতির তথ্য মেলেনি।",
              )}
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{tr("Clear Filters", "ফিল্টার মুছুন")}</span>
              </button>
            )}
          </div>
        ) : (
          <ResizableDataTable
            tableId="manager_attendance_v1"
            rows={filteredLogs}
            rowKey={(log) => log.id}
            columns={attendanceTableColumns}
          />
        )}
      </section>

      {/* Scheduled Executive Digest Dispatch Modal */}
      {digestModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDigestModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div>
                <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                  {tr(
                    "Executive Attendance & Payroll Digest",
                    "নির্বাহী উপস্থিতি ও বেতন ডাইজেস্ট",
                  )}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {tr(
                    `${digestConfigs.filter((d) => d.enabled).length} scheduled rule(s) active`,
                    `${formatNum(digestConfigs.filter((d) => d.enabled).length)}টি নির্ধারিত নিয়ম সক্রিয়`,
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDigestModalOpen(false)}
                className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <pre className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs font-mono text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
              {executiveSummaryText}
            </pre>

            {digestConfigs.length > 0 && (
              <div className="space-y-1.5 text-xs">
                <div className="font-semibold text-zinc-700 dark:text-zinc-300">
                  {tr("Configured Automations", "সক্রিয় অটোমেশন")}
                </div>
                {digestConfigs.map((cfg) => (
                  <div
                    key={cfg.id}
                    className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                  >
                    <span className="truncate">{cfg.name}</span>
                    <span className="font-mono text-[11px] text-teal-700 dark:text-teal-400 uppercase shrink-0">
                      {cfg.cadence} · {cfg.channel}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleGenerateExecutiveDigestPDF}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-800 text-white text-xs font-semibold"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>
                  {tr("Download Digest PDF", "ডাইজেস্ট পিডিএফ ডাউনলোড")}
                </span>
              </button>
              {onSendExecutiveDigest && (
                <>
                  <button
                    type="button"
                    disabled={digestSending !== null}
                    onClick={async () => {
                      setDigestSending("slack");
                      await onSendExecutiveDigest(
                        "slack",
                        executiveSummaryText,
                      );
                      setDigestSending(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold disabled:opacity-60"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {digestSending === "slack"
                        ? tr("Sending...", "পাঠানো হচ্ছে...")
                        : tr("Send Slack", "স্ল্যাকে পাঠান")}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void onSendExecutiveDigest("email", executiveSummaryText)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-semibold"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>{tr("Email", "ইমেইল")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void onSendExecutiveDigest(
                        "whatsapp",
                        executiveSummaryText,
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-semibold"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{tr("WhatsApp", "হোয়াটসঅ্যাপ")}</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
