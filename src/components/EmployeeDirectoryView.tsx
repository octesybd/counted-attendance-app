import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  ClipboardList,
  FileText,
  GitBranch,
  MapPin,
  Plus,
  Power,
  Search,
  ShieldAlert,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  DEFAULT_LEAVE_BALANCES,
  DEPARTMENTS_LIST,
  DESIGNATIONS_BY_DEPT,
  getBangladeshDateKey,
} from "../data/bangladeshDefaults";
import type {
  AttendanceLog,
  EmployeeDocument,
  ITAsset,
  OfficeBranch,
  OnboardingChecklist,
  ShiftPolicy,
  UserProfile,
  UserRole,
} from "../types";
import { ResizableDataTable, type ResizableColumn } from "./ResizableDataTable";
import { MotionIcon } from "./MotionIcon";
import { useLang } from "../data/i18n";

interface EmployeeDirectoryViewProps {
  employees: UserProfile[];
  offices: OfficeBranch[];
  shifts: ShiftPolicy[];
  attendanceLogs: AttendanceLog[];
  itAssets?: ITAsset[];
  employeeDocs?: EmployeeDocument[];
  onboardingTasks?: OnboardingChecklist[];
  activeOperatorId: string;
  todayKey: string;
  canManageEmployees: boolean;
  onAddEmployee: (newEmp: UserProfile) => Promise<void>;
  onSwitchOperator: (uid: string) => void;
  onUpdateUserRole: (uid: string, role: UserRole) => Promise<void>;
  onToggleEmployeeStatus: (
    uid: string,
    nextStatus: "active" | "inactive",
  ) => Promise<void>;
  onUpdateEmployeeDepartment: (
    uid: string,
    department: string,
  ) => Promise<void>;
  onUpdateEmployeeManager?: (uid: string, managerUid: string) => void;
  onAddEmployeeDoc?: (doc: EmployeeDocument) => void;
  onToggleChecklistSignOff?: (
    checklistId: string,
    field: "hrCleared" | "financeCleared" | "itCleared",
  ) => void;
  onQuickClockAction: (emp: UserProfile, action: "on" | "out") => Promise<void>;
}

