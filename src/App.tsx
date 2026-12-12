import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  AlertTriangle,
  Banknote,
  BellRing,
  Briefcase,
  CalendarDays,
  CalendarRange,
  ChevronDown,
  Clock,
  Cloud,
  Database,
  KeyRound,
  Languages,
  Laptop,
  LayoutDashboard,
  LifeBuoy,
  LogIn,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  TrendingUp,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from "./firebase";
import {
  BANGLADESH_HOLIDAYS_2026,
  BOOTSTRAP_ADMIN_EMAIL,
  createDefaultSavedFilters,
  createSeedActivities,
  createSeedAlerts,
  createSeedAnnouncements,
  createSeedAppRules,
  createSeedAttendance,
  createSeedAuditLogs,
  createSeedCandidates,
  createSeedCompOffClaims,
  createSeedDeliveryLogs,
  createSeedDigestConfigs,
  createSeedEmployeeDocs,
  createSeedEmployees,
  createSeedExpenses,
  createSeedFieldClaims,
  createSeedHrTickets,
  createSeedITAssets,
  createSeedJobPostings,
  createSeedLeaveRequests,
  createSeedLoans,
  createSeedOnboardingTasks,
  createSeedProjects,
  createSeedProjectTasks,
  createSeedReviews,
  createSeedRosterOverrides,
  createSeedShiftHandoffs,
  createSeedShiftSwaps,
  createSeedWeeklyRosters,
  DEFAULT_DEPT_OT_BUDGETS,
  DEFAULT_LEAVE_BALANCES,
  DEFAULT_NOTIFICATION_CHANNELS,
  DEFAULT_OFFICES,
  DEFAULT_PAYROLL_PROFILES,
  DEFAULT_ROLE_PERMISSIONS,
  DEFAULT_SHIFT_TEMPLATES,
  DEFAULT_SHIFTS,
  DEFAULT_WORKSPACE_SETTINGS,
  DEMO_ADMIN_PROFILE,
  DEMO_CREDENTIALS,
  formatMonthLabel,
  getBangladeshDateKey,
  getBangladeshMinutesSinceMidnight,
  getBangladeshTimeString,
  haversineDistanceMeters,
  parseShiftTimeToMinutes,
  resolveEmployeeRosterForDate,
} from "./data/bangladeshDefaults";
import { LanguageProvider, t, tr } from "./data/i18n";
import type {
  ActivityLog,
  AlertRecord,
  AppProductivityRule,
  AttendanceLog,
  AttendanceSource,
  AuditLogEntry,
  CalendarMeetingBlock,
  CompanyAnnouncement,
  CompOffClaim,
  DeliveryLogEntry,
  DepartmentOtBudget,
  EmployeeDocument,
  EmployeeLoan,
  ExpenseClaim,
  FieldVisitClaim,
  Holiday,
  HrTicket,
  ITAsset,
  JobCandidate,
  JobPosting,
  LanguageCode,
  LeaveRequest,
  LeaveType,
  NotificationChannelConfig,
  OfficeBranch,
  OfflineQueueItem,
  OnboardingChecklist,
  PayrollConfig,
  PerformanceReview,
  PermissionKey,
  ProjectTask,
  RosterOverrideRequest,
  SavedDashboardFilter,
  ScheduledDigestConfig,
  ShiftHandoffNote,
  ShiftPolicy,
  ShiftSwapPost,
  ShiftTemplate,
  UserProfile,
  UserRole,
  WeeklyRosterPlan,
  WorkProject,
  WorkspaceSettings,
} from "./types";
import {
  clearOfflineQueue,
  enqueueOfflineItem,
  flushOfflineQueue,
  generateIntegrityHash,
  getOfflineQueue,
} from "./utils/offlineSync";
import { useOnlineStatus } from "./hooks/usePWAInstall";
import { CountedLogo } from "./components/CountedLogo";
import { AuthModal } from "./components/AuthModal";
import { ClockInWorkspace } from "./components/ClockInWorkspace";
import { EmployeeDirectoryView } from "./components/EmployeeDirectoryView";
import { ManagerDashboard } from "./components/ManagerDashboard";
import { ActivityTimelineView } from "./components/ActivityTimelineView";
import { LeaveAndHolidaysView } from "./components/LeaveAndHolidaysView";
import { AlertsAndAdminView } from "./components/AlertsAndAdminView";
import { GlobalSearchModal } from "./components/GlobalSearchModal";
import { RosterPlannerView } from "./components/RosterPlannerView";
import { PayrollView } from "./components/PayrollView";
import { GeofenceAndKioskView } from "./components/GeofenceAndKioskView";
import { ITAssetsView } from "./components/ITAssetsView";
import { ExpensesView } from "./components/ExpensesView";
import { ProjectsTasksView } from "./components/ProjectsTasksView";
import { AnnouncementsView } from "./components/AnnouncementsView";
import { PerformanceView } from "./components/PerformanceView";
import { HelpdeskView } from "./components/HelpdeskView";
import { RecruitmentView } from "./components/RecruitmentView";
import {
  OfflineStatusBanner,
  PWAInstallButton,
} from "./components/PWAInstallButton";
import { MotionIcon } from "./components/MotionIcon";
import { CountedLoader } from "./components/CountedLoader";
import { ScrollToTopButton } from "./components/ScrollToTopButton";
import {
  FirstRunWizardModal,
  type CleanCompanySetupPayload,
} from "./components/FirstRunWizardModal";
import { LicenseGateModal } from "./components/LicenseGateModal";
import {
  evaluateTrialAndLicense,
  loadSetupLifecycleState,
  loadStoredLicense,
  saveSetupLifecycleState,
  saveStoredLicense,
  type LicenseRecord,
  type SetupLifecycleState,
} from "./utils/licenseManager";
import { applyWorkspaceBrandingColors } from "./utils/brandingTheme";

type TabId =
  | "dashboard"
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
  | "alerts";

const LOCAL_STORE_KEY = "counted_workspace_v4";

interface LocalWorkspaceState {
  employees: UserProfile[];
  offices?: OfficeBranch[];
  shifts: ShiftPolicy[];
  holidays: Holiday[];
  attendanceLogs: AttendanceLog[];
  leaveRequests: LeaveRequest[];
  activities: ActivityLog[];
  alerts: AlertRecord[];
  activeOperatorId: string;
  accessControlMap?: Record<string, PermissionKey[]>;
  workspaceSettings?: WorkspaceSettings;
  shiftTemplates?: ShiftTemplate[];
  rosterPlans?: WeeklyRosterPlan[];
  rosterOverrides?: RosterOverrideRequest[];
  shiftSwaps?: ShiftSwapPost[];
  activeMonthAnchor?: string;
  payrollProfiles?: Record<string, PayrollConfig>;
  employeeLoans?: EmployeeLoan[];
  departmentOtBudgets?: DepartmentOtBudget[];
  fieldClaims?: FieldVisitClaim[];
  expenseClaims?: ExpenseClaim[];
  projects?: WorkProject[];
  projectTasks?: ProjectTask[];
  announcements?: CompanyAnnouncement[];
  reviews?: PerformanceReview[];
  hrTickets?: HrTicket[];
  jobPostings?: JobPosting[];
  candidates?: JobCandidate[];
  onboardingTasks?: OnboardingChecklist[];
  itAssets?: ITAsset[];
  employeeDocs?: EmployeeDocument[];
  shiftHandoffs?: ShiftHandoffNote[];
  appRules?: AppProductivityRule[];
  digestConfigs?: ScheduledDigestConfig[];
  compOffClaims?: CompOffClaim[];
  deliveryLogs?: DeliveryLogEntry[];
  calendarMeetings?: CalendarMeetingBlock[];
  notificationChannels?: NotificationChannelConfig;
  auditLogs?: AuditLogEntry[];
  savedFilters?: SavedDashboardFilter[];
}