export const EmployeeDirectoryView: React.FC<EmployeeDirectoryViewProps> = ({
  employees,
  offices,
  shifts,
  attendanceLogs,
  itAssets = [],
  employeeDocs = [],
  onboardingTasks = [],
  activeOperatorId,
  todayKey,
  canManageEmployees,
  onAddEmployee,
  onSwitchOperator,
  onUpdateUserRole,
  onToggleEmployeeStatus,
  onUpdateEmployeeDepartment,
  onUpdateEmployeeManager,
  onAddEmployeeDoc,
  onToggleChecklistSignOff,
  onQuickClockAction,
}) => {
  const {
    isBn,
    tr,
    formatNum,
    formatDate,
    formatRole,
    formatStatus,
    formatDept,
  } = useLang();
  const [subTab, setSubTab] = useState<
    "directory" | "vault" | "checklists" | "orgchart"
  >("directory");
  const [custodyBlock, setCustodyBlock] = useState<{
    empName: string;
    count: number;
    models: string;
  } | null>(null);

  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");
  const [showAddForm, setShowAddForm] = useState(false);
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [bulkCsvText, setBulkCsvText] = useState(
    "Farhana Chowdhury,farhana@octesy.com,Engineering,Software Engineer,BD-ENG-301\nMahmud Hasan,mahmud@octesy.com,Operations,Logistics Coordinator,BD-OPS-302",
  );
  const [selectedUids, setSelectedUids] = useState<string[]>([]);

  const [customDepartments, setCustomDepartments] = useState<string[]>([]);
  const [newDeptName, setNewDeptName] = useState("");
  const [showNewDeptInput, setShowNewDeptInput] = useState(false);

  // Document Vault Add State
  const [docUserId, setDocUserId] = useState(employees[0]?.uid || "");
  const [docType, setDocType] = useState<EmployeeDocument["docType"]>("NID");
  const [docNumber, setDocNumber] = useState("");
  const [docExpiry, setDocExpiry] = useState(
    new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
  );
  const [docFileName, setDocFileName] = useState("");

  const activeOffices = useMemo(
    () => offices.filter((o) => o.active !== false),
    [offices],
  );

  const allDepartments = useMemo(() => {
    const set = new Set<string>([...DEPARTMENTS_LIST, ...customDepartments]);
    employees.forEach((e) => set.add(e.department));
    return Array.from(set);
  }, [employees, customDepartments]);

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState<string>(DEPARTMENTS_LIST[1]);
  const [designation, setDesignation] = useState<string>(
    DESIGNATIONS_BY_DEPT[DEPARTMENTS_LIST[1]][0],
  );
  const [employeeCode, setEmployeeCode] = useState(
    `BD-${Math.floor(100 + Math.random() * 899)}`,
  );
  const [officeLocation, setOfficeLocation] = useState(
    activeOffices[0]?.name || offices[0]?.name || "Dhaka Gulshan-2 HQ",
  );
  const [shiftId, setShiftId] = useState(shifts[0]?.id || "dhaka_hq_regular");
  const [role, setRole] = useState<UserRole>("employee");
  const [accountStatus, setAccountStatus] = useState<"active" | "inactive">(
    "active",
  );
  const [desktopAutoStart, setDesktopAutoStart] = useState<boolean>(true);
  const [saving, setSaving] = useState(false);

  const availableDesignations = useMemo(() => {
    const list = DESIGNATIONS_BY_DEPT[department];
    if (list && list.length > 0) return list;
    return [
      "Team Specialist",
      "Lead Coordinator",
      "Department Manager",
      "Operations Analyst",
    ];
  }, [department]);

  const handleDepartmentFormChange = (nextDept: string) => {
    setDepartment(nextDept);
    const nextList = DESIGNATIONS_BY_DEPT[nextDept];
    setDesignation(
      nextList && nextList.length > 0 ? nextList[0] : "Team Specialist",
    );
  };

  const handleCreateDepartment = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newDeptName.trim();
    if (!cleaned) return;
    if (!allDepartments.includes(cleaned)) {
      setCustomDepartments((prev) => [...prev, cleaned]);
    }
    setDepartment(cleaned);
    setDepartmentFilter(cleaned);
    setNewDeptName("");
    setShowNewDeptInput(false);
  };

  const filtered = useMemo(() => {
    return employees.filter((e) => {
      if (departmentFilter !== "all" && e.department !== departmentFilter)
        return false;
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        e.displayName.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q) ||
        e.designation.toLowerCase().includes(q) ||
        e.employeeCode.toLowerCase().includes(q) ||
        e.officeLocation.toLowerCase().includes(q)
      );
    });
  }, [employees, departmentFilter, statusFilter, search]);

  const departmentSummaries = useMemo(() => {
    return allDepartments.map((dept) => {
      const members = employees.filter((e) => e.department === dept);
      const activeCount = members.filter((e) => e.status === "active").length;
      return { dept, total: members.length, active: activeCount };
    });
  }, [allDepartments, employees]);

  const handleAttemptStatusToggle = async (
    emp: UserProfile,
    nextStatus: "active" | "inactive",
  ) => {
    if (nextStatus === "inactive") {
      const openAssets = itAssets.filter(
        (a) => a.userId === emp.uid && a.status === "assigned",
      );
      if (openAssets.length > 0) {
        setCustodyBlock({
          empName: emp.displayName,
          count: openAssets.length,
          models: openAssets.map((a) => a.modelName).join(", "),
        });
        return;
      }
    }
    setCustodyBlock(null);
    await onToggleEmployeeStatus(emp.uid, nextStatus);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || !email.trim()) return;
    setSaving(true);
    try {
      const uid = `emp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const newEmp: UserProfile = {
        uid,
        displayName: displayName.trim(),
        email: email.trim(),
        role,
        department,
        designation,
        employeeCode:
          employeeCode.trim() || `BD-${Date.now().toString().slice(-4)}`,
        officeLocation,
        shiftId,
        avatarUrl: "/src/assets/images/avatar_tanvir_1796834162374.jpg",
        leaveBalances: { ...DEFAULT_LEAVE_BALANCES },
        desktopAutoStart,
        status: accountStatus,
      };
      await onAddEmployee(newEmp);
      setDisplayName("");
      setEmail("");
      setEmployeeCode(`BD-${Math.floor(100 + Math.random() * 899)}`);
      setShowAddForm(false);
    } finally {
      setSaving(false);
    }
  };

  const handleBulkImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = bulkCsvText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    setSaving(true);
    try {
      for (const line of lines) {
        const [rawName, rawEmail, rawDept, rawDesig, rawCode] = line
          .split(",")
          .map((s) => s?.trim() || "");
        if (!rawName || !rawEmail) continue;
        const emp: UserProfile = {
          uid: `emp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          displayName: rawName,
          email: rawEmail,
          role: "employee",
          department: rawDept || DEPARTMENTS_LIST[1],
          designation: rawDesig || "Team Specialist",
          employeeCode:
            rawCode || `BD-${Math.floor(100 + Math.random() * 899)}`,
          officeLocation: activeOffices[0]?.name || "Dhaka Gulshan-2 HQ",
          shiftId: shifts[0]?.id || "dhaka_hq_regular",
          avatarUrl: "/src/assets/images/avatar_tanvir_1796834162374.jpg",
          leaveBalances: { ...DEFAULT_LEAVE_BALANCES },
          desktopAutoStart: true,
          status: "active",
        };
        await onAddEmployee(emp);
      }
      setShowBulkImport(false);
    } finally {
      setSaving(false);
    }
  };

  const toggleRowSelection = (uid: string) => {
    setSelectedUids((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid],
    );
  };

  const handleBulkStatus = async (nextStatus: "active" | "inactive") => {
    for (const uid of selectedUids) {
      const target = employees.find((e) => e.uid === uid);
      if (target) {
        await handleAttemptStatusToggle(target, nextStatus);
      }
    }
    setSelectedUids([]);
  };

  const handleAddDocSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docNumber.trim() || !onAddEmployeeDoc) return;
    onAddEmployeeDoc({
      id: `doc_${Date.now()}`,
      userId: docUserId,
      docType,
      docNumber: docNumber.trim(),
      issueDate: getBangladeshDateKey(),
      expiryDate: docExpiry,
      fileName: docFileName.trim() || `${docType}_${docNumber.trim()}.pdf`,
    });
    setDocNumber("");
    setDocFileName("");
  };

  const expiringDocsCount = useMemo(() => {
    const cutoff = Date.now() + 30 * 86400000;
    return employeeDocs.filter(
      (d) => new Date(d.expiryDate).getTime() <= cutoff,
    ).length;
  }, [employeeDocs]);

  const columns: ResizableColumn<UserProfile>[] = useMemo(() => {
    const baseCols: ResizableColumn<UserProfile>[] = [
      {
        id: "employee",
        label: tr("Employee", "কর্মচারী"),
        defaultWidth: 250,
        minWidth: 180,
        renderCell: (emp) => {
          const isActiveOperator = emp.uid === activeOperatorId;
          return (
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={emp.avatarUrl}
                alt={emp.displayName}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover border border-zinc-200 dark:border-zinc-700 shrink-0"
              />
              <div className="min-w-0">
                <div className="font-medium text-zinc-950 dark:text-white truncate">
                  {emp.displayName}
                  {isActiveOperator && (
                    <span className="ml-1.5 text-[11px] text-teal-700 dark:text-teal-400 font-medium">
                      · {tr("Active", "সক্রিয়")}
                    </span>
                  )}
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                  {emp.designation} ·{" "}
                  <span className="font-mono">{emp.employeeCode}</span>
                </div>
              </div>
            </div>
          );
        },
      },
      {
        id: "department",
        label: tr("Department", "বিভাগ"),
        defaultWidth: 170,
        minWidth: 120,
        renderCell: (emp) =>
          canManageEmployees ? (
            <select
              aria-label={tr(
                `Department for ${emp.displayName}`,
                `${emp.displayName}-এর বিভাগ`,
              )}
              value={emp.department}
              onChange={(e) =>
                void onUpdateEmployeeDepartment(emp.uid, e.target.value)
              }
              className="w-full px-2 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
            >
              {allDepartments.map((d) => (
                <option key={d} value={d}>
                  {formatDept(d)}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-xs text-zinc-600 dark:text-zinc-300 truncate block">
              {formatDept(emp.department)}
            </span>
          ),
      },
      {
        id: "office",
        label: tr("Office", "অফিস"),
        defaultWidth: 185,
        minWidth: 125,
        renderCell: (emp) => (
          <span className="inline-flex items-center gap-1 text-xs text-zinc-600 dark:text-zinc-300 min-w-0 max-w-full">
            <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            <span className="truncate">{emp.officeLocation}</span>
          </span>
        ),
      },
      {
        id: "attendance",
        label: tr("Today's Attendance", "আজকের উপস্থিতি"),
        defaultWidth: 175,
        minWidth: 130,
        renderCell: (emp) => {
          const todayLog = attendanceLogs.find(
            (l) => l.userId === emp.uid && l.date === todayKey,
          );
          const isClockedOn = !!todayLog && !todayLog.clockOutIso;
          const isAccountActive = emp.status === "active";
          return (
            <div className="text-xs font-mono tabular-nums truncate">
              {!isAccountActive ? (
                <span className="text-zinc-400">
                  {tr("Account Disabled", "অ্যাকাউন্ট নিষ্ক্রিয়")}
                </span>
              ) : isClockedOn ? (
                <span className="text-teal-700 dark:text-teal-400 font-semibold">
                  {tr("Clocked ON", "ক্লক অন")} ·{" "}
                  {formatNum(todayLog.clockInIso.slice(11, 16))}
                </span>
              ) : todayLog?.clockOutIso ? (
                <span className="text-zinc-600 dark:text-zinc-300">
                  {tr("Out", "আউট")} ·{" "}
                  {formatNum(todayLog.clockInIso.slice(11, 16))}–
                  {formatNum(todayLog.clockOutIso.slice(11, 16))}
                </span>
              ) : (
                <span className="text-zinc-400">
                  {tr("Not Clocked ON", "ক্লক অন হয়নি")}
                </span>
              )}
            </div>
          );
        },
      },
      {
        id: "role",
        label: tr("Role", "ভূমিকা"),
        defaultWidth: 120,
        minWidth: 95,
        renderCell: (emp) =>
          canManageEmployees ? (
            <select
              value={emp.role}
              onChange={(e) =>
                void onUpdateUserRole(emp.uid, e.target.value as UserRole)
              }
              className="w-full px-2 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
            >
              <option value="employee">{formatRole("employee")}</option>
              <option value="manager">{formatRole("manager")}</option>
              <option value="admin">{formatRole("admin")}</option>
            </select>
          ) : (
            <span className="text-xs text-zinc-600 dark:text-zinc-300">
              {formatRole(emp.role)}
            </span>
          ),
      },
      {
        id: "status",
        label: tr("Status", "অবস্থা"),
        defaultWidth: 110,
        minWidth: 90,
        renderCell: (emp) => {
          const isAccountActive = emp.status === "active";
          return canManageEmployees ? (
            <button
              type="button"
              onClick={() =>
                void handleAttemptStatusToggle(
                  emp,
                  isAccountActive ? "inactive" : "active",
                )
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isAccountActive
                  ? "border-teal-300 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-400 hover:bg-teal-100 dark:hover:bg-teal-900/40"
                  : "border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              <Power className="w-3 h-3" />
              <span>{formatStatus(emp.status)}</span>
            </button>
          ) : (
            <span
              className={`text-xs font-medium ${
                isAccountActive
                  ? "text-teal-700 dark:text-teal-400"
                  : "text-zinc-400"
              }`}
            >
              {formatStatus(emp.status)}
            </span>
          );
        },
      },
      {
        id: "actions",
        label: tr("Live Controls", "লাইভ নিয়ন্ত্রণ"),
        defaultWidth: 210,
        minWidth: 170,
        align: "right",
        renderCell: (emp) => {
          const todayLog = attendanceLogs.find(
            (l) => l.userId === emp.uid && l.date === todayKey,
          );
          const isClockedOn = !!todayLog && !todayLog.clockOutIso;
          const isActiveOperator = emp.uid === activeOperatorId;
          const isAccountActive = emp.status === "active";
          return (
            <div className="inline-flex items-center gap-1.5 justify-end">
              {isAccountActive && !isClockedOn && !todayLog?.clockOutIso && (
                <button
                  type="button"
                  onClick={() => void onQuickClockAction(emp, "on")}
                  className="px-2 py-1 rounded-md bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-medium whitespace-nowrap shrink-0"
                >
                  {tr("Clock ON", "ক্লক অন")}
                </button>
              )}
              {isAccountActive && isClockedOn && (
                <button
                  type="button"
                  onClick={() => void onQuickClockAction(emp, "out")}
                  className="px-2 py-1 rounded-md bg-zinc-900 dark:bg-rose-600 hover:opacity-90 text-white text-xs font-medium whitespace-nowrap shrink-0"
                >
                  {tr("Clock OUT", "ক্লক আউট")}
                </button>
              )}
              <button
                type="button"
                disabled={!isAccountActive}
                onClick={() => onSwitchOperator(emp.uid)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 disabled:opacity-40 ${
                  isActiveOperator
                    ? "border-teal-600 text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/30"
                    : "border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                }`}
              >
                {isActiveOperator ? (
                  <>
                    <Check className="w-3 h-3" /> {tr("Active", "সক্রিয়")}
                  </>
                ) : (
                  <>
                    <UserCheck className="w-3 h-3" />{" "}
                    {tr("Terminal", "টার্মিনাল")}
                  </>
                )}
              </button>
            </div>
          );
        },
      },
    ];

    if (canManageEmployees) {
      return [
        {
          id: "select",
          label: "✓",
          defaultWidth: 44,
          minWidth: 40,
          draggable: false,
          renderCell: (emp) => (
            <input
              type="checkbox"
              aria-label={tr(
                `Select ${emp.displayName}`,
                `${emp.displayName} নির্বাচন করুন`,
              )}
              checked={selectedUids.includes(emp.uid)}
              onChange={() => toggleRowSelection(emp.uid)}
              className="rounded border-zinc-300 text-teal-600"
            />
          ),
        },
        ...baseCols,
      ];
    }
    return baseCols;
  }, [
    canManageEmployees,
    activeOperatorId,
    allDepartments,
    attendanceLogs,
    todayKey,
    selectedUids,
    itAssets,
    tr,
    formatNum,
    formatDept,
    formatRole,
    formatStatus,
  ]);

  return (
    <div className="space-y-6">
      {/* Sub-navigation switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800">
          {[
            {
              id: "directory",
              label: tr("Employee Directory", "কর্মচারী ডিরেক্টরি"),
              icon: Users,
            },
            {
              id: "vault",
              label: tr(
                `Document Vault (${expiringDocsCount} expiring)`,
                `ডকুমেন্ট ভল্ট (${formatNum(expiringDocsCount)} মেয়াদোত্তীর্ণ প্রায়)`,
              ),
              icon: FileText,
            },
            {
              id: "checklists",
              label: tr(
                `Onboarding / Exit (${onboardingTasks.length})`,
                `অনবোর্ডিং / প্রস্থান (${formatNum(onboardingTasks.length)})`,
              ),
              icon: ClipboardList,
            },
            {
              id: "orgchart",
              label: tr("Org Chart & Reporting", "অর্গ চার্ট ও রিপোর্টিং"),
              icon: GitBranch,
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
                    : "text-zinc-600 dark:text-zinc-400"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
        <span className="text-xs font-mono text-zinc-500">
          {tr(
            `${employees.length} profiles · ${allDepartments.length} departments`,
            `${formatNum(employees.length)}টি প্রোফাইল · ${formatNum(allDepartments.length)}টি বিভাগ`,
          )}
        </span>
      </div>

      {custodyBlock && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-300 dark:border-rose-800 flex items-center justify-between gap-3 text-xs text-rose-800 dark:text-rose-200">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
            <span>
              {isBn
                ? `আইটি ক্লিয়ারেন্স প্রয়োজন: ${custodyBlock.empName}-এর নিকট এখনও ${formatNum(custodyBlock.count)}টি বরাদ্দকৃত আইটি সরঞ্জাম (${custodyBlock.models}) রয়েছে। নিষ্ক্রিয় করার আগে আইটি অ্যাসেট ও কাস্টডি থেকে সেগুলো ফেরত হিসেবে চিহ্নিত করুন।`
                : `IT Clearance Required: ${custodyBlock.empName} still holds ${custodyBlock.count} assigned IT asset(s) (${custodyBlock.models}). Mark them returned in IT Assets & Custody before deactivation.`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCustodyBlock(null)}
            className="font-semibold underline shrink-0"
          >
            {tr("Dismiss", "বন্ধ করুন")}
          </button>
        </div>
      )}

      {subTab === "directory" && (
        <>
          <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <MotionIcon>
                  <Building2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                </MotionIcon>
                <h2 className="font-display text-sm font-semibold text-zinc-950 dark:text-white">
                  {tr(
                    "Departments & Workforce Structure",
                    "বিভাগ ও জনবল কাঠামো",
                  )}
                </h2>
              </div>

              {canManageEmployees && (
                <div className="flex items-center gap-2">
                  {showNewDeptInput ? (
                    <form
                      onSubmit={handleCreateDepartment}
                      className="flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        value={newDeptName}
                        onChange={(e) => setNewDeptName(e.target.value)}
                        placeholder={tr("Department name...", "বিভাগের নাম...")}
                        className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-medium whitespace-nowrap"
                      >
                        {tr("Save", "সংরক্ষণ")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowNewDeptInput(false)}
                        className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-500"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowNewDeptInput(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{tr("New Department", "নতুন বিভাগ")}</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDepartmentFilter("all")}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                  departmentFilter === "all"
                    ? "bg-teal-700 dark:bg-teal-600 border-teal-700 dark:border-teal-600 text-white"
                    : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
              >
                {tr(
                  `All Departments (${employees.length})`,
                  `সকল বিভাগ (${formatNum(employees.length)})`,
                )}
              </button>
              {departmentSummaries.map((d) => (
                <button
                  type="button"
                  key={d.dept}
                  onClick={() => setDepartmentFilter(d.dept)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap tabular-nums ${
                    departmentFilter === d.dept
                      ? "bg-teal-700 dark:bg-teal-600 border-teal-700 dark:border-teal-600 text-white"
                      : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  }`}
                >
                  {formatDept(d.dept)} ({formatNum(d.active)}/
                  {formatNum(d.total)})
                </button>
              ))}
            </div>
          </section>

          <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-800">
              <div>
                <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-white">
                  {tr(
                    "Employee & Shift Directory",
                    "কর্মচারী ও শিফট ডিরেক্টরি",
                  )}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {tr(
                    "Drag columns to reorder & resize widths like Excel. Account deactivation checks IT Asset Custody clearance automatically.",
                    "এক্সেলের মতো কলাম টেনে সাজান ও প্রশস্ততা পরিবর্তন করুন। অ্যাকাউন্ট নিষ্ক্রিয় করার আগে আইটি সরঞ্জামের কাস্টডি ক্লিয়ারেন্স স্বয়ংক্রিয়ভাবে যাচাই করা হয়।",
                  )}
                </p>
              </div>

              {canManageEmployees && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setShowBulkImport((prev) => !prev);
                      setShowAddForm(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{tr("Bulk CSV Import", "সিএসভি বাল্ক ইমপোর্ট")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddForm((prev) => !prev);
                      setShowBulkImport(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    {showAddForm ? (
                      <X className="w-3.5 h-3.5" />
                    ) : (
                      <UserPlus className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {showAddForm
                        ? tr("Close Form", "ফর্ম বন্ধ করুন")
                        : tr("Add Employee", "নতুন কর্মী যোগ")}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {showBulkImport && canManageEmployees && (
              <form
                onSubmit={handleBulkImportSubmit}
                className="p-5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="text-sm font-semibold text-zinc-950 dark:text-white">
                    {tr(
                      "Bulk Import Employees (CSV: Name, Email, Department, Designation, Code)",
                      "বাল্ক কর্মচারী ইমপোর্ট (CSV: নাম, ইমেইল, বিভাগ, পদবি, কোড)",
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowBulkImport(false)}
                    className="text-xs text-zinc-500 hover:text-zinc-900"
                  >
                    {tr("Close", "বন্ধ করুন")}
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={bulkCsvText}
                  onChange={(e) => setBulkCsvText(e.target.value)}
                  className="w-full p-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-xs text-zinc-900 dark:text-white"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
                  >
                    {saving
                      ? tr("Importing...", "ইমপোর্ট হচ্ছে...")
                      : tr("Import Staff Rows", "কর্মীদের তথ্য যোগ করুন")}
                  </button>
                </div>
              </form>
            )}

            {showAddForm && canManageEmployees && (
              <motion.form
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
                onSubmit={handleCreate}
                className="p-5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-4"
              >
                <div className="text-sm font-semibold text-zinc-950 dark:text-white">
                  {tr("Register New Team Member", "নতুন টিম সদস্য নিবন্ধন")}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      {tr("Full Name", "পূর্ণ নাম")}
                    </label>
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={tr(
                        "e.g., Farhana Chowdhury",
                        "যেমন: ফারহানা চৌধুরী",
                      )}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-zinc-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      {tr("Work Email", "অফিসিয়াল ইমেইল")}
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="farhana@octesy.com"
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-zinc-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      {tr("Employee Code", "কর্মচারী কোড")}
                    </label>
                    <input
                      type="text"
                      required
                      value={employeeCode}
                      onChange={(e) => setEmployeeCode(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-xs text-zinc-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      {tr("Department", "বিভাগ")}
                    </label>
                    <select
                      value={department}
                      onChange={(e) =>
                        handleDepartmentFormChange(e.target.value)
                      }
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-zinc-900 dark:text-white"
                    >
                      {allDepartments.map((dept) => (
                        <option key={dept} value={dept}>
                          {formatDept(dept)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      {tr("Designation", "পদবি")}
                    </label>
                    <select
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-zinc-900 dark:text-white"
                    >
                      {availableDesignations.map((title) => (
                        <option key={title} value={title}>
                          {title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      {tr("Office / Client Branch", "অফিস / ক্লায়েন্ট শাখা")}
                    </label>
                    <select
                      value={officeLocation}
                      onChange={(e) => setOfficeLocation(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-zinc-900 dark:text-white"
                    >
                      {activeOffices.map((o) => (
                        <option key={o.id} value={o.name}>
                          {o.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      {tr("Assigned Shift", "নির্ধারিত শিফট")}
                    </label>
                    <select
                      value={shiftId}
                      onChange={(e) => setShiftId(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-zinc-900 dark:text-white"
                    >
                      {shifts.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      {tr("Access Role", "অ্যাক্সেস ভূমিকা")}
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-zinc-900 dark:text-white"
                    >
                      <option value="employee">{formatRole("employee")}</option>
                      <option value="manager">{formatRole("manager")}</option>
                      <option value="admin">{formatRole("admin")}</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-600 dark:text-zinc-300"
                  >
                    {tr("Cancel", "বাতিল")}
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>
                      {saving
                        ? tr("Saving...", "সংরক্ষণ হচ্ছে...")
                        : tr("Create Employee", "কর্মচারী তৈরি করুন")}
                    </span>
                  </button>
                </div>
              </motion.form>
            )}

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 flex-1">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={tr(
                      "Search by name, code, designation, city...",
                      "নাম, কোড, পদবি বা শহর দিয়ে খুঁজুন...",
                    )}
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400"
                  />
                </div>

                <select
                  aria-label={tr(
                    "Filter by department",
                    "বিভাগ অনুযায়ী ফিল্টার",
                  )}
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                >
                  <option value="all">
                    {tr("All Departments", "সকল বিভাগ")}
                  </option>
                  {allDepartments.map((d) => (
                    <option key={d} value={d}>
                      {formatDept(d)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-950 rounded-lg self-start">
                {(["all", "active", "inactive"] as const).map((st) => (
                  <button
                    type="button"
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      statusFilter === st
                        ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                        : "text-zinc-600 dark:text-zinc-400"
                    }`}
                  >
                    {st === "all" ? tr("All", "সকল") : formatStatus(st)}
                  </button>
                ))}
              </div>
            </div>

            {canManageEmployees && selectedUids.length > 0 && (
              <div className="p-3 rounded-lg bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="font-semibold text-teal-900 dark:text-teal-200">
                  {tr(
                    `${selectedUids.length} employee(s) selected`,
                    `${formatNum(selectedUids.length)} জন কর্মচারী নির্বাচিত`,
                  )}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleBulkStatus("active")}
                    className="px-3 py-1 rounded-md bg-teal-700 text-white font-medium"
                  >
                    {tr("Activate Selected", "নির্বাচিত সক্রিয় করুন")}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleBulkStatus("inactive")}
                    className="px-3 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 font-medium"
                  >
                    {tr("Deactivate Selected", "নির্বাচিত নিষ্ক্রিয় করুন")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedUids([])}
                    className="px-2 py-1 text-zinc-500 hover:underline"
                  >
                    {tr("Clear", "মুছুন")}
                  </button>
                </div>
              </div>
            )}

            <ResizableDataTable
              tableId="employee_directory_v1"
              rows={filtered}
              rowKey={(emp) => emp.uid}
              columns={columns}
              rowClassName={(emp) =>
                emp.status !== "active" ? "opacity-70" : ""
              }
              emptyMessage={tr(
                "No employees match the active department or search filter.",
                "সক্রিয় বিভাগ বা অনুসন্ধান ফিল্টারের সাথে কোনো কর্মচারী মেলেনি।",
              )}
            />
          </section>
        </>
      )}

      {/* TAB 2: DOCUMENT VAULT & EXPIRY ALERTS */}
      {subTab === "vault" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white pb-3 border-b border-zinc-100 dark:border-zinc-800">
              {tr(
                "Archive NID, TIN & Contract Document",
                "এনআইডি, টিআইএন ও চুক্তিপত্র সংরক্ষণ",
              )}
            </h3>
            <form onSubmit={handleAddDocSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Employee", "কর্মচারী")}
                </label>
                <select
                  value={docUserId}
                  onChange={(e) => setDocUserId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white"
                >
                  {employees.map((e) => (
                    <option key={e.uid} value={e.uid}>
                      {e.displayName} ({e.employeeCode})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Type", "নথির ধরন")}
                  </label>
                  <select
                    value={docType}
                    onChange={(e) =>
                      setDocType(e.target.value as EmployeeDocument["docType"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white"
                  >
                    <option value="NID">
                      {tr("NID (National ID)", "এনআইডি (জাতীয় পরিচয়পত্র)")}
                    </option>
                    <option value="TIN">
                      {tr("e-TIN Certificate", "ই-টিআইএন সনদ")}
                    </option>
                    <option value="Contract">
                      {tr("Employment Contract", "চাকরির চুক্তিপত্র")}
                    </option>
                    <option value="Appointment Letter">
                      {tr("Appointment Letter", "নিয়োগপত্র")}
                    </option>
                    <option value="Passport">
                      {tr("Passport", "পাসপোর্ট")}
                    </option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Renewal / Expiry", "নবায়ন / মেয়াদ শেষ")}
                  </label>
                  <input
                    type="date"
                    value={docExpiry}
                    onChange={(e) => setDocExpiry(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-900 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Document / Reference ID", "নথি / রেফারেন্স নম্বর")}
                </label>
                <input
                  type="text"
                  required
                  value={docNumber}
                  onChange={(e) => setDocNumber(e.target.value)}
                  placeholder={tr("e.g., 1995269182231", "যেমন: ১৯৯৫২৬৯১৮২২৩১")}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-900 dark:text-white"
                />
              </div>
              <input
                type="file"
                onChange={(e) =>
                  setDocFileName(e.target.files?.[0]?.name || "")
                }
                className="w-full text-xs text-zinc-500"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold"
              >
                {tr("Save to Employee Vault", "কর্মচারী ভল্টে সংরক্ষণ করুন")}
              </button>
            </form>
          </section>

          <section className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white pb-3 border-b border-zinc-100 dark:border-zinc-800">
              {tr(
                `Compliance Document Vault & Renewal Alerts (${employeeDocs.length})`,
                `কমপ্লায়েন্স ডকুমেন্ট ভল্ট ও নবায়ন সতর্কতা (${formatNum(employeeDocs.length)})`,
              )}
            </h3>
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
              {employeeDocs.map((doc) => {
                const emp = employees.find((e) => e.uid === doc.userId);
                const daysLeft = Math.ceil(
                  (new Date(doc.expiryDate).getTime() - Date.now()) / 86400000,
                );
                const isSoon = daysLeft <= 30;
                const docTypeLabel =
                  doc.docType === "NID"
                    ? tr("NID", "এনআইডি")
                    : doc.docType === "TIN"
                      ? tr("TIN", "টিআইএন")
                      : doc.docType === "Contract"
                        ? tr("Contract", "চুক্তিপত্র")
                        : doc.docType === "Appointment Letter"
                          ? tr("Appointment Letter", "নিয়োগপত্র")
                          : tr("Passport", "পাসপোর্ট");
                return (
                  <div
                    key={doc.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-semibold text-zinc-950 dark:text-white">
                        {emp?.displayName || doc.userId} · {docTypeLabel} (
                        {doc.docNumber})
                      </div>
                      <div className="text-zinc-500 font-mono">
                        {tr("File", "ফাইল")}: {doc.fileName} ·{" "}
                        {tr("Issued", "ইস্যু")} {formatDate(doc.issueDate)}
                      </div>
                    </div>
                    <div className="text-right font-mono shrink-0">
                      <div
                        className={
                          isSoon
                            ? "text-amber-600 dark:text-amber-400 font-bold"
                            : "text-zinc-600 dark:text-zinc-300"
                        }
                      >
                        {isSoon && (
                          <AlertTriangle className="w-3 h-3 inline mr-1" />
                        )}
                        {tr("Exp:", "মেয়াদ:")} {formatDate(doc.expiryDate)}
                      </div>
                      <div className="text-[11px] text-zinc-500">
                        {tr(
                          `${daysLeft}d remaining`,
                          `${formatNum(daysLeft)} দিন বাকি`,
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: ONBOARDING & OFFBOARDING CHECKLISTS */}
      {subTab === "checklists" && (
        <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
              {tr(
                "Multi-Department Onboarding & Exit Clearance Checklists",
                "বহু-বিভাগীয় অনবোর্ডিং ও প্রস্থান ক্লিয়ারেন্স চেকলিস্ট",
              )}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {tr(
                "Requires HR, Finance, and IT Custody clearances across every joining or separating employee.",
                "প্রতিটি নতুন যোগদান বা বিদায়ী কর্মচারীর জন্য এইচআর, ফাইন্যান্স এবং আইটি কাস্টডি ছাড়পত্র প্রয়োজন।",
              )}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {onboardingTasks.map((task) => {
              const completedCount =
                Number(task.hrCleared) +
                Number(task.financeCleared) +
                Number(task.itCleared);
              const kindLabel =
                task.kind === "onboarding"
                  ? tr("Onboarding Workflow", "অনবোর্ডিং প্রক্রিয়া")
                  : tr("Offboarding Workflow", "অফবোর্ডিং প্রক্রিয়া");
              return (
                <div
                  key={task.id}
                  className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-zinc-950 dark:text-white text-sm">
                        {task.userName}
                      </div>
                      <div className="text-zinc-500">
                        {kindLabel} · {tr("Updated", "হালনাগাদ")}{" "}
                        {formatDate(task.updatedDate)}
                      </div>
                    </div>
                    <span className="font-mono font-bold text-teal-700 dark:text-teal-400">
                      {formatNum(completedCount)}/{formatNum(3)}{" "}
                      {tr("Signed", "স্বাক্ষরিত")}
                    </span>
                  </div>
                  <p className="text-zinc-600 dark:text-zinc-300">
                    {task.notes}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        {
                          field: "hrCleared",
                          label: tr("HR Docs", "এইচআর নথি"),
                        },
                        {
                          field: "financeCleared",
                          label: tr("Finance/Bank", "ফাইন্যান্স/ব্যাংক"),
                        },
                        {
                          field: "itCleared",
                          label: tr("IT Hardware", "আইটি হার্ডওয়্যার"),
                        },
                      ] as const
                    ).map((step) => {
                      const checked = task[step.field];
                      return (
                        <button
                          type="button"
                          key={step.field}
                          disabled={!canManageEmployees}
                          onClick={() =>
                            onToggleChecklistSignOff?.(task.id, step.field)
                          }
                          className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg border font-medium transition-colors ${
                            checked
                              ? "border-teal-600 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300"
                              : "border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-500"
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{step.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 4: VISUAL ORG CHART & REPORTING LINES */}
      {subTab === "orgchart" && (
        <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-5">
          <div className="pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
              {tr(
                "Organization Hierarchy & Reporting Lines",
                "প্রতিষ্ঠানের সাংগঠনিক কাঠামো ও রিপোর্টিং লাইন",
              )}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {tr(
                "Visual breakdown of department heads, direct managers, and escalation paths.",
                "বিভাগীয় প্রধান, সরাসরি ম্যানেজার এবং অনুমোদন স্তরের দৃশ্যমান কাঠামো।",
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {employees.map((emp) => {
              const manager =
                employees.find((m) => m.uid === emp.managerUid) ||
                employees.find((m) => m.role === "admin" && m.uid !== emp.uid);
              return (
                <div
                  key={emp.uid}
                  className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-3 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={emp.avatarUrl}
                      alt={emp.displayName}
                      className="w-10 h-10 rounded-full object-cover border border-zinc-200 dark:border-zinc-700"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-zinc-950 dark:text-white truncate">
                        {emp.displayName}
                      </div>
                      <div className="text-zinc-500 truncate">
                        {emp.designation} · {formatDept(emp.department)}
                      </div>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-zinc-200/70 dark:border-zinc-800 flex items-center justify-between gap-2">
                    <span className="text-zinc-500">
                      {tr("Reports To:", "রিপোর্ট করেন:")}
                    </span>
                    {canManageEmployees && onUpdateEmployeeManager ? (
                      <select
                        value={emp.managerUid || manager?.uid || ""}
                        onChange={(e) =>
                          onUpdateEmployeeManager(emp.uid, e.target.value)
                        }
                        className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-zinc-900 dark:text-white max-w-[165px]"
                      >
                        <option value="">
                          {tr(
                            "Executive Board (Top)",
                            "নির্বাহী বোর্ড (শীর্ষ)",
                          )}
                        </option>
                        {employees
                          .filter((m) => m.uid !== emp.uid)
                          .map((m) => (
                            <option key={m.uid} value={m.uid}>
                              {m.displayName}
                            </option>
                          ))}
                      </select>
                    ) : (
                      <span className="font-medium text-zinc-900 dark:text-white">
                        {emp.role === "admin"
                          ? tr("Board / Executive", "বোর্ড / নির্বাহী")
                          : manager?.displayName ||
                            tr("IT Admin", "আইটি অ্যাডমিন")}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