function loadInitialLocalState(): LocalWorkspaceState {
  const todayKey = getBangladeshDateKey();
  const currentMonth = todayKey.slice(0, 7);
  try {
    const raw = localStorage.getItem(LOCAL_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalWorkspaceState;
      if (Array.isArray(parsed.employees) && parsed.employees.length > 0) {
        return {
          ...parsed,
          offices:
            Array.isArray(parsed.offices) && parsed.offices.length > 0
              ? parsed.offices
              : DEFAULT_OFFICES,
        };
      }
    }
  } catch {
    // Use fresh demo workspace
  }
  return {
    employees: createSeedEmployees(),
    offices: DEFAULT_OFFICES,
    shifts: DEFAULT_SHIFTS,
    holidays: BANGLADESH_HOLIDAYS_2026,
    attendanceLogs: createSeedAttendance(todayKey) as AttendanceLog[],
    leaveRequests: createSeedLeaveRequests(todayKey) as LeaveRequest[],
    activities: createSeedActivities(todayKey) as ActivityLog[],
    alerts: createSeedAlerts() as AlertRecord[],
    activeOperatorId: DEMO_ADMIN_PROFILE.uid,
    accessControlMap: {},
    workspaceSettings: DEFAULT_WORKSPACE_SETTINGS,
    shiftTemplates: DEFAULT_SHIFT_TEMPLATES,
    rosterPlans: createSeedWeeklyRosters(currentMonth),
    rosterOverrides: createSeedRosterOverrides(todayKey),
    shiftSwaps: createSeedShiftSwaps(todayKey),
    activeMonthAnchor: currentMonth,
    payrollProfiles: DEFAULT_PAYROLL_PROFILES,
    employeeLoans: createSeedLoans(todayKey),
    departmentOtBudgets: DEFAULT_DEPT_OT_BUDGETS,
    fieldClaims: createSeedFieldClaims(todayKey),
    expenseClaims: createSeedExpenses(todayKey),
    projects: createSeedProjects(),
    projectTasks: createSeedProjectTasks(todayKey),
    announcements: createSeedAnnouncements(todayKey),
    reviews: createSeedReviews(todayKey),
    hrTickets: createSeedHrTickets(todayKey),
    jobPostings: createSeedJobPostings(),
    candidates: createSeedCandidates(todayKey),
    onboardingTasks: createSeedOnboardingTasks(todayKey),
    itAssets: createSeedITAssets(todayKey),
    employeeDocs: createSeedEmployeeDocs(todayKey),
    shiftHandoffs: createSeedShiftHandoffs(todayKey),
    appRules: createSeedAppRules(),
    digestConfigs: createSeedDigestConfigs(),
    compOffClaims: createSeedCompOffClaims(todayKey),
    deliveryLogs: createSeedDeliveryLogs(),
    calendarMeetings: [],
    notificationChannels: DEFAULT_NOTIFICATION_CHANNELS,
    auditLogs: createSeedAuditLogs(),
    savedFilters: createDefaultSavedFilters(todayKey),
  };
}

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [cloudProfile, setCloudProfile] = useState<UserProfile | null>(null);
  const [demoSignedIn, setDemoSignedIn] = useState(true);

  const [initialHasLocal] = useState<boolean>(() => {
    try {
      return (
        typeof window !== "undefined" &&
        Boolean(localStorage.getItem(LOCAL_STORE_KEY))
      );
    } catch {
      return false;
    }
  });
  const initialLocal = useMemo(() => loadInitialLocalState(), []);
  const [setupState, setSetupState] = useState<SetupLifecycleState>(() =>
    loadSetupLifecycleState(initialHasLocal),
  );
  const [licenseRecord, setLicenseRecord] = useState<LicenseRecord | null>(() =>
    loadStoredLicense(),
  );
  const [setupWizardOpen, setSetupWizardOpen] = useState<boolean>(false);
  const [licenseModalOpen, setLicenseModalOpen] = useState<boolean>(false);
  const [forceTrialExpiredPreview, setForceTrialExpiredPreview] =
    useState<boolean>(false);
  const currentBdMonth = getBangladeshDateKey().slice(0, 7);
  const todaySeedKey = getBangladeshDateKey();
  const [employees, setEmployees] = useState<UserProfile[]>(
    initialLocal.employees,
  );
  const [offices, setOffices] = useState<OfficeBranch[]>(
    initialLocal.offices || DEFAULT_OFFICES,
  );
  const [shifts, setShifts] = useState<ShiftPolicy[]>(initialLocal.shifts);
  const [holidays, setHolidays] = useState<Holiday[]>(initialLocal.holidays);
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceLog[]>(
    initialLocal.attendanceLogs,
  );
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>(
    initialLocal.leaveRequests,
  );
  const [activities, setActivities] = useState<ActivityLog[]>(
    initialLocal.activities,
  );
  const [alerts, setAlerts] = useState<AlertRecord[]>(initialLocal.alerts);
  const [activeOperatorId, setActiveOperatorId] = useState<string>(
    initialLocal.activeOperatorId,
  );
  const [accessControlMap, setAccessControlMap] = useState<
    Record<string, PermissionKey[]>
  >(initialLocal.accessControlMap || {});
  const [workspaceSettings, setWorkspaceSettings] = useState<WorkspaceSettings>(
    initialLocal.workspaceSettings || DEFAULT_WORKSPACE_SETTINGS,
  );
  const [shiftTemplates, setShiftTemplates] = useState<ShiftTemplate[]>(
    initialLocal.shiftTemplates || DEFAULT_SHIFT_TEMPLATES,
  );
  const [rosterPlans, setRosterPlans] = useState<WeeklyRosterPlan[]>(
    initialLocal.rosterPlans || createSeedWeeklyRosters(currentBdMonth),
  );
  const [rosterOverrides, setRosterOverrides] = useState<
    RosterOverrideRequest[]
  >(initialLocal.rosterOverrides || createSeedRosterOverrides(todaySeedKey));
  const [shiftSwaps, setShiftSwaps] = useState<ShiftSwapPost[]>(
    initialLocal.shiftSwaps || createSeedShiftSwaps(todaySeedKey),
  );
  const [activeMonthAnchor, setActiveMonthAnchor] = useState<string>(
    initialLocal.activeMonthAnchor &&
      initialLocal.activeMonthAnchor >= currentBdMonth
      ? initialLocal.activeMonthAnchor
      : currentBdMonth,
  );
  const [payrollProfiles, setPayrollProfiles] = useState<
    Record<string, PayrollConfig>
  >(initialLocal.payrollProfiles || DEFAULT_PAYROLL_PROFILES);
  const [employeeLoans, setEmployeeLoans] = useState<EmployeeLoan[]>(
    initialLocal.employeeLoans || createSeedLoans(todaySeedKey),
  );
  const [departmentOtBudgets, setDepartmentOtBudgets] = useState<
    DepartmentOtBudget[]
  >(initialLocal.departmentOtBudgets || DEFAULT_DEPT_OT_BUDGETS);
  const [fieldClaims, setFieldClaims] = useState<FieldVisitClaim[]>(
    initialLocal.fieldClaims || createSeedFieldClaims(todaySeedKey),
  );
  const [expenseClaims, setExpenseClaims] = useState<ExpenseClaim[]>(
    initialLocal.expenseClaims || createSeedExpenses(todaySeedKey),
  );
  const [projects, setProjects] = useState<WorkProject[]>(
    initialLocal.projects || createSeedProjects(),
  );
  const [projectTasks, setProjectTasks] = useState<ProjectTask[]>(
    initialLocal.projectTasks || createSeedProjectTasks(todaySeedKey),
  );
  const [announcements, setAnnouncements] = useState<CompanyAnnouncement[]>(
    initialLocal.announcements || createSeedAnnouncements(todaySeedKey),
  );
  const [reviews, setReviews] = useState<PerformanceReview[]>(
    initialLocal.reviews || createSeedReviews(todaySeedKey),
  );
  const [hrTickets, setHrTickets] = useState<HrTicket[]>(
    initialLocal.hrTickets || createSeedHrTickets(todaySeedKey),
  );
  const [jobPostings, setJobPostings] = useState<JobPosting[]>(
    initialLocal.jobPostings || createSeedJobPostings(),
  );
  const [candidates, setCandidates] = useState<JobCandidate[]>(
    initialLocal.candidates || createSeedCandidates(todaySeedKey),
  );
  const [onboardingTasks, setOnboardingTasks] = useState<OnboardingChecklist[]>(
    initialLocal.onboardingTasks || createSeedOnboardingTasks(todaySeedKey),
  );
  const [itAssets, setItAssets] = useState<ITAsset[]>(
    initialLocal.itAssets || createSeedITAssets(todaySeedKey),
  );
  const [employeeDocs, setEmployeeDocs] = useState<EmployeeDocument[]>(
    initialLocal.employeeDocs || createSeedEmployeeDocs(todaySeedKey),
  );
  const [shiftHandoffs, setShiftHandoffs] = useState<ShiftHandoffNote[]>(
    initialLocal.shiftHandoffs || createSeedShiftHandoffs(todaySeedKey),
  );
  const [appRules, setAppRules] = useState<AppProductivityRule[]>(
    initialLocal.appRules || createSeedAppRules(),
  );
  const [digestConfigs, setDigestConfigs] = useState<ScheduledDigestConfig[]>(
    initialLocal.digestConfigs || createSeedDigestConfigs(),
  );
  const [compOffClaims, setCompOffClaims] = useState<CompOffClaim[]>(
    initialLocal.compOffClaims || createSeedCompOffClaims(todaySeedKey),
  );
  const [deliveryLogs, setDeliveryLogs] = useState<DeliveryLogEntry[]>(
    initialLocal.deliveryLogs || createSeedDeliveryLogs(),
  );
  const [calendarMeetings, setCalendarMeetings] = useState<
    CalendarMeetingBlock[]
  >(initialLocal.calendarMeetings || []);
  const [notificationChannels, setNotificationChannels] =
    useState<NotificationChannelConfig>(
      initialLocal.notificationChannels || DEFAULT_NOTIFICATION_CHANNELS,
    );
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(
    initialLocal.auditLogs || createSeedAuditLogs(),
  );
  const [savedFilters, setSavedFilters] = useState<SavedDashboardFilter[]>(
    initialLocal.savedFilters || createDefaultSavedFilters(todaySeedKey),
  );
  const [adminToken, setAdminToken] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem("counted_admin_token");
    } catch {
      return null;
    }
  });
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [showIntroLoader, setShowIntroLoader] = useState(true);

  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [adminSubSection, setAdminSubSection] = useState<
    "access" | "settings" | "alerts" | "audit"
  >("access");
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [sidebarUserMenuOpen, setSidebarUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem("counted_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [viewAsRole, setViewAsRole] = useState<UserRole | null>(null);
  const [selectedTimelineUid, setSelectedTimelineUid] = useState<string>(
    initialLocal.activeOperatorId,
  );
  const [offlineQueue, setOfflineQueue] = useState<OfflineQueueItem[]>(() =>
    getOfflineQueue(),
  );
  const [seeding, setSeeding] = useState(false);
  const autoStartedRef = useRef<Set<string>>(new Set());
  const userMenuRef = useRef<HTMLDivElement>(null);
  const mainScrollRef = useRef<HTMLDivElement>(null);

  const isCloudMode = !!firebaseUser && !!cloudProfile;
  const isOnline = useOnlineStatus();

  const showToastMessage = (msg: string) => {
    setToast(msg);
    window.setTimeout(
      () => setToast((prev) => (prev === msg ? null : prev)),
      4000,
    );
  };

  // Persist local Demo Admin state whenever operating locally
  useEffect(() => {
    if (isCloudMode) return;
    try {
      const payload: LocalWorkspaceState = {
        employees,
        offices,
        shifts,
        holidays,
        attendanceLogs,
        leaveRequests,
        activities,
        alerts,
        activeOperatorId,
        accessControlMap,
        workspaceSettings,
        shiftTemplates,
        rosterPlans,
        rosterOverrides,
        shiftSwaps,
        activeMonthAnchor,
        payrollProfiles,
        employeeLoans,
        departmentOtBudgets,
        fieldClaims,
        expenseClaims,
        projects,
        projectTasks,
        announcements,
        reviews,
        hrTickets,
        jobPostings,
        candidates,
        onboardingTasks,
        itAssets,
        employeeDocs,
        shiftHandoffs,
        appRules,
        digestConfigs,
        compOffClaims,
        deliveryLogs,
        calendarMeetings,
        notificationChannels,
        auditLogs,
        savedFilters,
      };
      localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota warnings
    }
  }, [
    isCloudMode,
    employees,
    offices,
    shifts,
    holidays,
    attendanceLogs,
    leaveRequests,
    activities,
    alerts,
    activeOperatorId,
    accessControlMap,
    workspaceSettings,
    shiftTemplates,
    rosterPlans,
    rosterOverrides,
    shiftSwaps,
    activeMonthAnchor,
    payrollProfiles,
    employeeLoans,
    departmentOtBudgets,
    fieldClaims,
    expenseClaims,
    projects,
    projectTasks,
    announcements,
    reviews,
    hrTickets,
    jobPostings,
    candidates,
    onboardingTasks,
    itAssets,
    employeeDocs,
    shiftHandoffs,
    appRules,
    digestConfigs,
    compOffClaims,
    deliveryLogs,
    calendarMeetings,
    notificationChannels,
    auditLogs,
    savedFilters,
  ]);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener("gmp-quota-exceeded", onQuotaExceeded);
    return () =>
      window.removeEventListener("gmp-quota-exceeded", onQuotaExceeded);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    applyWorkspaceBrandingColors(
      workspaceSettings.accentColor,
      workspaceSettings.navbarColor,
    );
  }, [workspaceSettings.accentColor, workspaceSettings.navbarColor]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "counted_sidebar_collapsed",
        String(sidebarCollapsed),
      );
    } catch {
      // Ignore storage quota warnings
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setSidebarCollapsed((prev) => !prev);
      } else if (e.key === "Escape") {
        setUserMenuOpen(false);
        setSidebarUserMenuOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onPointerDown);
    };
  }, []);

  // Switch to Time Terminal cleanly when triggered from Windows System Tray in Electron .exe
  useEffect(() => {
    const unsubTray = window.countedDesktop?.onTrayAction(() => {
      setActiveTab("clock");
    });
    return () => {
      unsubTray?.();
    };
  }, []);

  // Open First-Run Setup Wizard after intro animation completes if setup has not been chosen yet
  useEffect(() => {
    if (!showIntroLoader && setupState.mode === "unset") {
      setSetupWizardOpen(true);
    }
  }, [showIntroLoader, setupState.mode]);

  // Optional Firebase Auth Listener
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setCloudProfile(null);
        setAuthReady(true);
        return;
      }

      try {
        const userRef = doc(db, "users", user.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setCloudProfile(data);
          setActiveOperatorId(data.uid);
          setSelectedTimelineUid(data.uid);
        } else {
          const isBootstrap =
            user.email === BOOTSTRAP_ADMIN_EMAIL && user.emailVerified === true;
          const newProfile: UserProfile = {
            uid: user.uid,
            displayName:
              user.displayName || user.email?.split("@")[0] || "Team Member",
            email: user.email || "",
            role: isBootstrap ? "admin" : "employee",
            department: isBootstrap ? "Executive & HR" : "Engineering",
            designation: isBootstrap
              ? "Workspace Administrator"
              : "Team Specialist",
            employeeCode: `BD-${user.uid.slice(0, 5).toUpperCase()}`,
            officeLocation: "Dhaka Gulshan-2 HQ",
            shiftId: "dhaka_hq_regular",
            avatarUrl:
              user.photoURL ||
              "/src/assets/images/avatar_tanvir_1796834162374.jpg",
            leaveBalances: { ...DEFAULT_LEAVE_BALANCES },
            desktopAutoStart: true,
            status: "active",
          };
          await setDoc(userRef, {
            ...newProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setCloudProfile(newProfile);
          setActiveOperatorId(newProfile.uid);
          setSelectedTimelineUid(newProfile.uid);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (isOnline && authReady && isCloudMode && offlineQueue.length > 0) {
      void handleSyncOffline();
    }
  }, [isOnline, authReady, isCloudMode]);

  const activeOperatorProfile: UserProfile = useMemo(() => {
    if (isCloudMode && cloudProfile) {
      return employees.find((e) => e.uid === activeOperatorId) || cloudProfile;
    }
    return (
      employees.find((e) => e.uid === activeOperatorId) ||
      employees[0] ||
      DEMO_ADMIN_PROFILE
    );
  }, [isCloudMode, cloudProfile, employees, activeOperatorId]);

  const primaryAccountRole: UserRole = isCloudMode
    ? cloudProfile?.role || "employee"
    : "admin";

  const effectiveRole: UserRole = viewAsRole ?? primaryAccountRole;
  const isAdmin = primaryAccountRole === "admin" && effectiveRole === "admin";
  const isManagerOrAdmin =
    (primaryAccountRole === "admin" || primaryAccountRole === "manager") &&
    (effectiveRole === "admin" || effectiveRole === "manager");
  const realIsManagerOrAdmin =
    primaryAccountRole === "admin" || primaryAccountRole === "manager";

  // Firestore real-time subscriptions ONLY when user optionally connects Cloud Sync
  useEffect(() => {
    if (!authReady || !firebaseUser || !cloudProfile) return;

    const uid = firebaseUser.uid;
    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(
        query(collection(db, "shifts"), limit(20)),
        (snap) => {
          if (!snap.empty)
            setShifts(snap.docs.map((d) => d.data() as ShiftPolicy));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, "shifts"),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, "holidays"), limit(40)),
        (snap) => {
          if (!snap.empty) {
            const list = snap.docs.map((d) => d.data() as Holiday);
            list.sort((a, b) => a.date.localeCompare(b.date));
            setHolidays(list);
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, "holidays"),
      ),
    );

    const usersQuery = realIsManagerOrAdmin
      ? query(collection(db, "users"), limit(50))
      : query(collection(db, "users"), where("uid", "==", uid), limit(5));
    unsubs.push(
      onSnapshot(
        usersQuery,
        (snap) => {
          const list = snap.docs.map((d) => d.data() as UserProfile);
          setEmployees(list.length > 0 ? list : [cloudProfile]);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, "users"),
      ),
    );

    const attQuery = realIsManagerOrAdmin
      ? query(collection(db, "attendanceLogs"), limit(50))
      : query(
          collection(db, "attendanceLogs"),
          where("userId", "==", uid),
          limit(50),
        );
    unsubs.push(
      onSnapshot(
        attQuery,
        (snap) => {
          const list = snap.docs.map((d) => d.data() as AttendanceLog);
          list.sort((a, b) => b.date.localeCompare(a.date));
          setAttendanceLogs(list);
        },
        (err) =>
          handleFirestoreError(err, OperationType.LIST, "attendanceLogs"),
      ),
    );

    const leaveQuery = realIsManagerOrAdmin
      ? query(collection(db, "leaveRequests"), limit(50))
      : query(
          collection(db, "leaveRequests"),
          where("userId", "==", uid),
          limit(50),
        );
    unsubs.push(
      onSnapshot(
        leaveQuery,
        (snap) => {
          const list = snap.docs.map((d) => d.data() as LeaveRequest);
          list.sort((a, b) => b.startDate.localeCompare(a.startDate));
          setLeaveRequests(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, "leaveRequests"),
      ),
    );

    const actQuery = realIsManagerOrAdmin
      ? query(collection(db, "activityLogs"), limit(50))
      : query(
          collection(db, "activityLogs"),
          where("userId", "==", uid),
          limit(50),
        );
    unsubs.push(
      onSnapshot(
        actQuery,
        (snap) => setActivities(snap.docs.map((d) => d.data() as ActivityLog)),
        (err) => handleFirestoreError(err, OperationType.LIST, "activityLogs"),
      ),
    );

    const alertQuery = realIsManagerOrAdmin
      ? query(collection(db, "alerts"), limit(50))
      : query(collection(db, "alerts"), where("userId", "==", uid), limit(25));
    unsubs.push(
      onSnapshot(
        alertQuery,
        (snap) => setAlerts(snap.docs.map((d) => d.data() as AlertRecord)),
        (err) => handleFirestoreError(err, OperationType.LIST, "alerts"),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, "offices"), limit(50)),
        (snap) => {
          if (!snap.empty)
            setOffices(snap.docs.map((d) => d.data() as OfficeBranch));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, "offices"),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, "shiftTemplates"), limit(50)),
        (snap) => {
          if (!snap.empty)
            setShiftTemplates(snap.docs.map((d) => d.data() as ShiftTemplate));
        },
        (err) =>
          handleFirestoreError(err, OperationType.LIST, "shiftTemplates"),
      ),
    );

    if (realIsManagerOrAdmin) {
      unsubs.push(
        onSnapshot(
          query(collection(db, "rosterPlans"), limit(50)),
          (snap) => {
            if (!snap.empty)
              setRosterPlans(
                snap.docs.map((d) => d.data() as WeeklyRosterPlan),
              );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, "rosterPlans"),
        ),
      );
    } else {
      let ownPlans: WeeklyRosterPlan[] = [];
      let deptPlans: WeeklyRosterPlan[] = [];
      const mergePlans = () => {
        const map = new Map<string, WeeklyRosterPlan>();
        for (const p of [...deptPlans, ...ownPlans]) map.set(p.id, p);
        if (map.size > 0) setRosterPlans(Array.from(map.values()));
      };
      unsubs.push(
        onSnapshot(
          query(
            collection(db, "rosterPlans"),
            where("targetId", "==", uid),
            limit(25),
          ),
          (snap) => {
            ownPlans = snap.docs.map((d) => d.data() as WeeklyRosterPlan);
            mergePlans();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, "rosterPlans"),
        ),
      );
      unsubs.push(
        onSnapshot(
          query(
            collection(db, "rosterPlans"),
            where("targetType", "==", "department"),
            limit(25),
          ),
          (snap) => {
            deptPlans = snap.docs.map((d) => d.data() as WeeklyRosterPlan);
            mergePlans();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, "rosterPlans"),
        ),
      );
    }

    const overrideQuery = realIsManagerOrAdmin
      ? query(collection(db, "rosterOverrides"), limit(50))
      : query(
          collection(db, "rosterOverrides"),
          where("userId", "==", uid),
          limit(30),
        );
    unsubs.push(
      onSnapshot(
        overrideQuery,
        (snap) => {
          if (!snap.empty)
            setRosterOverrides(
              snap.docs.map((d) => d.data() as RosterOverrideRequest),
            );
        },
        (err) =>
          handleFirestoreError(err, OperationType.LIST, "rosterOverrides"),
      ),
    );

    if (realIsManagerOrAdmin) {
      unsubs.push(
        onSnapshot(
          query(collection(db, "payrollProfiles"), limit(50)),
          (snap) => {
            if (!snap.empty) {
              const map: Record<string, PayrollConfig> = {};
              snap.docs.forEach((d) => {
                map[d.id] = d.data() as PayrollConfig;
              });
              setPayrollProfiles((prev) => ({ ...prev, ...map }));
            }
          },
          (err) =>
            handleFirestoreError(err, OperationType.LIST, "payrollProfiles"),
        ),
      );
    } else {
      unsubs.push(
        onSnapshot(
          doc(db, "payrollProfiles", uid),
          (snap) => {
            if (snap.exists()) {
              setPayrollProfiles((prev) => ({
                ...prev,
                [uid]: snap.data() as PayrollConfig,
              }));
            }
          },
          (err) =>
            handleFirestoreError(
              err,
              OperationType.GET,
              `payrollProfiles/${uid}`,
            ),
        ),
      );
    }

    const claimsQuery = realIsManagerOrAdmin
      ? query(collection(db, "fieldClaims"), limit(50))
      : query(
          collection(db, "fieldClaims"),
          where("userId", "==", uid),
          limit(25),
        );
    unsubs.push(
      onSnapshot(
        claimsQuery,
        (snap) => {
          if (!snap.empty)
            setFieldClaims(snap.docs.map((d) => d.data() as FieldVisitClaim));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, "fieldClaims"),
      ),
    );

    if (realIsManagerOrAdmin) {
      unsubs.push(
        onSnapshot(
          query(collection(db, "auditLogs"), limit(80)),
          (snap) => {
            if (!snap.empty) {
              const list = snap.docs.map((d) => d.data() as AuditLogEntry);
              list.sort((a, b) => b.timestampIso.localeCompare(a.timestampIso));
              setAuditLogs(list);
            }
          },
          (err) => handleFirestoreError(err, OperationType.LIST, "auditLogs"),
        ),
      );
    }

    unsubs.push(
      onSnapshot(
        doc(db, "workspaceConfig", "main"),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data() as {
              workspaceSettings?: WorkspaceSettings;
            };
            if (data.workspaceSettings)
              setWorkspaceSettings(data.workspaceSettings);
          }
        },
        (err) =>
          handleFirestoreError(err, OperationType.GET, "workspaceConfig/main"),
      ),
    );

    return () => unsubs.forEach((fn) => fn());
  }, [authReady, firebaseUser, cloudProfile?.uid, realIsManagerOrAdmin]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      showToastMessage("Cloud Sync connected via Google Workspace.");
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? error.message
          : "Google sign-in could not be completed.",
      );
      throw error;
    }
  };

  const handleSignOut = async () => {
    if (isCloudMode) {
      await signOut(auth);
    }
    const local = loadInitialLocalState();
    setEmployees(local.employees);
    setShifts(local.shifts);
    setHolidays(local.holidays);
    setAttendanceLogs(local.attendanceLogs);
    setLeaveRequests(local.leaveRequests);
    setActivities(local.activities);
    setAlerts(local.alerts);
    setActiveOperatorId(local.employees[0]?.uid || DEMO_ADMIN_PROFILE.uid);
    setViewAsRole(null);
    setDemoSignedIn(true);
    showToastMessage(
      `Signed in as ${local.employees[0]?.displayName || "Workspace Admin"}.`,
    );
  };

  const handleDemoSignIn = (email: string, passcode: string): boolean => {
    if (
      email.trim().toLowerCase() === DEMO_CREDENTIALS.email.toLowerCase() &&
      passcode === DEMO_CREDENTIALS.passcode
    ) {
      setDemoSignedIn(true);
      setActiveOperatorId(DEMO_ADMIN_PROFILE.uid);
      setViewAsRole(null);
      showToastMessage("Signed in as Mustaquim Ahmad — IT Admin.");
      return true;
    }
    return false;
  };

  const handleResetDemoWorkspace = () => {
    localStorage.removeItem(LOCAL_STORE_KEY);
    const today = getBangladeshDateKey();
    const ym = today.slice(0, 7);
    setEmployees(createSeedEmployees());
    setOffices(DEFAULT_OFFICES);
    setShifts(DEFAULT_SHIFTS);
    setHolidays(BANGLADESH_HOLIDAYS_2026);
    setAttendanceLogs(createSeedAttendance(today) as AttendanceLog[]);
    setLeaveRequests(createSeedLeaveRequests(today) as LeaveRequest[]);
    setActivities(createSeedActivities(today) as ActivityLog[]);
    setAlerts(createSeedAlerts() as AlertRecord[]);
    setActiveOperatorId(DEMO_ADMIN_PROFILE.uid);
    setAccessControlMap({});
    setWorkspaceSettings(DEFAULT_WORKSPACE_SETTINGS);
    setShiftTemplates(DEFAULT_SHIFT_TEMPLATES);
    setRosterPlans(createSeedWeeklyRosters(ym));
    setRosterOverrides(createSeedRosterOverrides(today));
    setShiftSwaps(createSeedShiftSwaps(today));
    setActiveMonthAnchor(ym);
    setPayrollProfiles(DEFAULT_PAYROLL_PROFILES);
    setEmployeeLoans(createSeedLoans(today));
    setDepartmentOtBudgets(DEFAULT_DEPT_OT_BUDGETS);
    setFieldClaims(createSeedFieldClaims(today));
    setExpenseClaims(createSeedExpenses(today));
    setProjects(createSeedProjects());
    setProjectTasks(createSeedProjectTasks(today));
    setAnnouncements(createSeedAnnouncements(today));
    setReviews(createSeedReviews(today));
    setHrTickets(createSeedHrTickets(today));
    setJobPostings(createSeedJobPostings());
    setCandidates(createSeedCandidates(today));
    setOnboardingTasks(createSeedOnboardingTasks(today));
    setItAssets(createSeedITAssets(today));
    setEmployeeDocs(createSeedEmployeeDocs(today));
    setShiftHandoffs(createSeedShiftHandoffs(today));
    setAppRules(createSeedAppRules());
    setDigestConfigs(createSeedDigestConfigs());
    setCompOffClaims(createSeedCompOffClaims(today));
    setDeliveryLogs(createSeedDeliveryLogs());
    setCalendarMeetings([]);
    setNotificationChannels(DEFAULT_NOTIFICATION_CHANNELS);
    setAuditLogs(createSeedAuditLogs());
    setSavedFilters(createDefaultSavedFilters(today));
    setDemoSignedIn(true);
    setViewAsRole(null);
    const nextSetup: SetupLifecycleState = {
      mode: "demo",
      setupCompletedAtIso: new Date().toISOString(),
      trialStartedAtIso:
        setupState.trialStartedAtIso || new Date().toISOString(),
    };
    setSetupState(nextSetup);
    saveSetupLifecycleState(nextSetup);
    showToastMessage(
      "Demo workspace reset to fresh Mustaquim Ahmad IT Admin state.",
    );
  };

  const handleSelectDemoMode = () => {
    handleResetDemoWorkspace();
    setSetupWizardOpen(false);
    setActiveTab("dashboard");
  };

  const handleLaunchCleanCompany = (payload: CleanCompanySetupPayload) => {
    const nowIso = new Date().toISOString();
    const today = getBangladeshDateKey();
    const ym = today.slice(0, 7);
    const adminUid = "admin_primary_1";
    const branchId = "branch_hq_1";
    const shiftId = "primary_shift_1";

    const adminUser: UserProfile = {
      uid: adminUid,
      displayName: payload.adminName,
      email: payload.adminEmail,
      role: "admin",
      department: "Executive & HR",
      designation: payload.adminDesignation,
      employeeCode: payload.adminEmployeeCode,
      officeLocation: payload.branchName,
      shiftId,
      avatarUrl: "/src/assets/images/avatar_tanvir_1796834162374.jpg",
      leaveBalances: { ...DEFAULT_LEAVE_BALANCES },
      desktopAutoStart: true,
      status: "active",
    };

    const primaryBranch: OfficeBranch = {
      id: branchId,
      name: payload.branchName,
      address: payload.branchAddress,
      lat: payload.branchLat,
      lng: payload.branchLng,
      radiusMeters: payload.branchRadiusMeters,
      active: true,
    };

    const primaryShift: ShiftPolicy = {
      id: shiftId,
      name: payload.shiftName,
      startTime: payload.shiftStart,
      endTime: payload.shiftEnd,
      graceMinutes: payload.graceMinutes,
      breakMinutes: 60,
      overtimeMultiplier: payload.overtimeMultiplier,
      latePenaltyThreshold: 3,
      workDays: ["Sun", "Mon", "Tue", "Wed", "Thu"],
      officeLat: payload.branchLat,
      officeLng: payload.branchLng,
      geofenceRadiusMeters: payload.branchRadiusMeters,
      requireOvertimePreApproval: true,
    };

    const primaryTemplate: ShiftTemplate = {
      id: "tpl_corp_day",
      name: payload.shiftName,
      code: "CORP-DAY",
      departmentTag: "ALL",
      startTime: payload.shiftStart,
      endTime: payload.shiftEnd,
      graceMinutes: payload.graceMinutes,
      breakMinutes: 60,
      overtimeMultiplier: payload.overtimeMultiplier,
      colorTone: "teal",
    };

    const nextSettings: WorkspaceSettings = {
      ...DEFAULT_WORKSPACE_SETTINGS,
      companyName: payload.companyName,
      defaultHolidayCountry: payload.country,
      language: payload.language,
    };

    setEmployees([adminUser]);
    setOffices([primaryBranch]);
    setShifts([primaryShift]);
    setHolidays(payload.includeBdHolidays2026 ? BANGLADESH_HOLIDAYS_2026 : []);
    setAttendanceLogs([]);
    setLeaveRequests([]);
    setActivities([]);
    setAlerts([]);
    setActiveOperatorId(adminUid);
    setSelectedTimelineUid(adminUid);
    setAccessControlMap({});
    setWorkspaceSettings(nextSettings);
    setShiftTemplates([primaryTemplate]);
    setRosterPlans([]);
    setRosterOverrides([]);
    setShiftSwaps([]);
    setActiveMonthAnchor(ym);
    setPayrollProfiles({
      [adminUid]: {
        baseSalaryBdt: payload.baseSalaryBdt,
        festivalBonusPct: 50,
        conveyanceAllowanceBdt: 0,
        kioskPin: payload.adminKioskPin,
      },
    });
    setEmployeeLoans([]);
    setDepartmentOtBudgets([]);
    setFieldClaims([]);
    setExpenseClaims([]);
    setProjects([]);
    setProjectTasks([]);
    setAnnouncements([]);
    setReviews([]);
    setHrTickets([]);
    setJobPostings([]);
    setCandidates([]);
    setOnboardingTasks([]);
    setItAssets([]);
    setEmployeeDocs([]);
    setShiftHandoffs([]);
    setAppRules([]);
    setDigestConfigs([]);
    setCompOffClaims([]);
    setDeliveryLogs([]);
    setCalendarMeetings([]);
    setNotificationChannels({
      ...DEFAULT_NOTIFICATION_CHANNELS,
      slackWebhookUrl: "",
    });
    setAuditLogs([
      {
        id: `aud_${Date.now()}`,
        timestampIso: nowIso,
        actorName: payload.adminName,
        actorRole: "admin",
        category: "policy",
        action: "Initialized Clean Production Workspace",
        targetLabel: payload.companyName,
      },
    ]);
    setSavedFilters([]);
    setDemoSignedIn(true);
    setViewAsRole(null);

    if (payload.licenseRecord) {
      setLicenseRecord(payload.licenseRecord);
      saveStoredLicense(payload.licenseRecord);
    }

    const nextSetup: SetupLifecycleState = {
      mode: "production",
      setupCompletedAtIso: nowIso,
      trialStartedAtIso: setupState.trialStartedAtIso || nowIso,
    };
    setSetupState(nextSetup);
    saveSetupLifecycleState(nextSetup);
    setSetupWizardOpen(false);
    setActiveTab("dashboard");
    showToastMessage(`Clean workspace initialized for ${payload.companyName}.`);
  };

  const activeShift = useMemo(
    () =>
      shifts.find((s) => s.id === activeOperatorProfile.shiftId) ||
      shifts[0] ||
      DEFAULT_SHIFTS[0],
    [shifts, activeOperatorProfile.shiftId],
  );

  const todayKey = getBangladeshDateKey();
  const todayOperatorLog = useMemo(
    () =>
      attendanceLogs.find(
        (l) => l.userId === activeOperatorProfile.uid && l.date === todayKey,
      ) || null,
    [attendanceLogs, activeOperatorProfile.uid, todayKey],
  );

  const operatorLogs = useMemo(
    () => attendanceLogs.filter((l) => l.userId === activeOperatorProfile.uid),
    [attendanceLogs, activeOperatorProfile.uid],
  );

  const handleSeedCloudWorkspace = async () => {
    if (!isCloudMode || cloudProfile?.role !== "admin") return;
    setSeeding(true);
    try {
      const ym = todayKey.slice(0, 7);
      const batch = writeBatch(db);
      for (const s of DEFAULT_SHIFTS) {
        batch.set(doc(db, "shifts", s.id), {
          ...s,
          updatedAt: serverTimestamp(),
        });
      }
      for (const o of DEFAULT_OFFICES) {
        batch.set(doc(db, "offices", o.id), o);
      }
      for (const tpl of DEFAULT_SHIFT_TEMPLATES) {
        batch.set(doc(db, "shiftTemplates", tpl.id), {
          ...tpl,
          colorTone: tpl.colorTone === "zinc" ? "teal" : tpl.colorTone,
        });
      }
      for (const plan of createSeedWeeklyRosters(ym)) {
        batch.set(doc(db, "rosterPlans", plan.id), plan);
      }
      for (const ov of createSeedRosterOverrides(todayKey)) {
        batch.set(doc(db, "rosterOverrides", ov.id), ov);
      }
      for (const h of BANGLADESH_HOLIDAYS_2026) {
        batch.set(doc(db, "holidays", h.id), h);
      }
      for (const emp of createSeedEmployees()) {
        batch.set(doc(db, "users", emp.uid), {
          ...emp,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const [uid, cfg] of Object.entries(DEFAULT_PAYROLL_PROFILES)) {
        batch.set(doc(db, "payrollProfiles", uid), cfg);
      }
      for (const cl of createSeedFieldClaims(todayKey)) {
        batch.set(doc(db, "fieldClaims", cl.id), cl);
      }
      for (const att of createSeedAttendance(todayKey)) {
        batch.set(doc(db, "attendanceLogs", att.id), {
          ...att,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const lv of createSeedLeaveRequests(todayKey)) {
        batch.set(doc(db, "leaveRequests", lv.id), {
          ...lv,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const act of createSeedActivities(todayKey)) {
        batch.set(doc(db, "activityLogs", act.id), {
          ...act,
          createdAt: serverTimestamp(),
        });
      }
      for (const al of createSeedAlerts()) {
        batch.set(doc(db, "alerts", al.id), {
          ...al,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      batch.set(doc(db, "workspaceConfig", "main"), {
        id: "main",
        workspaceSettings: DEFAULT_WORKSPACE_SETTINGS,
        updatedAtIso: new Date().toISOString(),
      });
      await batch.commit();
      showToastMessage(
        "Cloud database seeded with Bangladesh shifts, offices, payroll & 2026 holidays.",
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, "batch-seed");
    } finally {
      setSeeding(false);
    }
  };

  const handleAddEmployee = async (newEmp: UserProfile) => {
    if (isCloudMode && isAdmin) {
      try {
        await setDoc(doc(db, "users", newEmp.uid), {
          ...newEmp,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `users/${newEmp.uid}`,
        );
      }
    } else {
      setEmployees((prev) => [newEmp, ...prev]);
    }
    if (newEmp.status === "active") {
      setActiveOperatorId(newEmp.uid);
    }
    showToastMessage(`${newEmp.displayName} added to ${newEmp.department}.`);
  };

  const appendAuditLog = (
    category: AuditLogEntry["category"],
    action: string,
    targetLabel: string,
  ) => {
    const entry: AuditLogEntry = {
      id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestampIso: new Date().toISOString(),
      actorName: activeOperatorProfile.displayName,
      actorRole: effectiveRole,
      category,
      action,
      targetLabel,
    };
    setAuditLogs((prev) => [entry, ...prev].slice(0, 150));
    if (isCloudMode) {
      void setDoc(doc(db, "auditLogs", entry.id), entry).catch((err) =>
        handleFirestoreError(
          err,
          OperationType.CREATE,
          `auditLogs/${entry.id}`,
        ),
      );
    }
  };

  const persistWorkspaceConfig = (nextSettings: WorkspaceSettings) => {
    if (!isCloudMode) return;
    void setDoc(doc(db, "workspaceConfig", "main"), {
      id: "main",
      workspaceSettings: nextSettings,
      updatedAtIso: new Date().toISOString(),
    }).catch((err) =>
      handleFirestoreError(err, OperationType.WRITE, "workspaceConfig/main"),
    );
  };

  const todayOperatorRosterDay = useMemo(
    () =>
      resolveEmployeeRosterForDate({
        employee: activeOperatorProfile,
        dateKey: todayKey,
        activeMonthAnchor,
        shiftTemplates,
        rosterPlans,
        overrides: rosterOverrides,
      }),
    [
      activeOperatorProfile,
      todayKey,
      activeMonthAnchor,
      shiftTemplates,
      rosterPlans,
      rosterOverrides,
    ],
  );

  const handleClockOnForProfile = async (
    targetProfile: UserProfile,
    payload: {
      source: AttendanceSource;
      lat: number;
      lng: number;
      locationLabel: string;
      withinGeofence: boolean;
      distanceMeters: number;
      isLate: boolean;
      lateMinutes: number;
      notes: string;
      selfieProofUrl?: string;
      simulateOffline: boolean;
      fieldClaim?: Omit<FieldVisitClaim, "id" | "logId" | "status">;
    },
  ) => {
    if (targetProfile.status === "inactive") {
      showToastMessage(
        `${targetProfile.displayName}'s account is inactive. Activate it first.`,
      );
      return;
    }
    const now = new Date();
    const logId = `att_${todayKey}_${targetProfile.uid}`;
    const clockInIso = `${todayKey}T${getBangladeshTimeString(now)}+06:00`;
    const hash = await generateIntegrityHash(
      `${logId}|${clockInIso}|${payload.lat}|${payload.lng}`,
    );

    const newLog: AttendanceLog = {
      id: logId,
      userId: targetProfile.uid,
      userName: targetProfile.displayName,
      department: targetProfile.department,
      date: todayKey,
      clockInIso,
      clockOutIso: "",
      source: payload.simulateOffline ? "offline-sync" : payload.source,
      lat: payload.lat,
      lng: payload.lng,
      locationLabel: payload.locationLabel,
      withinGeofence: payload.withinGeofence,
      distanceMeters: payload.distanceMeters,
      status: "active",
      approvalStatus: "pending",
      isLate: payload.isLate,
      lateMinutes: payload.lateMinutes,
      overtimeMinutes: 0,
      overtimeApproved: false,
      breakMinutes: 0,
      activeMinutes: 0,
      idleMinutes: 0,
      notes: payload.notes,
      selfieProofUrl: payload.selfieProofUrl,
      integrityHash: hash,
      syncedOffline: payload.simulateOffline,
      reviewedBy: "",
    };

    if (payload.fieldClaim) {
      const claim: FieldVisitClaim = {
        ...payload.fieldClaim,
        id: `claim_${todayKey}_${targetProfile.uid}_${Date.now()}`,
        logId,
        status: "pending",
      };
      setFieldClaims((prev) => [claim, ...prev]);
      if (isCloudMode) {
        void setDoc(doc(db, "fieldClaims", claim.id), claim).catch((err) =>
          handleFirestoreError(
            err,
            OperationType.CREATE,
            `fieldClaims/${claim.id}`,
          ),
        );
      }
    }

    if (payload.simulateOffline || !isCloudMode) {
      if (payload.simulateOffline) {
        const nextQueue = enqueueOfflineItem({
          queueId: `q_${Date.now()}`,
          collection: "attendanceLogs",
          action: "create",
          docId: logId,
          payload: newLog as unknown as Record<string, unknown>,
          queuedAt: new Date().toISOString(),
        });
        setOfflineQueue(nextQueue);
      }
      setAttendanceLogs((prev) => [
        newLog,
        ...prev.filter((l) => l.id !== logId),
      ]);
      if (payload.isLate) {
        const targetShift =
          shifts.find((s) => s.id === targetProfile.shiftId) || activeShift;
        const lateCount =
          attendanceLogs.filter(
            (l) => l.userId === targetProfile.uid && l.isLate,
          ).length + 1;
        if (lateCount >= targetShift.latePenaltyThreshold) {
          const alertRec: AlertRecord = {
            id: `alert_late_${targetProfile.uid}_${todayKey}`,
            userId: targetProfile.uid,
            userName: targetProfile.displayName,
            recipientEmail: targetProfile.email,
            alertType: "repeated-tardiness",
            severity: "critical",
            subject: `Automated Tardiness Notice: ${targetProfile.displayName} (${lateCount} late arrivals)`,
            message: `${targetProfile.displayName} clocked ON ${payload.lateMinutes}m late on ${todayKey}. Threshold (${targetShift.latePenaltyThreshold}) reached.`,
            emailDispatched: true,
            status: "unread",
          };
          setAlerts((prev) => [
            alertRec,
            ...prev.filter((a) => a.id !== alertRec.id),
          ]);
        }
      }
      showToastMessage(
        payload.simulateOffline
          ? `Offline Clock ON queued for ${targetProfile.displayName}.`
          : payload.isLate
            ? `${targetProfile.displayName} Clocked ON (${payload.lateMinutes}m late recorded).`
            : `${targetProfile.displayName} Clocked ON. Shift is live.`,
      );
      return;
    }

    try {
      await setDoc(doc(db, "attendanceLogs", logId), {
        ...newLog,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToastMessage(`${targetProfile.displayName} Clocked ON.`);
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `attendanceLogs/${logId}`,
      );
    }
  };

  const handleAutoCloseForgottenLog = async (logId: string) => {
    const target = attendanceLogs.find((l) => l.id === logId);
    if (!target) return;
    const endIso = `${target.date}T${activeShift.endTime}:00+06:00`;
    const updates = {
      clockOutIso: endIso,
      status: "completed" as const,
      activeMinutes: Math.max(target.activeMinutes, 480),
      notes: `${target.notes ? `${target.notes} · ` : ""}Auto-closed at scheduled shift end (${activeShift.endTime} BST) by Forgotten Clock-Out Guard.`,
    };
    if (!isCloudMode) {
      setAttendanceLogs((prev) =>
        prev.map((l) => (l.id === logId ? { ...l, ...updates } : l)),
      );
    } else {
      try {
        await updateDoc(doc(db, "attendanceLogs", logId), {
          ...updates,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.UPDATE,
          `attendanceLogs/${logId}`,
        );
      }
    }
    appendAuditLog(
      "attendance",
      "Auto-Closed Forgotten Clock-Out",
      `${target.userName} (${target.date})`,
    );
    showToastMessage(
      `Closed forgotten punch from ${target.date} at ${activeShift.endTime} BST.`,
    );
  };

  // Automatic desktop startup Clock ON when workstation auto-start is active for the operator
  useEffect(() => {
    if (!authReady) return;
    if (activeOperatorProfile.status !== "active") return;
    if (!activeOperatorProfile.desktopAutoStart) return;
    if (todayOperatorLog) {
      autoStartedRef.current.add(activeOperatorProfile.uid);
      return;
    }
    if (autoStartedRef.current.has(activeOperatorProfile.uid)) return;

    autoStartedRef.current.add(activeOperatorProfile.uid);
    const activeOffices = offices.filter((o) => o.active !== false);
    const office =
      activeOffices.find(
        (o) => o.name === activeOperatorProfile.officeLocation,
      ) ||
      activeOffices[0] ||
      DEFAULT_OFFICES[0];
    const dist = haversineDistanceMeters(
      office.lat,
      office.lng,
      activeShift.officeLat,
      activeShift.officeLng,
    );
    const nowMins = getBangladeshMinutesSinceMidnight(new Date());
    const shiftStartMins = parseShiftTimeToMinutes(activeShift.startTime);
    const lateMins = Math.max(
      0,
      nowMins - (shiftStartMins + activeShift.graceMinutes),
    );

    void handleClockOnForProfile(activeOperatorProfile, {
      source: "desktop",
      lat: office.lat,
      lng: office.lng,
      locationLabel: `${office.name} (Auto-Start Terminal)`,
      withinGeofence: dist <= activeShift.geofenceRadiusMeters,
      distanceMeters: dist,
      isLate: lateMins > 0,
      lateMinutes: lateMins,
      notes: "Auto-started automatically on desktop launch.",
      simulateOffline: !isOnline,
    });
  }, [
    authReady,
    activeOperatorProfile.uid,
    activeOperatorProfile.desktopAutoStart,
    todayOperatorLog,
  ]);

  const handleClockOutForProfile = async (
    existingLog: AttendanceLog,
    payload: {
      activeMinutes: number;
      idleMinutes: number;
      breakMinutes: number;
      overtimeMinutes: number;
      simulateOffline: boolean;
    },
  ) => {
    const clockOutIso = `${todayKey}T${getBangladeshTimeString(new Date())}+06:00`;
    const hash = await generateIntegrityHash(
      `${existingLog.id}|${clockOutIso}|${payload.activeMinutes}`,
    );

    const updates = {
      clockOutIso,
      status: "completed" as const,
      activeMinutes: payload.activeMinutes,
      idleMinutes: payload.idleMinutes,
      breakMinutes: payload.breakMinutes,
      overtimeMinutes: payload.overtimeMinutes,
      integrityHash: hash,
      syncedOffline: payload.simulateOffline,
    };

    if (payload.simulateOffline || !isCloudMode) {
      if (payload.simulateOffline) {
        const nextQueue = enqueueOfflineItem({
          queueId: `q_${Date.now()}`,
          collection: "attendanceLogs",
          action: "update",
          docId: existingLog.id,
          payload: updates,
          queuedAt: new Date().toISOString(),
        });
        setOfflineQueue(nextQueue);
      }
      setAttendanceLogs((prev) =>
        prev.map((l) => (l.id === existingLog.id ? { ...l, ...updates } : l)),
      );
      showToastMessage(
        `${existingLog.userName} Clocked OUT. Timesheet sealed.`,
      );
      return;
    }

    try {
      await updateDoc(doc(db, "attendanceLogs", existingLog.id), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      showToastMessage(`${existingLog.userName} Clocked OUT.`);
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `attendanceLogs/${existingLog.id}`,
      );
    }
  };

  const handleQuickClockAction = async (
    emp: UserProfile,
    action: "on" | "out",
  ) => {
    const empShift = shifts.find((s) => s.id === emp.shiftId) || activeShift;
    const activeOffices = offices.filter((o) => o.active !== false);
    const office =
      activeOffices.find((o) => o.name === emp.officeLocation) ||
      activeOffices[0] ||
      DEFAULT_OFFICES[0];

    if (action === "on") {
      const dist = haversineDistanceMeters(
        office.lat,
        office.lng,
        empShift.officeLat,
        empShift.officeLng,
      );
      const nowMins = getBangladeshMinutesSinceMidnight(new Date());
      const shiftStartMins = parseShiftTimeToMinutes(empShift.startTime);
      const lateMins = Math.max(
        0,
        nowMins - (shiftStartMins + empShift.graceMinutes),
      );
      await handleClockOnForProfile(emp, {
        source: "desktop",
        lat: office.lat,
        lng: office.lng,
        locationLabel: `${office.name} (Terminal Verified)`,
        withinGeofence: dist <= empShift.geofenceRadiusMeters,
        distanceMeters: dist,
        isLate: lateMins > 0,
        lateMinutes: lateMins,
        notes: "Activated from Employee Directory.",
        simulateOffline: false,
      });
    } else {
      const log = attendanceLogs.find(
        (l) => l.userId === emp.uid && l.date === todayKey,
      );
      if (!log) return;
      const nowMins = getBangladeshMinutesSinceMidnight(new Date());
      const shiftEndMins = parseShiftTimeToMinutes(empShift.endTime);
      const otMins = Math.max(0, nowMins - shiftEndMins);
      await handleClockOutForProfile(log, {
        activeMinutes: Math.max(log.activeMinutes, 60),
        idleMinutes: log.idleMinutes,
        breakMinutes: log.breakMinutes,
        overtimeMinutes: otMins,
        simulateOffline: false,
      });
    }
  };

  const handleToggleBreak = async (onBreak: boolean, breakMinutes: number) => {
    if (!todayOperatorLog) return;
    if (!isCloudMode) {
      setAttendanceLogs((prev) =>
        prev.map((l) =>
          l.id === todayOperatorLog.id
            ? { ...l, status: onBreak ? "on-break" : "active", breakMinutes }
            : l,
        ),
      );
      showToastMessage(
        onBreak ? "Meal / prayer break started." : "Work session resumed.",
      );
      return;
    }

    try {
      await updateDoc(doc(db, "attendanceLogs", todayOperatorLog.id), {
        status: onBreak ? "on-break" : "active",
        breakMinutes,
        updatedAt: serverTimestamp(),
      });
      showToastMessage(
        onBreak ? "Meal / prayer break started." : "Work session resumed.",
      );
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `attendanceLogs/${todayOperatorLog.id}`,
      );
    }
  };

  const handleToggleAutoStart = async (enabled: boolean) => {
    if (!isCloudMode) {
      setEmployees((prev) =>
        prev.map((e) =>
          e.uid === activeOperatorProfile.uid
            ? { ...e, desktopAutoStart: enabled }
            : e,
        ),
      );
      showToastMessage(
        enabled
          ? "Desktop boot auto-start enabled."
          : "Desktop boot auto-start disabled.",
      );
      return;
    }

    try {
      await updateDoc(doc(db, "users", activeOperatorProfile.uid), {
        desktopAutoStart: enabled,
        updatedAt: serverTimestamp(),
      });
      showToastMessage(
        enabled
          ? "Desktop boot auto-start enabled."
          : "Desktop boot auto-start disabled.",
      );
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `users/${activeOperatorProfile.uid}`,
      );
    }
  };

  const handleSyncOffline = async () => {
    if (!isCloudMode) {
      clearOfflineQueue();
      const count = offlineQueue.length;
      setOfflineQueue([]);
      setAttendanceLogs((prev) =>
        prev.map((l) => ({ ...l, syncedOffline: false })),
      );
      if (count > 0)
        showToastMessage(`Synced ${count} offline punch(es) to local ledger.`);
      return;
    }
    const res = await flushOfflineQueue();
    setOfflineQueue(res.remaining);
    if (res.synced > 0) {
      showToastMessage(
        `Synchronized ${res.synced} offline record(s) to cloud.`,
      );
    }
  };

  const handleLogActivity = async (
    activity: Omit<ActivityLog, "id" | "createdAt">,
  ) => {
    const id = `act_${Date.now()}`;
    if (!isCloudMode) {
      setActivities((prev) => [{ ...activity, id }, ...prev]);
      showToastMessage(`Workstation snapshot logged for ${activity.appName}.`);
      return;
    }
    try {
      await setDoc(doc(db, "activityLogs", id), {
        ...activity,
        id,
        createdAt: serverTimestamp(),
      });
      showToastMessage(`Workstation snapshot logged for ${activity.appName}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `activityLogs/${id}`);
    }
  };

  const handleApproveRejectLog = async (
    logId: string,
    decision: "approved" | "rejected",
  ) => {
    if (!isCloudMode) {
      setAttendanceLogs((prev) =>
        prev.map((l) =>
          l.id === logId
            ? {
                ...l,
                approvalStatus: decision,
                reviewedBy: activeOperatorProfile.uid,
              }
            : l,
        ),
      );
      showToastMessage(`Time log ${decision}.`);
      return;
    }

    try {
      await updateDoc(doc(db, "attendanceLogs", logId), {
        approvalStatus: decision,
        reviewedBy: activeOperatorProfile.uid,
        updatedAt: serverTimestamp(),
      });
      showToastMessage(`Time log ${decision}.`);
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `attendanceLogs/${logId}`,
      );
    }
  };

  const handleBulkApproveLogs = async (logIds: string[]) => {
    if (logIds.length === 0) return;
    const idSet = new Set(logIds);
    if (!isCloudMode) {
      setAttendanceLogs((prev) =>
        prev.map((l) =>
          idSet.has(l.id)
            ? {
                ...l,
                approvalStatus: "approved",
                reviewedBy: activeOperatorProfile.uid,
              }
            : l,
        ),
      );
      appendAuditLog(
        "attendance",
        "Bulk Approved Time Logs",
        `Approved ${logIds.length} pending attendance record(s).`,
      );
      showToastMessage(`Approved ${logIds.length} pending time log(s).`);
      return;
    }

    try {
      const batch = writeBatch(db);
      logIds.forEach((logId) => {
        batch.update(doc(db, "attendanceLogs", logId), {
          approvalStatus: "approved",
          reviewedBy: activeOperatorProfile.uid,
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      appendAuditLog(
        "attendance",
        "Bulk Approved Time Logs",
        `Approved ${logIds.length} pending attendance record(s).`,
      );
      showToastMessage(`Approved ${logIds.length} pending time log(s).`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, "attendanceLogs/bulk");
    }
  };

  const handleSubmitLeave = async (payload: {
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    daysCount: number;
    reason: string;
    medicalCertName?: string;
    medicalCertSummary?: string;
  }) => {
    const id = `leave_${Date.now()}`;
    const req: LeaveRequest = {
      id,
      userId: activeOperatorProfile.uid,
      userName: activeOperatorProfile.displayName,
      department: activeOperatorProfile.department,
      leaveType: payload.leaveType,
      startDate: payload.startDate,
      endDate: payload.endDate,
      daysCount: payload.daysCount,
      reason: payload.reason,
      medicalCertName: payload.medicalCertName,
      medicalCertSummary: payload.medicalCertSummary,
      status: "pending",
      reviewerId: "",
      reviewerNote: "",
    };

    if (!isCloudMode) {
      setLeaveRequests((prev) => [req, ...prev]);
      showToastMessage("Leave / correction request submitted.");
      return;
    }

    try {
      await setDoc(doc(db, "leaveRequests", id), {
        ...req,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToastMessage("Leave / correction request submitted.");
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `leaveRequests/${id}`);
    }
  };

  const handleDecideLeave = async (
    requestId: string,
    decision: "approved" | "rejected",
    note: string,
  ) => {
    if (!isCloudMode) {
      setLeaveRequests((prev) =>
        prev.map((r) =>
          r.id === requestId
            ? {
                ...r,
                status: decision,
                reviewerId: activeOperatorProfile.uid,
                reviewerNote: note,
              }
            : r,
        ),
      );
      if (decision === "approved") {
        const target = leaveRequests.find((r) => r.id === requestId);
        if (target && target.leaveType !== "punch-correction") {
          const lt = target.leaveType as keyof UserProfile["leaveBalances"];
          setEmployees((prev) =>
            prev.map((e) =>
              e.uid === target.userId
                ? {
                    ...e,
                    leaveBalances: {
                      ...e.leaveBalances,
                      [lt]: Math.max(0, e.leaveBalances[lt] - target.daysCount),
                    },
                  }
                : e,
            ),
          );
        }
      }
      showToastMessage(`Request ${decision}.`);
      return;
    }

    try {
      await updateDoc(doc(db, "leaveRequests", requestId), {
        status: decision,
        reviewerId: activeOperatorProfile.uid,
        reviewerNote: note,
        updatedAt: serverTimestamp(),
      });
      showToastMessage(`Request ${decision}.`);
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `leaveRequests/${requestId}`,
      );
    }
  };

  const handleFlagSuspicious = async (activityId: string, flagged: boolean) => {
    if (!isCloudMode) {
      setActivities((prev) =>
        prev.map((a) =>
          a.id === activityId ? { ...a, flaggedSuspicious: flagged } : a,
        ),
      );
      showToastMessage(
        flagged ? "Activity flagged for review." : "Anomaly flag cleared.",
      );
      return;
    }

    try {
      await updateDoc(doc(db, "activityLogs", activityId), {
        flaggedSuspicious: flagged,
      });
      showToastMessage(
        flagged ? "Activity flagged for review." : "Anomaly flag cleared.",
      );
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `activityLogs/${activityId}`,
      );
    }
  };

  const handleUpdateAlertStatus = async (
    alertId: string,
    status: "acknowledged" | "resolved",
  ) => {
    if (!isCloudMode) {
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? { ...a, status } : a)),
      );
      showToastMessage(`Alert marked ${status}.`);
      return;
    }

    try {
      await updateDoc(doc(db, "alerts", alertId), {
        status,
        updatedAt: serverTimestamp(),
      });
      showToastMessage(`Alert marked ${status}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `alerts/${alertId}`);
    }
  };

  const handleTriggerTestAlert = async () => {
    const lateEmployees = employees.filter(
      (emp) =>
        attendanceLogs.filter((l) => l.userId === emp.uid && l.isLate).length >=
        activeShift.latePenaltyThreshold,
    );
    const target = lateEmployees[0] || employees[0] || activeOperatorProfile;
    const alertId = `alert_scan_${Date.now()}`;
    const alertRec: AlertRecord = {
      id: alertId,
      userId: target.uid,
      userName: target.displayName,
      recipientEmail: target.email,
      alertType: "repeated-tardiness",
      severity: "warning",
      subject: `Tardiness & Inactivity Compliance Scan: ${target.displayName}`,
      message: `Automated compliance scan flagged ${target.displayName} (${target.department}) for late-arrival & break-compliance follow-up.`,
      emailDispatched: true,
      status: "unread",
    };

    if (!isCloudMode) {
      setAlerts((prev) => [alertRec, ...prev]);
      showToastMessage(
        `Automated email alert generated for ${target.displayName}.`,
      );
      return;
    }

    try {
      await setDoc(doc(db, "alerts", alertId), {
        ...alertRec,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToastMessage(
        `Automated email alert generated for ${target.displayName}.`,
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `alerts/${alertId}`);
    }
  };

  const handleUpdateUserRole = async (uid: string, role: UserRole) => {
    if (!isCloudMode) {
      setEmployees((prev) =>
        prev.map((e) => (e.uid === uid ? { ...e, role } : e)),
      );
      showToastMessage(`User role updated to ${role}.`);
      return;
    }

    try {
      await updateDoc(doc(db, "users", uid), {
        role,
        updatedAt: serverTimestamp(),
      });
      if (cloudProfile && uid === cloudProfile.uid) {
        setCloudProfile({ ...cloudProfile, role });
      }
      showToastMessage(`User role updated to ${role}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const handleToggleEmployeeStatus = async (
    uid: string,
    nextStatus: "active" | "inactive",
  ) => {
    if (!isCloudMode) {
      setEmployees((prev) =>
        prev.map((e) => (e.uid === uid ? { ...e, status: nextStatus } : e)),
      );
      showToastMessage(`Employee status set to ${nextStatus}.`);
      return;
    }

    try {
      await updateDoc(doc(db, "users", uid), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      showToastMessage(`Employee status set to ${nextStatus}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const handleUpdateEmployeeDepartment = async (
    uid: string,
    department: string,
  ) => {
    if (!isCloudMode) {
      setEmployees((prev) =>
        prev.map((e) => (e.uid === uid ? { ...e, department } : e)),
      );
      showToastMessage(`Department updated to ${department}.`);
      return;
    }

    try {
      await updateDoc(doc(db, "users", uid), {
        department,
        updatedAt: serverTimestamp(),
      });
      showToastMessage(`Department updated to ${department}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const handleToggleUserPermission = (
    uid: string,
    permission: PermissionKey,
  ) => {
    const targetEmp = employees.find((e) => e.uid === uid);
    const basePerms =
      accessControlMap[uid] ||
      DEFAULT_ROLE_PERMISSIONS[targetEmp?.role || "employee"];
    const nextPerms = basePerms.includes(permission)
      ? basePerms.filter((p) => p !== permission)
      : [...basePerms, permission];
    setAccessControlMap((prev) => ({ ...prev, [uid]: nextPerms }));
    showToastMessage(
      `Updated access permission for ${targetEmp?.displayName || "user"}.`,
    );
  };

  const handleResetUserPermissions = (uid: string, role: UserRole) => {
    setAccessControlMap((prev) => ({
      ...prev,
      [uid]: [...DEFAULT_ROLE_PERMISSIONS[role]],
    }));
    showToastMessage(`Permissions reset to ${role} defaults.`);
  };

  const handleUpdateWorkspaceSettings = (
    updated: Partial<WorkspaceSettings>,
  ) => {
    const next = { ...workspaceSettings, ...updated };
    setWorkspaceSettings(next);
    persistWorkspaceConfig(next);
    showToastMessage("Organization settings updated.");
  };

  const handleUpdateShiftPolicy = async (updated: Partial<ShiftPolicy>) => {
    const merged: ShiftPolicy = { ...activeShift, ...updated };
    if (!isCloudMode) {
      setShifts((prev) => prev.map((s) => (s.id === merged.id ? merged : s)));
      showToastMessage("Bangladesh shift & overtime policy updated.");
      return;
    }

    try {
      await setDoc(doc(db, "shifts", merged.id), {
        ...merged,
        updatedAt: serverTimestamp(),
      });
      showToastMessage("Bangladesh shift & overtime policy updated.");
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `shifts/${merged.id}`);
    }
  };

  const handleCreateShiftTemplate = (tpl: ShiftTemplate) => {
    const cleanTpl: ShiftTemplate = {
      ...tpl,
      colorTone: tpl.colorTone === "zinc" ? "teal" : tpl.colorTone,
    };
    setShiftTemplates((prev) => [...prev, cleanTpl]);
    if (isCloudMode) {
      void setDoc(doc(db, "shiftTemplates", cleanTpl.id), cleanTpl).catch(
        (err) =>
          handleFirestoreError(
            err,
            OperationType.CREATE,
            `shiftTemplates/${cleanTpl.id}`,
          ),
      );
    }
    appendAuditLog(
      "roster",
      "Created Named Shift Template",
      `${cleanTpl.name} (${cleanTpl.startTime}–${cleanTpl.endTime})`,
    );
    showToastMessage(`Shift template "${cleanTpl.name}" created.`);
  };

  const handleDeleteShiftTemplate = (id: string) => {
    const target = shiftTemplates.find((s) => s.id === id);
    setShiftTemplates((prev) => prev.filter((s) => s.id !== id));
    if (isCloudMode) {
      void deleteDoc(doc(db, "shiftTemplates", id)).catch((err) =>
        handleFirestoreError(err, OperationType.DELETE, `shiftTemplates/${id}`),
      );
    }
    if (target) appendAuditLog("roster", "Removed Shift Template", target.name);
    showToastMessage("Shift template deleted.");
  };

  const handleSaveWeeklyRoster = (plan: WeeklyRosterPlan) => {
    setRosterPlans((prev) => [plan, ...prev.filter((p) => p.id !== plan.id)]);
    if (isCloudMode) {
      void setDoc(doc(db, "rosterPlans", plan.id), plan).catch((err) =>
        handleFirestoreError(
          err,
          OperationType.WRITE,
          `rosterPlans/${plan.id}`,
        ),
      );
    }
    appendAuditLog(
      "roster",
      plan.approvalStatus === "approved"
        ? "Published Rolling 3-Month Weekly Roster"
        : "Submitted Employee Weekly Roster Proposal",
      plan.targetLabel,
    );
    showToastMessage(
      plan.approvalStatus === "approved"
        ? `Weekly roster for ${plan.targetLabel} auto-expanded across 3 months.`
        : `Roster proposal for ${plan.targetLabel} sent for Manager/Admin approval.`,
    );
  };

  const handleDecideWeeklyRoster = (
    planId: string,
    decision: "approved" | "rejected",
  ) => {
    const target = rosterPlans.find((p) => p.id === planId);
    setRosterPlans((prev) =>
      prev.map((p) =>
        p.id === planId
          ? {
              ...p,
              approvalStatus: decision,
              approvedBy: activeOperatorProfile.displayName,
            }
          : p,
      ),
    );
    if (isCloudMode) {
      void updateDoc(doc(db, "rosterPlans", planId), {
        approvalStatus: decision,
        approvedBy: activeOperatorProfile.displayName,
        updatedAtIso: new Date().toISOString(),
      }).catch((err) =>
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `rosterPlans/${planId}`,
        ),
      );
    }
    if (target) {
      appendAuditLog(
        "roster",
        decision === "approved"
          ? "Approved Weekly Roster (Auto-Expanded 3M)"
          : "Rejected Weekly Roster Proposal",
        target.targetLabel,
      );
    }
    showToastMessage(
      decision === "approved"
        ? "Roster approved & rolled out for the next 3 months."
        : "Roster proposal rejected.",
    );
  };

  const handleRequestTempOverride = (req: RosterOverrideRequest) => {
    setRosterOverrides((prev) => [req, ...prev]);
    if (isCloudMode) {
      void setDoc(doc(db, "rosterOverrides", req.id), req).catch((err) =>
        handleFirestoreError(
          err,
          OperationType.CREATE,
          `rosterOverrides/${req.id}`,
        ),
      );
    }
    appendAuditLog(
      "roster",
      req.approvalStatus === "approved"
        ? "Applied Single-Day Temporary Shift Swap"
        : "Requested Single-Day Temporary Shift Swap",
      `${req.userName} · ${req.date}`,
    );
    showToastMessage(
      req.approvalStatus === "approved"
        ? `Single-day Temporary swap applied for ${req.date} (next month unchanged).`
        : `Temporary single-day swap request submitted for ${req.date}.`,
    );
  };

  const handleDecideTempOverride = (
    overrideId: string,
    decision: "approved" | "rejected",
  ) => {
    const target = rosterOverrides.find((o) => o.id === overrideId);
    setRosterOverrides((prev) =>
      prev.map((o) =>
        o.id === overrideId
          ? {
              ...o,
              approvalStatus: decision,
              reviewedBy: activeOperatorProfile.displayName,
            }
          : o,
      ),
    );
    if (isCloudMode) {
      void updateDoc(doc(db, "rosterOverrides", overrideId), {
        approvalStatus: decision,
        reviewedBy: activeOperatorProfile.displayName,
      }).catch((err) =>
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `rosterOverrides/${overrideId}`,
        ),
      );
    }
    if (target) {
      appendAuditLog(
        "roster",
        decision === "approved"
          ? "Approved Single-Day Temporary Swap"
          : "Rejected Temporary Shift Swap",
        `${target.userName} · ${target.date}`,
      );
    }
    showToastMessage(
      decision === "approved"
        ? "Temporary single-day swap approved (future months unaffected)."
        : "Temporary shift swap rejected.",
    );
  };

  const handleAdvanceAnchorMonth = (nextMonthYm: string) => {
    setActiveMonthAnchor(nextMonthYm);
    appendAuditLog(
      "roster",
      "Rolled Monthly Roster Horizon Forward (+3M)",
      `Anchor: ${formatMonthLabel(nextMonthYm)}`,
    );
    showToastMessage(
      `Month-end rollover complete — roster horizon now starts ${formatMonthLabel(nextMonthYm)}.`,
    );
  };

  const handleUpdatePayrollConfig = (
    uid: string,
    patch: Partial<PayrollConfig>,
  ) => {
    const updatedCfg: PayrollConfig = {
      ...(payrollProfiles[uid] || {
        baseSalaryBdt: 50000,
        festivalBonusPct: 50,
        conveyanceAllowanceBdt: 3000,
        kioskPin: "1099",
      }),
      ...patch,
    };
    setPayrollProfiles((prev) => ({
      ...prev,
      [uid]: updatedCfg,
    }));
    if (isCloudMode) {
      void setDoc(doc(db, "payrollProfiles", uid), updatedCfg).catch((err) =>
        handleFirestoreError(
          err,
          OperationType.WRITE,
          `payrollProfiles/${uid}`,
        ),
      );
    }
    const emp = employees.find((e) => e.uid === uid);
    appendAuditLog(
      "payroll",
      "Updated BDT Payroll Config",
      emp?.displayName || uid,
    );
  };

  const handleDecideFieldClaim = (
    claimId: string,
    decision: "approved" | "rejected",
  ) => {
    const target = fieldClaims.find((c) => c.id === claimId);
    setFieldClaims((prev) =>
      prev.map((c) => (c.id === claimId ? { ...c, status: decision } : c)),
    );
    if (isCloudMode) {
      void updateDoc(doc(db, "fieldClaims", claimId), {
        status: decision,
      }).catch((err) =>
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `fieldClaims/${claimId}`,
        ),
      );
    }
    if (target) {
      appendAuditLog(
        "payroll",
        decision === "approved"
          ? "Approved Field Conveyance Claim"
          : "Rejected Field Claim",
        `${target.userName} · ৳${target.conveyanceBdt}`,
      );
    }
    showToastMessage(`Field conveyance claim ${decision}.`);
  };

  const handleSaveDashboardFilter = (filter: SavedDashboardFilter) => {
    setSavedFilters((prev) => [filter, ...prev]);
    showToastMessage(`Saved dashboard view "${filter.name}".`);
  };

  const handleDeleteDashboardFilter = (id: string) => {
    setSavedFilters((prev) => prev.filter((f) => f.id !== id));
  };

  const handleDispatchChannelNotification = async (
    channel: "slack" | "email" | "whatsapp",
    summaryText: string,
  ) => {
    let status: DeliveryLogEntry["status"] = "sent";
    let recipient = "team@octesy.com";

    if (channel === "slack") {
      recipient = notificationChannels.slackWebhookUrl || "#octesy-ops-alerts";
      if (
        notificationChannels.slackWebhookUrl.startsWith(
          "https://hooks.slack.com/",
        )
      ) {
        try {
          const res = await fetch("/api/notify/slack", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              webhookUrl: notificationChannels.slackWebhookUrl,
              text: summaryText,
            }),
          });
          if (!res.ok) status = "queued";
        } catch {
          status = "queued";
        }
      } else {
        status = "queued";
      }
    } else if (channel === "email") {
      recipient = activeOperatorProfile.email;
      try {
        const a = document.createElement("a");
        a.href = `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent("Counted Operations Summary")}&body=${encodeURIComponent(summaryText)}`;
        a.click();
      } catch {
        status = "queued";
      }
    } else if (channel === "whatsapp") {
      recipient = "WhatsApp Team Broadcast";
      try {
        await navigator.clipboard?.writeText(summaryText);
      } catch {
        // Fallback silently
      }
    }

    const entry: DeliveryLogEntry = {
      id: `dlv_${Date.now()}`,
      channel,
      recipient,
      subject: summaryText.split("\n")[0].slice(0, 72),
      status,
      timestampIso: new Date().toISOString(),
    };
    setDeliveryLogs((prev) => [entry, ...prev].slice(0, 50));
    appendAuditLog(
      "policy",
      `Dispatched ${channel.toUpperCase()} digest`,
      entry.subject,
    );
    showToastMessage(
      channel === "whatsapp"
        ? "Summary copied & logged to WhatsApp delivery history."
        : `${channel.toUpperCase()} delivery ${status}.`,
    );
  };

  const handleAdminUnlocked = (token: string) => {
    setAdminToken(token);
    try {
      sessionStorage.setItem("counted_admin_token", token);
    } catch {
      // Ignore storage error
    }
  };

  const handleAdminRelock = () => {
    setAdminToken(null);
    try {
      sessionStorage.removeItem("counted_admin_token");
    } catch {
      // Ignore storage error
    }
  };

  const handleHireCandidateToEmployee = (cand: JobCandidate) => {
    const job = jobPostings.find((j) => j.id === cand.jobId);
    const dept = job?.department || "Engineering";
    const officeName =
      job?.officeLocation || offices[0]?.name || "Dhaka Gulshan-2 HQ";
    const newUid = `emp_hire_${Date.now()}`;
    const newEmp: UserProfile = {
      uid: newUid,
      displayName: cand.fullName,
      email: cand.email,
      role: "employee",
      department: dept,
      designation: cand.jobTitle,
      employeeCode: `BD-${String(employees.length + 101)}`,
      officeLocation: officeName,
      shiftId: activeShift.id,
      avatarUrl: "/src/assets/images/avatar_tanvir_1796834162374.jpg",
      leaveBalances: { ...DEFAULT_LEAVE_BALANCES },
      desktopAutoStart: true,
      status: "active",
    };
    setCandidates((prev) =>
      prev.map((c) => (c.id === cand.id ? { ...c, stage: "hired" } : c)),
    );
    setEmployees((prev) => [newEmp, ...prev]);
    setPayrollProfiles((prev) => ({
      ...prev,
      [newUid]: {
        baseSalaryBdt: cand.expectedSalaryBdt || 55000,
        festivalBonusPct: 50,
        conveyanceAllowanceBdt: 3000,
        kioskPin: String(1010 + employees.length),
        bankName: "BRAC Bank PLC",
        bankAccountNumber: `1501${Date.now().toString().slice(-10)}`,
        mfsProvider: "bKash",
        mfsNumber: cand.phone.replace(/\D/g, "").slice(-11) || "01700000000",
        pfEmployeePct: 8,
        pfEmployerPct: 8,
      },
    }));
    setOnboardingTasks((prev) => [
      {
        id: `chk_${Date.now()}`,
        userId: newUid,
        userName: cand.fullName,
        kind: "onboarding",
        hrCleared: true,
        financeCleared: false,
        itCleared: false,
        notes: `Converted from Recruitment (${cand.jobTitle}). Awaiting IT laptop/RFID & bank routing.`,
        updatedDate: todayKey,
      },
      ...prev,
    ]);
    appendAuditLog(
      "recruitment",
      "Hired & Onboarded Candidate",
      `${cand.fullName} · ${dept}`,
    );
    showToastMessage(
      `${cand.fullName} onboarded as active employee with HR/IT checklist.`,
    );
  };

  const handleApplyIncrementToPayroll = (
    reviewId: string,
    employeeId: string,
    incrementPct: number,
  ) => {
    const current = payrollProfiles[employeeId]?.baseSalaryBdt || 50000;
    const nextSalary = Math.round(current * (1 + incrementPct / 100));
    handleUpdatePayrollConfig(employeeId, { baseSalaryBdt: nextSalary });
    setReviews((prev) =>
      prev.map((r) => (r.id === reviewId ? { ...r, status: "applied" } : r)),
    );
    const emp = employees.find((e) => e.uid === employeeId);
    appendAuditLog(
      "payroll",
      `Applied +${incrementPct}% Appraisal Increment`,
      `${emp?.displayName || employeeId} → ৳${nextSalary.toLocaleString("en-US")}`,
    );
    showToastMessage(
      `Updated salary to ৳${nextSalary.toLocaleString("en-US")} (+${incrementPct}%).`,
    );
  };

  const lang: LanguageCode = workspaceSettings.language || "en";

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const navGroups: {
    groupKey: string;
    items: {
      id: TabId;
      labelKey: string;
      headerKey: string;
      icon: React.ComponentType<{ className?: string }>;
    }[];
  }[] = [
    {
      groupKey: "nav_group_ops",
      items: [
        {
          id: "dashboard",
          labelKey: "nav_dashboard",
          headerKey: "header_dashboard",
          icon: LayoutDashboard,
        },
        {
          id: "clock",
          labelKey: "nav_clock",
          headerKey: "header_clock",
          icon: Clock,
        },
        {
          id: "roster",
          labelKey: "nav_roster",
          headerKey: "header_roster",
          icon: CalendarRange,
        },
      ],
    },
    {
      groupKey: "nav_group_finance",
      items: [
        {
          id: "payroll",
          labelKey: "nav_payroll",
          headerKey: "header_payroll",
          icon: Banknote,
        },
        {
          id: "expenses",
          labelKey: "nav_expenses",
          headerKey: "header_expenses",
          icon: Receipt,
        },
        {
          id: "projects",
          labelKey: "nav_projects",
          headerKey: "header_projects",
          icon: Briefcase,
        },
        {
          id: "kiosk",
          labelKey: "nav_kiosk",
          headerKey: "header_kiosk",
          icon: MapPin,
        },
      ],
    },
    {
      groupKey: "nav_group_people",
      items: [
        {
          id: "employees",
          labelKey: "nav_employees",
          headerKey: "header_employees",
          icon: Users,
        },
        {
          id: "leaves",
          labelKey: "nav_leaves",
          headerKey: "header_leaves",
          icon: CalendarDays,
        },
        {
          id: "performance",
          labelKey: "nav_performance",
          headerKey: "header_performance",
          icon: TrendingUp,
        },
        {
          id: "recruitment",
          labelKey: "nav_recruitment",
          headerKey: "header_recruitment",
          icon: UserPlus,
        },
      ],
    },
    {
      groupKey: "nav_group_workplace",
      items: [
        {
          id: "assets",
          labelKey: "nav_assets",
          headerKey: "header_assets",
          icon: Laptop,
        },
        {
          id: "announcements",
          labelKey: "nav_announcements",
          headerKey: "header_announcements",
          icon: Megaphone,
        },
        {
          id: "helpdesk",
          labelKey: "nav_helpdesk",
          headerKey: "header_helpdesk",
          icon: LifeBuoy,
        },
      ],
    },
    {
      groupKey: "nav_group_admin",
      items: [
        {
          id: "timeline",
          labelKey: "nav_timeline",
          headerKey: "header_timeline",
          icon: Activity,
        },
        {
          id: "alerts",
          labelKey: "nav_alerts",
          headerKey: "header_alerts",
          icon: BellRing,
        },
      ],
    },
  ];

  const flatNavItems = navGroups.flatMap((g) => g.items);
  const activeNavMeta =
    flatNavItems.find((n) => n.id === activeTab) || flatNavItems[0];
  const canSeeRolePreview =
    primaryAccountRole === "admin" &&
    (activeOperatorProfile.role === "admin" ||
      activeOperatorProfile.role === "manager" ||
      /IT|HR|Admin|Executive|Management/i.test(
        activeOperatorProfile.department,
      ));

  useEffect(() => {
    if (!canSeeRolePreview && viewAsRole !== null) {
      setViewAsRole(null);
    }
  }, [canSeeRolePreview, viewAsRole]);

  const activeOperatorPermissions =
    viewAsRole !== null && canSeeRolePreview
      ? DEFAULT_ROLE_PERMISSIONS[viewAsRole]
      : accessControlMap[activeOperatorProfile.uid] ||
        DEFAULT_ROLE_PERMISSIONS[activeOperatorProfile.role];

  const unreadAlertCount = alerts.filter((a) => a.status === "unread").length;
  const openTicketsCount = hrTickets.filter(
    (tkt) => tkt.status !== "resolved",
  ).length;
  const trialStatus = useMemo(
    () =>
      evaluateTrialAndLicense(
        setupState,
        licenseRecord,
        forceTrialExpiredPreview,
      ),
    [setupState, licenseRecord, forceTrialExpiredPreview],
  );

  return (
    <LanguageProvider lang={lang}>
      <AnimatePresence>
        {showIntroLoader && (
          <CountedLoader
            lang={lang}
            companyName={workspaceSettings.companyName}
            companyLogoDataUrl={workspaceSettings.companyLogoDataUrl}
            onComplete={() => setShowIntroLoader(false)}
          />
        )}
      </AnimatePresence>

      <motion.div
        initial={false}
        animate={{
          opacity: showIntroLoader ? 0.45 : 1,
          scale: showIntroLoader ? 0.985 : 1,
        }}
        transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
        className="h-screen overflow-hidden bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex"
      >
        {/* Fixed Desktop Sidebar (Collapsible to Icon Rail) */}
        <aside
          className={`hidden lg:flex shrink-0 h-full flex-col justify-between bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 transition-[width] duration-200 ease-out ${
            sidebarCollapsed ? "w-[76px] px-3 py-4" : "w-64 p-4"
          }`}
        >
          <div className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-0.5">
            {sidebarCollapsed ? (
              <div className="flex flex-col items-center gap-2.5">
                <CountedLogo size={30} showWordmark={false} />
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(false)}
                  title="Expand sidebar (Ctrl+B)"
                  aria-label="Expand sidebar"
                  className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <PanelLeftOpen className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <CountedLogo
                  size={34}
                  showWordmark={true}
                  subtitle={t(lang, "app_tagline")}
                />
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(true)}
                  title="Collapse sidebar to icons (Ctrl+B)"
                  aria-label="Collapse sidebar to icons"
                  className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0"
                >
                  <PanelLeftClose className="w-4 h-4" />
                </button>
              </div>
            )}

            <nav className="space-y-3">
              {navGroups.map((group) => (
                <div key={group.groupKey} className="space-y-0.5">
                  {!sidebarCollapsed ? (
                    <div className="px-3 pt-1 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                      {t(lang, group.groupKey)}
                    </div>
                  ) : (
                    <div className="mx-2 my-1 border-t border-zinc-100 dark:border-zinc-800" />
                  )}
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    const label = t(lang, item.labelKey);
                    const badgeCount =
                      item.id === "alerts"
                        ? unreadAlertCount
                        : item.id === "helpdesk"
                          ? openTicketsCount
                          : 0;
                    return (
                      <button
                        type="button"
                        key={item.id}
                        onClick={() => setActiveTab(item.id)}
                        title={sidebarCollapsed ? label : undefined}
                        aria-label={label}
                        className={`group relative w-full flex items-center ${
                          sidebarCollapsed
                            ? "justify-center px-2 py-2"
                            : "justify-between px-3 py-2"
                        } rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                          active
                            ? "bg-teal-700 dark:bg-teal-600 text-white"
                            : "text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <MotionIcon active={active}>
                            <Icon className="w-4 h-4 shrink-0" />
                          </MotionIcon>
                          {!sidebarCollapsed && (
                            <span className="truncate">{label}</span>
                          )}
                        </span>
                        {badgeCount > 0 && (
                          <span
                            className={
                              sidebarCollapsed
                                ? `absolute top-0.5 right-1 font-mono text-[9.5px] font-semibold tabular-nums ${
                                    active
                                      ? "text-amber-200"
                                      : "text-amber-600 dark:text-amber-400"
                                  }`
                                : `font-mono text-[11px] tabular-nums ${
                                    active
                                      ? "text-amber-200"
                                      : "text-amber-600 dark:text-amber-400"
                                  }`
                            }
                          >
                            {badgeCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>

            {canSeeRolePreview && (
              <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-2.5">
                {sidebarCollapsed ? (
                  <button
                    type="button"
                    onClick={() => setSidebarCollapsed(false)}
                    title={`Role Preview: ${effectiveRole} — Click to expand`}
                    aria-label="Expand sidebar for Role Preview Mode"
                    className="w-full flex items-center justify-center p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  </button>
                ) : (
                  <>
                    <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                      {tr(lang, "Role Preview Mode", "রোল প্রিভিউ মোড")}
                    </div>
                    <select
                      value={effectiveRole}
                      onChange={(e) =>
                        setViewAsRole(e.target.value as UserRole)
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs font-medium capitalize text-zinc-900 dark:text-white"
                    >
                      <option value="admin">
                        {tr(lang, "Admin View", "অ্যাডমিন ভিউ")}
                      </option>
                      <option value="manager">
                        {tr(lang, "Manager View", "ম্যানেজার ভিউ")}
                      </option>
                      <option value="employee">
                        {tr(lang, "Employee View", "কর্মচারী ভিউ")}
                      </option>
                    </select>

                    {isCloudMode && (
                      <button
                        type="button"
                        onClick={() => void handleSeedCloudWorkspace()}
                        disabled={seeding}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap disabled:opacity-60"
                      >
                        <Database className="w-3.5 h-3.5" />
                        <span>
                          {seeding
                            ? tr(lang, "Seeding...", "সিডিং চলছে...")
                            : tr(
                                lang,
                                "Seed Cloud Database",
                                "ক্লাউড ডাটাবেজ সিড",
                              )}
                        </span>
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="shrink-0 pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-2.5 relative">
            {sidebarUserMenuOpen && (
              <div className="absolute bottom-full left-0 mb-2 w-60 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-lg p-1.5 space-y-0.5 z-40">
                <button
                  type="button"
                  onClick={() => {
                    setAdminSubSection("settings");
                    setActiveTab("alerts");
                    setSidebarUserMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <Settings className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>
                    {tr(lang, "Workspace Settings", "ওয়ার্কস্পেস সেটিংস")}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminSubSection("access");
                    setActiveTab("alerts");
                    setSidebarUserMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <KeyRound className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>
                    {tr(lang, "Access Control", "অ্যাক্সেস কন্ট্রোল")}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthModalOpen(true);
                    setSidebarUserMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>
                    {tr(
                      lang,
                      "Demo Credentials & Sync",
                      "ডেমো তথ্য ও ক্লাউড সিঙ্ক",
                    )}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleResetDemoWorkspace();
                    setSidebarUserMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>
                    {tr(
                      lang,
                      "Reset Demo Workspace",
                      "ডেমো ওয়ার্কস্পেস রিসেট",
                    )}
                  </span>
                </button>
              </div>
            )}

            {sidebarCollapsed ? (
              <div className="flex flex-col items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setSidebarUserMenuOpen((prev) => !prev)}
                  title={`${activeOperatorProfile.displayName} — ${tr(lang, "Account & Settings", "অ্যাকাউন্ট ও সেটিংস")}`}
                  aria-label="Toggle user menu"
                  className="rounded-full p-0.5 border border-zinc-200 dark:border-zinc-700 hover:border-teal-600 dark:hover:border-teal-400 transition-colors"
                >
                  <img
                    src={activeOperatorProfile.avatarUrl}
                    alt={activeOperatorProfile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  title={
                    isCloudMode
                      ? tr(lang, "Cloud Account", "ক্লাউড অ্যাকাউন্ট")
                      : tr(lang, "Demo Credentials", "ডেমো লগইন তথ্য")
                  }
                  aria-label={isCloudMode ? "Account" : "Credentials"}
                  className="p-1.5 rounded-lg text-teal-700 dark:text-teal-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  {isCloudMode ? (
                    <Cloud className="w-3.5 h-3.5" />
                  ) : (
                    <KeyRound className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={activeOperatorProfile.avatarUrl}
                      alt={activeOperatorProfile.displayName}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-full object-cover border border-zinc-200 dark:border-zinc-700 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-zinc-950 dark:text-white truncate">
                        {activeOperatorProfile.displayName}
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                        {activeOperatorProfile.designation} ·{" "}
                        {isCloudMode
                          ? tr(lang, "Cloud", "ক্লাউড")
                          : tr(lang, "Signed In", "সাইন ইন")}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSidebarUserMenuOpen((prev) => !prev)}
                    aria-label="Toggle user menu"
                    className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 shrink-0"
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        sidebarUserMenuOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                  <span>{t(lang, "powered_by")}</span>
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    className="inline-flex items-center gap-1 font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    {isCloudMode ? (
                      <Cloud className="w-3 h-3" />
                    ) : (
                      <KeyRound className="w-3 h-3" />
                    )}
                    <span>
                      {isCloudMode
                        ? tr(lang, "Account", "অ্যাকাউন্ট")
                        : tr(lang, "Credentials", "লগইন তথ্য")}
                    </span>
                  </button>
                </div>
                <div className="flex items-center justify-between text-[11px] pt-0.5">
                  <button
                    type="button"
                    onClick={() => setLicenseModalOpen(true)}
                    className="text-left text-zinc-500 dark:text-zinc-400 hover:text-teal-700 dark:hover:text-teal-400 transition-colors truncate"
                  >
                    {trialStatus.isLicensed
                      ? tr(
                          lang,
                          `Licensed · ${trialStatus.license?.plan.toUpperCase()}`,
                          `লাইসেন্সড · ${trialStatus.license?.plan.toUpperCase()}`,
                        )
                      : tr(
                          lang,
                          `${setupState.mode === "production" ? "Trial" : "Demo Evaluation"} · ${trialStatus.daysRemaining}d left`,
                          `${setupState.mode === "production" ? "ট্রায়াল" : "ডেমো মূল্যায়ন"} · ${trialStatus.daysRemaining} দিন বাকি`,
                        )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSetupWizardOpen(true)}
                    className="text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white whitespace-nowrap shrink-0"
                  >
                    {tr(lang, "Setup", "সেটআপ")}
                  </button>
                </div>
              </>
            )}
          </div>
        </aside>

        {/* Main Content Area (Independent Scroll Container) */}
        <div
          ref={mainScrollRef}
          className="flex-1 min-w-0 h-full overflow-y-auto flex flex-col"
        >
          {gmpQuotaExceeded && (
            <div className="sticky top-0 z-50 w-full px-4 py-2.5 bg-amber-50 dark:bg-amber-950/90 border-b border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-100 text-xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="truncate">
                  {tr(
                    lang,
                    "Google Maps demo quota exceeded — interactive maps are temporarily unavailable.",
                    "গুগল ম্যাপস ডেমো কোটা পূর্ণ হয়েছে — ইন্টার‍্যাক্টিভ ম্যাপ সাময়িকভাবে অনুপলব্ধ।",
                  )}{" "}
                  <a
                    href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline font-semibold"
                  >
                    {tr(lang, "Learn more", "বিস্তারিত জানুন")}
                  </a>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setGmpQuotaExceeded(false)}
                className="p-1 rounded hover:bg-amber-200/60 dark:hover:bg-amber-900/60 shrink-0"
                aria-label="Dismiss quota warning"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Top Bar (Strict 3-Zone Contract) */}
          <header className="counted-top-navbar sticky top-0 z-30 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xs border-b border-zinc-200 dark:border-zinc-800 px-4 lg:px-8 py-3 flex items-center justify-between gap-6 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                className="counted-navbar-action lg:hidden p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-2 text-sm truncate">
                {workspaceSettings.companyLogoDataUrl && (
                  <img
                    src={workspaceSettings.companyLogoDataUrl}
                    alt={workspaceSettings.companyName}
                    className="hidden sm:inline-block h-6 max-w-[96px] w-auto object-contain rounded-sm shrink-0"
                  />
                )}
                <span className="counted-navbar-company hidden sm:inline text-zinc-400 dark:text-zinc-500 font-medium whitespace-nowrap">
                  {workspaceSettings.companyName}
                </span>
                <span className="counted-navbar-sep hidden sm:inline text-zinc-300 dark:text-zinc-700">
                  /
                </span>
                <span className="counted-navbar-title font-display font-semibold text-zinc-950 dark:text-white truncate">
                  {t(lang, activeNavMeta.headerKey)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden sm:flex items-center justify-between gap-6 w-64 px-3.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-500 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-600 transition-colors"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span>{t(lang, "search_placeholder")}</span>
              </span>
              <kbd className="font-mono text-[10px] text-zinc-400 shrink-0">
                Ctrl K
              </kbd>
            </button>

            <div className="flex items-center gap-2 shrink-0" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search"
                className="counted-navbar-action sm:hidden p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300"
              >
                <Search className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() =>
                  handleUpdateWorkspaceSettings({
                    language: lang === "en" ? "bn" : "en",
                  })
                }
                title="Switch English / বাংলা"
                className="counted-navbar-action inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
              >
                <Languages className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                <span>{lang === "en" ? "বাংলা" : "EN"}</span>
              </button>

              <PWAInstallButton />

              <button
                type="button"
                onClick={() => setDarkMode((prev) => !prev)}
                aria-label="Toggle theme"
                className="counted-navbar-action p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
              >
                {darkMode ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>

              {/* Signed-In User + More Menu Toggle */}
              <div className="relative flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-2.5 pl-2 pr-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50/70 dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <img
                    src={activeOperatorProfile.avatarUrl}
                    alt={activeOperatorProfile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover border border-zinc-200 dark:border-zinc-700 shrink-0"
                  />
                  <div className="hidden md:block text-left leading-tight">
                    <div className="text-xs font-semibold text-zinc-950 dark:text-white">
                      {activeOperatorProfile.displayName}
                    </div>
                    <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
                      {activeOperatorProfile.designation}
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-zinc-500 transition-transform ${
                      userMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-full mt-2 w-64 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xl p-2 space-y-1 z-50"
                    >
                      <div className="px-2.5 py-2 border-b border-zinc-100 dark:border-zinc-800">
                        <div className="text-xs font-semibold text-zinc-950 dark:text-white">
                          {activeOperatorProfile.displayName}
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {activeOperatorProfile.designation} ·{" "}
                          {activeOperatorProfile.employeeCode}
                        </div>
                        <div className="text-[11px] font-mono text-teal-700 dark:text-teal-400 truncate mt-0.5">
                          {activeOperatorProfile.email}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("dashboard");
                          setUserMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        <LayoutDashboard className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                        <span>
                          {tr(lang, "Live Dashboard", "লাইভ ড্যাশবোর্ড")}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAdminSubSection("settings");
                          setActiveTab("alerts");
                          setUserMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        <Settings className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                        <span>
                          {tr(
                            lang,
                            "Settings & Shift Policies",
                            "সেটিংস ও শিফট নীতিমালা",
                          )}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAdminSubSection("access");
                          setActiveTab("alerts");
                          setUserMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                        <span>
                          {tr(
                            lang,
                            "Access Control (Permissions)",
                            "অ্যাক্সেস কন্ট্রোল (অনুমতি)",
                          )}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("clock");
                          setUserMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        <Clock className="w-3.5 h-3.5 text-zinc-500" />
                        <span>
                          {tr(
                            lang,
                            "Workstation Time Terminal",
                            "ওয়ার্কস্টেশন টাইম টার্মিনাল",
                          )}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAuthModalOpen(true);
                          setUserMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        {isCloudMode ? (
                          <Cloud className="w-3.5 h-3.5 text-teal-600" />
                        ) : (
                          <LogIn className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        )}
                        <span>
                          {tr(
                            lang,
                            "Demo Credentials & Cloud Sync",
                            "ডেমো তথ্য ও ক্লাউড সিঙ্ক",
                          )}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          setSetupWizardOpen(true);
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        <Database className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                        <span>
                          {tr(
                            lang,
                            "Company Setup Wizard",
                            "কোম্পানি সেটআপ উইজার্ড",
                          )}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          setLicenseModalOpen(true);
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                        <span>
                          {tr(
                            lang,
                            "License & Evaluation",
                            "লাইসেন্স ও মূল্যায়ন",
                          )}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          setShowIntroLoader(true);
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                        <span>
                          {tr(
                            lang,
                            "Replay Clock Intro",
                            "ঘড়ির ইন্ট্রো পুনরায় দেখুন",
                          )}
                        </span>
                      </button>

                      <div className="pt-1 border-t border-zinc-100 dark:border-zinc-800">
                        <button
                          type="button"
                          onClick={() => {
                            void handleSignOut();
                            setUserMenuOpen(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>
                            {isCloudMode
                              ? tr(
                                  lang,
                                  "Switch to Demo IT Admin",
                                  "ডেমো আইটি অ্যাডমিনে ফিরে যান",
                                )
                              : tr(
                                  lang,
                                  "Re-verify Demo Session",
                                  "ডেমো সেশন পুনরায় যাচাই",
                                )}
                          </span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </header>

          {/* Main Viewport */}
          <main className="flex-1 p-4 lg:p-8 max-w-[1440px] w-full mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeTab === "dashboard" && (
                  <ManagerDashboard
                    employees={employees}
                    attendanceLogs={attendanceLogs}
                    leaveRequests={leaveRequests}
                    offices={offices}
                    departmentOtBudgets={departmentOtBudgets}
                    payrollProfiles={payrollProfiles}
                    digestConfigs={digestConfigs}
                    companyName={workspaceSettings.companyName}
                    shift={activeShift}
                    isManagerOrAdmin={
                      isManagerOrAdmin ||
                      activeOperatorPermissions.includes("approve_requests")
                    }
                    canExport={activeOperatorPermissions.includes(
                      "export_payroll",
                    )}
                    savedFilters={savedFilters}
                    onSaveFilter={handleSaveDashboardFilter}
                    onDeleteFilter={handleDeleteDashboardFilter}
                    onApproveRejectLog={handleApproveRejectLog}
                    onBulkApproveLogs={handleBulkApproveLogs}
                    onDecideLeave={handleDecideLeave}
                    onSendExecutiveDigest={handleDispatchChannelNotification}
                    onInspectTimeline={(uid) => {
                      setSelectedTimelineUid(uid);
                      setActiveTab("timeline");
                    }}
                    onQuickNavigate={(tab) => setActiveTab(tab)}
                  />
                )}

                {activeTab === "clock" && (
                  <ClockInWorkspace
                    profile={activeOperatorProfile}
                    employees={employees}
                    offices={offices}
                    canSwitchOperator={isManagerOrAdmin}
                    onSwitchOperator={(uid) => setActiveOperatorId(uid)}
                    shift={activeShift}
                    todayRosterDay={todayOperatorRosterDay}
                    todayLog={todayOperatorLog}
                    myLogs={operatorLogs}
                    isOnline={isOnline}
                    offlineQueue={offlineQueue}
                    shiftHandoffs={shiftHandoffs}
                    projects={projects}
                    calendarMeetings={calendarMeetings}
                    onAddShiftHandoff={(note) => {
                      setShiftHandoffs((prev) => [note, ...prev]);
                      appendAuditLog(
                        "attendance",
                        "Recorded Shift Handoff Note",
                        `${note.fromShift} -> ${note.toShift}`,
                      );
                      showToastMessage("Shift handoff checklist recorded.");
                    }}
                    onImportCalendarMeetings={(meetings) => {
                      setCalendarMeetings((prev) => [...meetings, ...prev]);
                      showToastMessage(
                        `Imported ${meetings.length} calendar meeting block(s).`,
                      );
                    }}
                    onClockIn={(payload) =>
                      handleClockOnForProfile(activeOperatorProfile, payload)
                    }
                    onClockOut={(payload) =>
                      todayOperatorLog
                        ? handleClockOutForProfile(todayOperatorLog, payload)
                        : Promise.resolve()
                    }
                    onAutoCloseForgottenLog={handleAutoCloseForgottenLog}
                    onToggleBreak={handleToggleBreak}
                    onToggleAutoStart={handleToggleAutoStart}
                    onSyncOffline={handleSyncOffline}
                    onLogActivity={handleLogActivity}
                  />
                )}

                {activeTab === "roster" && (
                  <RosterPlannerView
                    employees={employees}
                    activeOperator={activeOperatorProfile}
                    isManagerOrAdmin={
                      isManagerOrAdmin ||
                      activeOperatorPermissions.includes("approve_requests")
                    }
                    canManageRoster={
                      isManagerOrAdmin ||
                      activeOperatorPermissions.includes("manage_roster")
                    }
                    shiftTemplates={shiftTemplates}
                    rosterPlans={rosterPlans}
                    rosterOverrides={rosterOverrides}
                    shiftSwaps={shiftSwaps}
                    activeMonthAnchor={activeMonthAnchor}
                    onAdvanceAnchorMonth={handleAdvanceAnchorMonth}
                    onCreateShiftTemplate={handleCreateShiftTemplate}
                    onDeleteShiftTemplate={handleDeleteShiftTemplate}
                    onSaveWeeklyRoster={handleSaveWeeklyRoster}
                    onDecideWeeklyRoster={handleDecideWeeklyRoster}
                    onRequestTempOverride={handleRequestTempOverride}
                    onDecideTempOverride={handleDecideTempOverride}
                    onCreateShiftSwap={(post) => {
                      setShiftSwaps((prev) => [post, ...prev]);
                      appendAuditLog(
                        "roster",
                        "Posted Peer Shift Swap",
                        `${post.requesterName} · ${post.date}`,
                      );
                      showToastMessage("Shift posted to Swap Marketplace.");
                    }}
                    onClaimShiftSwap={(swapId, claimer) => {
                      setShiftSwaps((prev) =>
                        prev.map((s) =>
                          s.id === swapId
                            ? {
                                ...s,
                                claimedByUid: claimer.uid,
                                claimedByName: claimer.displayName,
                                status: "pending-approval",
                              }
                            : s,
                        ),
                      );
                      showToastMessage(
                        `Claimed shift swap for ${claimer.displayName} — awaiting manager approval.`,
                      );
                    }}
                    onDecideShiftSwap={(swapId, decision) => {
                      const target = shiftSwaps.find((s) => s.id === swapId);
                      setShiftSwaps((prev) =>
                        prev.map((s) =>
                          s.id === swapId ? { ...s, status: decision } : s,
                        ),
                      );
                      if (target) {
                        appendAuditLog(
                          "roster",
                          `Shift Swap ${decision}`,
                          `${target.requesterName} <-> ${target.claimedByName || "Peer"}`,
                        );
                      }
                      showToastMessage(`Peer shift swap ${decision}.`);
                    }}
                  />
                )}

                {activeTab === "payroll" && (
                  <PayrollView
                    employees={employees}
                    attendanceLogs={attendanceLogs}
                    fieldClaims={fieldClaims}
                    expenseClaims={expenseClaims}
                    employeeLoans={employeeLoans}
                    payrollProfiles={payrollProfiles}
                    shift={activeShift}
                    companyName={workspaceSettings.companyName}
                    canManagePayroll={
                      isManagerOrAdmin ||
                      activeOperatorPermissions.includes("manage_payroll")
                    }
                    requireOtPreApproval={
                      workspaceSettings.requireOtPreApproval
                    }
                    adminLockEnabled={workspaceSettings.adminLockEnabled}
                    adminToken={adminToken}
                    lang={lang}
                    onAdminUnlocked={handleAdminUnlocked}
                    onAdminRelock={handleAdminRelock}
                    onUpdatePayrollConfig={handleUpdatePayrollConfig}
                    onAddLoan={(loan) => {
                      setEmployeeLoans((prev) => [loan, ...prev]);
                      appendAuditLog(
                        "payroll",
                        "Issued Staff Advance / Loan",
                        `${loan.userName} · ৳${loan.totalAmountBdt}`,
                      );
                      showToastMessage(`Recorded loan for ${loan.userName}.`);
                    }}
                    onAuditPayrollExport={(summary) =>
                      appendAuditLog(
                        "payroll",
                        "Exported Payroll / Payslip",
                        summary,
                      )
                    }
                  />
                )}

                {activeTab === "expenses" && (
                  <ExpensesView
                    profile={activeOperatorProfile}
                    claims={expenseClaims}
                    isManagerOrAdmin={
                      isManagerOrAdmin ||
                      activeOperatorPermissions.includes("approve_requests")
                    }
                    onSubmitExpense={(claim) => {
                      setExpenseClaims((prev) => [claim, ...prev]);
                      appendAuditLog(
                        "expenses",
                        "Submitted Expense Claim",
                        `${claim.title} · ৳${claim.amountBdt}`,
                      );
                      showToastMessage("Expense claim submitted.");
                    }}
                    onDecideExpense={(claimId, decision) => {
                      const target = expenseClaims.find(
                        (c) => c.id === claimId,
                      );
                      setExpenseClaims((prev) =>
                        prev.map((c) =>
                          c.id === claimId ? { ...c, status: decision } : c,
                        ),
                      );
                      if (target) {
                        appendAuditLog(
                          "expenses",
                          `Expense Claim ${decision}`,
                          `${target.userName} · ৳${target.amountBdt}`,
                        );
                      }
                      showToastMessage(`Expense claim ${decision}.`);
                    }}
                  />
                )}

                {activeTab === "projects" && (
                  <ProjectsTasksView
                    employees={employees}
                    projects={projects}
                    tasks={projectTasks}
                    activities={activities}
                    isManagerOrAdmin={
                      isManagerOrAdmin ||
                      activeOperatorPermissions.includes("manage_roster")
                    }
                    onAddProject={(proj) => {
                      setProjects((prev) => [proj, ...prev]);
                      appendAuditLog(
                        "projects",
                        "Created Work Project",
                        `${proj.code} · ${proj.name}`,
                      );
                      showToastMessage(`Project "${proj.name}" created.`);
                    }}
                    onAddTask={(task) => {
                      setProjectTasks((prev) => [task, ...prev]);
                      showToastMessage(`Task "${task.title}" added.`);
                    }}
                    onUpdateTaskStatus={(taskId, status) => {
                      setProjectTasks((prev) =>
                        prev.map((tk) =>
                          tk.id === taskId ? { ...tk, status } : tk,
                        ),
                      );
                    }}
                  />
                )}

                {activeTab === "kiosk" && (
                  <GeofenceAndKioskView
                    employees={employees}
                    offices={offices}
                    attendanceLogs={attendanceLogs}
                    fieldClaims={fieldClaims}
                    payrollProfiles={payrollProfiles}
                    shift={activeShift}
                    isManagerOrAdmin={
                      isManagerOrAdmin ||
                      activeOperatorPermissions.includes("approve_requests")
                    }
                    onDecideFieldClaim={handleDecideFieldClaim}
                    onQuickClockAction={handleQuickClockAction}
                    onImportBiometricLogs={(parsed) => {
                      const ids = new Set(parsed.map((p) => p.id));
                      setAttendanceLogs((prev) => [
                        ...(parsed as AttendanceLog[]),
                        ...prev.filter((l) => !ids.has(l.id)),
                      ]);
                      appendAuditLog(
                        "biometric",
                        "Imported ZKTeco Biometric Logs",
                        `${parsed.length} shift record(s)`,
                      );
                      showToastMessage(
                        `Imported ${parsed.length} ZKTeco biometric attendance log(s).`,
                      );
                    }}
                  />
                )}

                {activeTab === "employees" && (
                  <EmployeeDirectoryView
                    employees={employees}
                    offices={offices}
                    shifts={shifts}
                    attendanceLogs={attendanceLogs}
                    itAssets={itAssets}
                    employeeDocs={employeeDocs}
                    onboardingTasks={onboardingTasks}
                    activeOperatorId={activeOperatorProfile.uid}
                    todayKey={todayKey}
                    canManageEmployees={
                      isManagerOrAdmin ||
                      activeOperatorPermissions.includes("manage_employees")
                    }
                    onAddEmployee={handleAddEmployee}
                    onSwitchOperator={(uid) => {
                      setActiveOperatorId(uid);
                      setActiveTab("clock");
                    }}
                    onUpdateUserRole={handleUpdateUserRole}
                    onToggleEmployeeStatus={handleToggleEmployeeStatus}
                    onUpdateEmployeeDepartment={handleUpdateEmployeeDepartment}
                    onUpdateEmployeeManager={(uid, managerUid) => {
                      setEmployees((prev) =>
                        prev.map((e) =>
                          e.uid === uid ? { ...e, managerUid } : e,
                        ),
                      );
                      showToastMessage("Reporting manager updated.");
                    }}
                    onAddEmployeeDoc={(newDoc) => {
                      setEmployeeDocs((prev) => [newDoc, ...prev]);
                      appendAuditLog(
                        "employee",
                        "Added Employee Vault Document",
                        `${newDoc.docType} (${newDoc.docNumber})`,
                      );
                      showToastMessage(
                        `${newDoc.docType} stored in Document Vault.`,
                      );
                    }}
                    onToggleChecklistSignOff={(checklistId, field) => {
                      setOnboardingTasks((prev) =>
                        prev.map((chk) =>
                          chk.id === checklistId
                            ? { ...chk, [field]: !chk[field] }
                            : chk,
                        ),
                      );
                    }}
                    onQuickClockAction={handleQuickClockAction}
                  />
                )}

                {activeTab === "leaves" && (
                  <LeaveAndHolidaysView
                    profile={activeOperatorProfile}
                    companyName={workspaceSettings.companyName}
                    isManagerOrAdmin={
                      isManagerOrAdmin ||
                      activeOperatorPermissions.includes("approve_requests")
                    }
                    leaveRequests={leaveRequests}
                    attendanceLogs={attendanceLogs}
                    holidays={holidays}
                    compOffClaims={compOffClaims}
                    payrollConfig={payrollProfiles[activeOperatorProfile.uid]}
                    onSubmitLeave={handleSubmitLeave}
                    onDecideLeave={handleDecideLeave}
                    onDecideAttendance={handleApproveRejectLog}
                    onSubmitCompOff={(claim) => {
                      const entry: CompOffClaim = {
                        ...claim,
                        id: `comp_${Date.now()}`,
                        status: isManagerOrAdmin ? "approved" : "pending",
                      };
                      setCompOffClaims((prev) => [entry, ...prev]);
                      showToastMessage("Compensatory off claim submitted.");
                    }}
                    onDecideCompOff={(claimId, decision) => {
                      const target = compOffClaims.find(
                        (c) => c.id === claimId,
                      );
                      setCompOffClaims((prev) =>
                        prev.map((c) =>
                          c.id === claimId ? { ...c, status: decision } : c,
                        ),
                      );
                      if (decision === "approved" && target) {
                        setEmployees((prev) =>
                          prev.map((e) =>
                            e.uid === target.userId
                              ? {
                                  ...e,
                                  leaveBalances: {
                                    ...e.leaveBalances,
                                    compensatory:
                                      e.leaveBalances.compensatory +
                                      target.days,
                                  },
                                }
                              : e,
                          ),
                        );
                      }
                      showToastMessage(`Comp-off claim ${decision}.`);
                    }}
                  />
                )}

                {activeTab === "performance" && (
                  <PerformanceView
                    employees={employees}
                    reviews={reviews}
                    payrollProfiles={payrollProfiles}
                    reviewerName={activeOperatorProfile.displayName}
                    isManagerOrAdmin={
                      isManagerOrAdmin ||
                      activeOperatorPermissions.includes("manage_employees")
                    }
                    onCreateReview={(rev) => {
                      setReviews((prev) => [rev, ...prev]);
                      appendAuditLog(
                        "hr",
                        "Created Performance Review",
                        `${rev.employeeName} (${rev.reviewCycle})`,
                      );
                      showToastMessage(
                        `Performance review saved for ${rev.employeeName}.`,
                      );
                    }}
                    onApplyIncrementToPayroll={handleApplyIncrementToPayroll}
                  />
                )}

                {activeTab === "recruitment" && (
                  <RecruitmentView
                    offices={offices}
                    postings={jobPostings}
                    candidates={candidates}
                    canManageRecruitment={
                      isManagerOrAdmin ||
                      activeOperatorPermissions.includes("manage_employees")
                    }
                    onAddPosting={(job) => {
                      setJobPostings((prev) => [job, ...prev]);
                      appendAuditLog(
                        "recruitment",
                        "Opened Job Requisition",
                        job.title,
                      );
                      showToastMessage(`Job opening "${job.title}" published.`);
                    }}
                    onAddCandidate={(cand) => {
                      setCandidates((prev) => [cand, ...prev]);
                      showToastMessage(
                        `Added ${cand.fullName} to candidate pipeline.`,
                      );
                    }}
                    onUpdateCandidateStage={(candId, stage) => {
                      setCandidates((prev) =>
                        prev.map((c) =>
                          c.id === candId ? { ...c, stage } : c,
                        ),
                      );
                    }}
                    onHireCandidateToEmployee={handleHireCandidateToEmployee}
                  />
                )}

                {activeTab === "assets" && (
                  <ITAssetsView
                    employees={employees}
                    assets={itAssets}
                    canManageAssets={
                      isAdmin ||
                      isManagerOrAdmin ||
                      activeOperatorPermissions.includes("manage_employees")
                    }
                    onAddAsset={(asset) => {
                      setItAssets((prev) => [asset, ...prev]);
                      appendAuditLog(
                        "assets",
                        "Issued IT Equipment",
                        `${asset.modelName} (${asset.serialNumber})`,
                      );
                      showToastMessage(`Assigned ${asset.modelName}.`);
                    }}
                    onToggleAssetReturn={(assetId) => {
                      const target = itAssets.find((a) => a.id === assetId);
                      setItAssets((prev) =>
                        prev.map((a) =>
                          a.id === assetId
                            ? {
                                ...a,
                                status:
                                  a.status === "assigned"
                                    ? "returned"
                                    : "assigned",
                              }
                            : a,
                        ),
                      );
                      if (target) {
                        appendAuditLog(
                          "assets",
                          target.status === "assigned"
                            ? "Cleared Returned Asset"
                            : "Re-Assigned Asset",
                          target.serialNumber,
                        );
                      }
                    }}
                  />
                )}

                {activeTab === "announcements" && (
                  <AnnouncementsView
                    profile={activeOperatorProfile}
                    employees={employees}
                    announcements={announcements}
                    isManagerOrAdmin={
                      isManagerOrAdmin ||
                      activeOperatorPermissions.includes("manage_policies")
                    }
                    onPublishAnnouncement={(ann) => {
                      setAnnouncements((prev) => [ann, ...prev]);
                      appendAuditLog(
                        "hr",
                        "Published Policy / Announcement",
                        ann.title,
                      );
                      showToastMessage("Announcement broadcast to workspace.");
                    }}
                    onAcknowledgeAnnouncement={(annId) => {
                      setAnnouncements((prev) =>
                        prev.map((a) =>
                          a.id === annId &&
                          !a.acknowledgedBy.includes(activeOperatorProfile.uid)
                            ? {
                                ...a,
                                acknowledgedBy: [
                                  ...a.acknowledgedBy,
                                  activeOperatorProfile.uid,
                                ],
                              }
                            : a,
                        ),
                      );
                      showToastMessage("Policy acknowledgment recorded.");
                    }}
                  />
                )}

                {activeTab === "helpdesk" && (
                  <HelpdeskView
                    profile={activeOperatorProfile}
                    tickets={hrTickets}
                    isManagerOrAdmin={
                      isManagerOrAdmin ||
                      activeOperatorPermissions.includes("approve_requests")
                    }
                    onCreateTicket={(tkt) => {
                      setHrTickets((prev) => [tkt, ...prev]);
                      appendAuditLog(
                        "helpdesk",
                        "Created Helpdesk Ticket",
                        tkt.subject,
                      );
                      showToastMessage(`Ticket ${tkt.id} submitted.`);
                    }}
                    onUpdateTicketStatus={(
                      ticketId,
                      status,
                      resolutionNote,
                    ) => {
                      setHrTickets((prev) =>
                        prev.map((tkt) =>
                          tkt.id === ticketId
                            ? { ...tkt, status, resolutionNote }
                            : tkt,
                        ),
                      );
                      appendAuditLog(
                        "helpdesk",
                        `Marked Ticket ${status}`,
                        ticketId,
                      );
                      showToastMessage(`Ticket updated to ${status}.`);
                    }}
                  />
                )}

                {activeTab === "timeline" && (
                  <ActivityTimelineView
                    employees={employees}
                    activities={activities}
                    attendanceLogs={attendanceLogs}
                    appRules={appRules}
                    projects={projects}
                    selectedEmployeeId={
                      selectedTimelineUid || activeOperatorProfile.uid
                    }
                    onSelectEmployee={setSelectedTimelineUid}
                    isManagerOrAdmin={isManagerOrAdmin}
                    onFlagSuspicious={handleFlagSuspicious}
                    onApproveLog={(id) =>
                      handleApproveRejectLog(id, "approved")
                    }
                    onAddAppRule={(rule) => {
                      setAppRules((prev) => [rule, ...prev]);
                      showToastMessage(`App rule added for "${rule.pattern}".`);
                    }}
                    onDeleteAppRule={(ruleId) => {
                      setAppRules((prev) =>
                        prev.filter((r) => r.id !== ruleId),
                      );
                    }}
                    onAssignActivityProject={(actId, projectId) => {
                      setActivities((prev) =>
                        prev.map((a) =>
                          a.id === actId ? { ...a, projectId } : a,
                        ),
                      );
                      showToastMessage("Work block tagged to project.");
                    }}
                  />
                )}

                {activeTab === "alerts" && (
                  <AlertsAndAdminView
                    profile={activeOperatorProfile}
                    isAdmin={
                      isAdmin ||
                      activeOperatorPermissions.includes("manage_access")
                    }
                    isManagerOrAdmin={isManagerOrAdmin}
                    employees={employees}
                    offices={offices}
                    alerts={alerts}
                    shift={activeShift}
                    accessControlMap={accessControlMap}
                    workspaceSettings={workspaceSettings}
                    notificationChannels={notificationChannels}
                    departmentOtBudgets={departmentOtBudgets}
                    deliveryLogs={deliveryLogs}
                    auditLogs={auditLogs}
                    shiftsConfiguredCount={shiftTemplates.length}
                    rostersConfiguredCount={rosterPlans.length}
                    focusSection={adminSubSection}
                    onUpdateAlertStatus={handleUpdateAlertStatus}
                    onTriggerTestAlert={handleTriggerTestAlert}
                    onUpdateUserRole={handleUpdateUserRole}
                    onToggleUserPermission={handleToggleUserPermission}
                    onResetUserPermissions={handleResetUserPermissions}
                    onUpdateShiftPolicy={handleUpdateShiftPolicy}
                    onUpdateWorkspaceSettings={handleUpdateWorkspaceSettings}
                    onSaveOffices={(next) => {
                      setOffices(next);
                      appendAuditLog(
                        "policy",
                        "Updated Office Branches & Geofences",
                        `${next.length} site(s)`,
                      );
                      showToastMessage(
                        "Office branches & GPS geofences saved.",
                      );
                    }}
                    onUpdateNotificationChannels={(patch) => {
                      setNotificationChannels((prev) => ({
                        ...prev,
                        ...patch,
                      }));
                    }}
                    onUpdateDeptOtBudgets={(next) => {
                      setDepartmentOtBudgets(next);
                      appendAuditLog(
                        "policy",
                        "Updated Department OT Caps",
                        `${next.length} department(s)`,
                      );
                      showToastMessage("Department OT budgets updated.");
                    }}
                    onDispatchChannelTest={handleDispatchChannelNotification}
                    trialStatus={trialStatus}
                    setupMode={setupState.mode}
                    forceTrialExpiredPreview={forceTrialExpiredPreview}
                    onOpenSetupWizard={() => setSetupWizardOpen(true)}
                    onOpenLicenseModal={() => setLicenseModalOpen(true)}
                    onToggleExpiredPreview={() =>
                      setForceTrialExpiredPreview((prev) => !prev)
                    }
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>

          <footer className="px-4 lg:px-8 py-4 border-t border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500 dark:text-zinc-400 flex flex-wrap items-center justify-between gap-2 max-w-[1440px] w-full mx-auto">
            <span>Counted — {t(lang, "app_tagline")}</span>
            <span className="font-medium text-zinc-700 dark:text-zinc-300">
              {t(lang, "powered_by")}
            </span>
          </footer>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-zinc-950/60 lg:hidden flex"
              onClick={() => setMobileMenuOpen(false)}
            >
              <motion.div
                initial={{ x: -260 }}
                animate={{ x: 0 }}
                exit={{ x: -260 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="w-64 bg-white dark:bg-zinc-900 h-full p-5 flex flex-col justify-between border-r border-zinc-200 dark:border-zinc-800"
              >
                <div className="flex-1 min-h-0 overflow-y-auto space-y-4">
                  <div className="flex items-center justify-between">
                    <CountedLogo
                      size={32}
                      showWordmark={true}
                      subtitle={t(lang, "app_tagline")}
                    />
                    <button
                      type="button"
                      onClick={() => setMobileMenuOpen(false)}
                      className="p-1.5 rounded-md text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <nav className="space-y-3">
                    {navGroups.map((group) => (
                      <div key={group.groupKey} className="space-y-0.5">
                        <div className="px-3 pt-1 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                          {t(lang, group.groupKey)}
                        </div>
                        {group.items.map((item) => {
                          const Icon = item.icon;
                          const active = activeTab === item.id;
                          return (
                            <button
                              type="button"
                              key={item.id}
                              onClick={() => {
                                setActiveTab(item.id);
                                setMobileMenuOpen(false);
                              }}
                              className={`group w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium whitespace-nowrap ${
                                active
                                  ? "bg-teal-700 dark:bg-teal-600 text-white"
                                  : "text-zinc-600 dark:text-zinc-300"
                              }`}
                            >
                              <MotionIcon active={active}>
                                <Icon className="w-4 h-4 shrink-0" />
                              </MotionIcon>
                              <span>{t(lang, item.labelKey)}</span>
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </nav>
                </div>
                <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 shrink-0">
                  <span>{t(lang, "powered_by")}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setAuthModalOpen(true);
                    }}
                    className="text-teal-700 dark:text-teal-400 font-medium whitespace-nowrap"
                  >
                    {isCloudMode
                      ? tr(lang, "Account", "অ্যাকাউন্ট")
                      : tr(lang, "Credentials", "লগইন তথ্য")}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Global Search Modal */}
        <GlobalSearchModal
          isOpen={searchOpen}
          onClose={() => setSearchOpen(false)}
          employees={employees}
          attendanceLogs={attendanceLogs}
          leaveRequests={leaveRequests}
          holidays={holidays}
          projects={projects}
          itAssets={itAssets}
          hrTickets={hrTickets}
          announcements={announcements}
          candidates={candidates}
          onNavigate={(tab, uid) => {
            setActiveTab(tab === "manager" ? "dashboard" : (tab as TabId));
            if (uid) setSelectedTimelineUid(uid);
          }}
        />

        {/* Optional Login / Sign Up / Demo Credentials Modal */}
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onGoogleSignIn={handleSignIn}
          onDemoSignIn={handleDemoSignIn}
          isSignedIn={isCloudMode}
          isDemoSignedIn={demoSignedIn}
          userName={activeOperatorProfile.displayName}
          userDesignation={activeOperatorProfile.designation}
          userEmail={
            isCloudMode ? firebaseUser?.email : activeOperatorProfile.email
          }
          onSignOut={handleSignOut}
          authError={authError}
        />

        {/* Offline Banner */}
        <OfflineStatusBanner queuedCount={offlineQueue.length} />

        {/* Action Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="fixed bottom-4 right-4 z-50 rounded-lg bg-zinc-900 dark:bg-teal-700 text-white px-4 py-2.5 text-xs font-medium shadow-lg"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Global Go To Top Button (outside transform ancestor so fixed stays pinned to viewport) */}
      <ScrollToTopButton
        scrollContainerRef={mainScrollRef}
        resetTrigger={activeTab}
        threshold={16}
        offsetForToast={!!toast}
      />

      {/* First-Run Setup Wizard (Clean Company vs Demo Mode) */}
      <FirstRunWizardModal
        isOpen={setupWizardOpen}
        canDismiss={setupState.mode !== "unset"}
        onClose={() => setSetupWizardOpen(false)}
        onSelectDemoMode={handleSelectDemoMode}
        onLaunchCleanCompany={handleLaunchCleanCompany}
        onChangeLanguage={(nextLang) =>
          handleUpdateWorkspaceSettings({ language: nextLang })
        }
      />

      {/* Commercial License & 14-Day Demo Trial Gate */}
      <LicenseGateModal
        isOpen={
          licenseModalOpen ||
          (!showIntroLoader && !setupWizardOpen && trialStatus.isExpired)
        }
        trialStatus={trialStatus}
        onClose={() => setLicenseModalOpen(false)}
        onActivated={(record) => {
          setLicenseRecord(record);
          saveStoredLicense(record);
          setForceTrialExpiredPreview(false);
          setLicenseModalOpen(false);
          appendAuditLog(
            "policy",
            "Activated Commercial License",
            `${record.companyName} (${record.plan})`,
          );
          showToastMessage(
            `License activated for ${record.companyName} (${record.plan.toUpperCase()}).`,
          );
        }}
        onDeactivateLicense={() => {
          setLicenseRecord(null);
          saveStoredLicense(null);
          showToastMessage("License removed — returned to evaluation mode.");
        }}
        onExitExpiredPreview={
          forceTrialExpiredPreview
            ? () => setForceTrialExpiredPreview(false)
            : undefined
        }
      />
    </LanguageProvider>
  );
}
