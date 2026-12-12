export type UserRole = "admin" | "manager" | "employee";

export type LanguageCode = "en" | "bn";

export type PermissionKey =
  | "view_dashboard"
  | "clock_terminal"
  | "manage_roster"
  | "manage_payroll"
  | "manage_employees"
  | "approve_requests"
  | "export_payroll"
  | "view_monitoring"
  | "manage_access"
  | "manage_policies";

export interface LeaveBalances {
  casual: number;
  sick: number;
  earned: number;
  maternity: number;
  paternity: number;
  compensatory: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  department: string;
  designation: string;
  employeeCode: string;
  officeLocation: string;
  shiftId: string;
  avatarUrl: string;
  leaveBalances: LeaveBalances;
  desktopAutoStart: boolean;
  status: "active" | "inactive";
  managerUid?: string;
  probationEndDate?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OfficeBranch {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  active: boolean;
}

export interface ShiftPolicy {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  graceMinutes: number;
  breakMinutes: number;
  overtimeMultiplier: number;
  latePenaltyThreshold: number;
  workDays: string[];
  officeLat: number;
  officeLng: number;
  geofenceRadiusMeters: number;
  requireOvertimePreApproval?: boolean;
  updatedAt?: unknown;
}

export type WeekdayKey = "Sun" | "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat";

export interface ShiftTemplate {
  id: string;
  name: string;
  code: string;
  departmentTag: string;
  startTime: string;
  endTime: string;
  graceMinutes: number;
  breakMinutes: number;
  overtimeMultiplier: number;
  colorTone: "teal" | "amber" | "indigo" | "rose" | "zinc";
}

export type WeeklyPattern = Record<WeekdayKey, string | "OFF">;

export interface WeeklyRosterPlan {
  id: string;
  targetType: "employee" | "department";
  targetId: string;
  targetLabel: string;
  department: string;
  weeklyPattern: WeeklyPattern;
  startMonth: string; // YYYY-MM
  horizonAnchorMonth: string; // YYYY-MM (expands through +2 months automatically)
  createdBy: string;
  createdByRole: UserRole;
  approvalStatus: ApprovalStatus;
  approvedBy?: string;
  notes?: string;
  updatedAtIso: string;
}

export interface RosterOverrideRequest {
  id: string;
  userId: string;
  userName: string;
  department: string;
  date: string; // YYYY-MM-DD
  originalShiftId: string | "OFF";
  requestedShiftId: string | "OFF";
  reason: string;
  isTemporary: true;
  approvalStatus: ApprovalStatus;
  reviewedBy?: string;
  createdAtIso: string;
}

export interface ShiftSwapPost {
  id: string;
  requesterId: string;
  requesterName: string;
  department: string;
  date: string;
  offeredShiftId: string;
  wantedShiftId: string;
  claimedByUid?: string;
  claimedByName?: string;
  reason: string;
  status: "open" | "pending-approval" | "approved" | "rejected";
}

export interface ResolvedRosterDay {
  date: string;
  weekday: WeekdayKey;
  shiftId: string | "OFF";
  shiftTemplate: ShiftTemplate | null;
  source:
    | "temporary-override"
    | "employee-roster"
    | "department-roster"
    | "default-shift";
  isTemporary: boolean;
  planStatus: ApprovalStatus;
  pendingOverride?: RosterOverrideRequest | null;
}

export interface PayrollConfig {
  baseSalaryBdt: number;
  festivalBonusPct: number;
  conveyanceAllowanceBdt: number;
  kioskPin: string;
  bankName?: string;
  bankAccountNumber?: string;
  mfsProvider?: "bKash" | "Nagad" | "None";
  mfsNumber?: string;
  pfEmployeePct?: number;
  pfEmployerPct?: number;
  tinNumber?: string;
  investmentRebateBdt?: number;
}

export interface EmployeeLoan {
  id: string;
  userId: string;
  userName: string;
  title: string;
  totalAmountBdt: number;
  monthlyInstallmentBdt: number;
  remainingBdt: number;
  status: "active" | "settled";
  createdDate: string;
}

export interface DepartmentOtBudget {
  department: string;
  monthlyBudgetBdt: number;
}

export interface ITAsset {
  id: string;
  userId: string;
  userName?: string;
  assetType: "laptop" | "sim" | "monitor" | "rfid" | "license" | "other";
  serialNumber: string;
  modelName: string;
  assignedDate: string;
  condition?: "Good" | "Fair" | "Needs Service";
  status: "assigned" | "returned";
}

export interface EmployeeDocument {
  id: string;
  userId: string;
  docType: "NID" | "TIN" | "Appointment Letter" | "Contract" | "Passport";
  docNumber: string;
  issueDate: string;
  expiryDate: string;
  fileName: string;
}

export interface OnboardingChecklist {
  id: string;
  userId: string;
  userName: string;
  kind: "onboarding" | "offboarding";
  hrCleared: boolean;
  financeCleared: boolean;
  itCleared: boolean;
  notes: string;
  updatedDate: string;
}

export interface ShiftHandoffNote {
  id: string;
  date: string;
  fromUserId: string;
  fromUserName: string;
  fromShift: string;
  toShift: string;
  checklistSummary: string;
  handoverPending: string;
  createdAtIso: string;
}

export interface CalendarMeetingBlock {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  source: "ics" | "manual";
}

export interface FieldVisitClaim {
  id: string;
  logId: string;
  userId: string;
  userName: string;
  department: string;
  date: string;
  clientName: string;
  siteAddress: string;
  conveyanceBdt: number;
  notes: string;
  status: ApprovalStatus;
}

export interface ExpenseClaim {
  id: string;
  userId: string;
  userName: string;
  department: string;
  date: string;
  category: "travel" | "meal" | "utility" | "equipment";
  title: string;
  amountBdt: number;
  distanceKm?: number;
  receiptName?: string;
  receiptDataUrl?: string;
  notes: string;
  status: ApprovalStatus;
}

export interface WorkProject {
  id: string;
  code: string;
  name: string;
  clientName: string;
  department: string;
  budgetBdt: number;
  hourlyRateBdt: number;
  allocatedHours: number;
  status: "active" | "completed";
}

export interface ProjectTask {
  id: string;
  projectId: string;
  title: string;
  assigneeId: string;
  assigneeName: string;
  dueDate: string;
  loggedMinutes: number;
  status: "todo" | "in-progress" | "done";
}

export interface CompanyAnnouncement {
  id: string;
  title: string;
  category: "policy" | "hr-circular" | "holiday" | "it-notice";
  body: string;
  publishedBy: string;
  publishedDate: string;
  requireAck: boolean;
  acknowledgedBy: string[];
}

export interface PerformanceReview {
  id: string;
  employeeId: string;
  employeeName: string;
  reviewerName: string;
  reviewCycle: "3-Month Probation" | "6-Month Probation" | "Annual KPI";
  kpiScore: number;
  ratingLabel: "Exceeds Expectations" | "Meets Expectations" | "Needs Coaching";
  strengths: string;
  recommendedIncrementPct: number;
  status: "draft" | "completed" | "applied";
  reviewDate: string;
}

export interface HrTicket {
  id: string;
  requesterId: string;
  requesterName: string;
  department: string;
  category:
    | "attendance-dispute"
    | "payroll-query"
    | "it-support"
    | "asset-repair";
  priority: "low" | "medium" | "high";
  subject: string;
  description: string;
  status: "open" | "in-progress" | "resolved";
  slaDueDate: string;
  resolutionNote?: string;
  createdAtIso: string;
}

export interface JobPosting {
  id: string;
  title: string;
  department: string;
  officeLocation: string;
  salaryRangeBdt: string;
  openings: number;
  status: "open" | "closed";
}

export interface JobCandidate {
  id: string;
  jobId: string;
  jobTitle: string;
  fullName: string;
  email: string;
  phone: string;
  expectedSalaryBdt: number;
  stage: "applied" | "interview" | "offer" | "hired" | "rejected";
  interviewDate?: string;
  notes: string;
}

export interface AppProductivityRule {
  id: string;
  pattern: string;
  department: string; // 'ALL' or department name
  category: ActivityCategory;
}

export interface ScheduledDigestConfig {
  id: string;
  name: string;
  cadence: "daily" | "weekly";
  channel: "slack" | "email" | "whatsapp";
  recipient: string;
  enabled: boolean;
  lastSentIso?: string;
}

export interface DeliveryLogEntry {
  id: string;
  channel: "email" | "slack" | "whatsapp";
  recipient: string;
  subject: string;
  status: "sent" | "queued";
  timestampIso: string;
}

export interface AuditLogEntry {
  id: string;
  timestampIso: string;
  actorName: string;
  actorRole: UserRole;
  category:
    | "roster"
    | "payroll"
    | "access"
    | "employee"
    | "attendance"
    | "policy"
    | "custody"
    | "biometric"
    | "assets"
    | "expenses"
    | "projects"
    | "hr"
    | "helpdesk"
    | "recruitment";
  action: string;
  targetLabel: string;
}

export interface NotificationChannelConfig {
  smtpEnabled: boolean;
  smtpHost: string;
  slackWebhookUrl: string;
  whatsappEnabled: boolean;
  alertOnTardiness: boolean;
  alertOnRosterApproval: boolean;
  alertOnForgottenClockOut: boolean;
}

export interface SavedDashboardFilter {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  personId: string;
  department: string;
  status: "all" | "active" | "late" | "pending";
}

export interface Holiday {
  id: string;
  title: string;
  date: string;
  country: string;
  category: "government" | "religious" | "company";
  isPaid: boolean;
  description: string;
}

export type AttendanceSource =
  | "web"
  | "mobile"
  | "desktop"
  | "offline-sync"
  | "biometric";
export type AttendanceStatus =
  | "active"
  | "on-break"
  | "idle"
  | "completed"
  | "punch-requested";
export type ApprovalStatus = "pending" | "approved" | "rejected";

export interface AttendanceLog {
  id: string;
  userId: string;
  userName: string;
  department: string;
  date: string;
  clockInIso: string;
  clockOutIso: string;
  source: AttendanceSource;
  lat: number;
  lng: number;
  locationLabel: string;
  withinGeofence: boolean;
  distanceMeters: number;
  status: AttendanceStatus;
  approvalStatus: ApprovalStatus;
  isLate: boolean;
  lateMinutes: number;
  overtimeMinutes: number;
  overtimeApproved?: boolean;
  breakMinutes: number;
  activeMinutes: number;
  idleMinutes: number;
  notes: string;
  selfieProofUrl?: string;
  integrityHash: string;
  syncedOffline: boolean;
  reviewedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type LeaveType =
  | "casual"
  | "sick"
  | "earned"
  | "maternity"
  | "paternity"
  | "compensatory"
  | "punch-correction";

export interface LeaveRequest {
  id: string;
  userId: string;
  userName: string;
  department: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  daysCount: number;
  reason: string;
  medicalCertName?: string;
  medicalCertSummary?: string;
  status: ApprovalStatus;
  reviewerId: string;
  reviewerNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CompOffClaim {
  id: string;
  userId: string;
  userName: string;
  holidayDate: string;
  reason: string;
  days: number;
  status: ApprovalStatus;
}

export type ActivityCategory =
  | "productive"
  | "communication"
  | "neutral"
  | "idle"
  | "break"
  | "unproductive";

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  date: string;
  startTime: string;
  endTime: string;
  appName: string;
  windowTitle: string;
  category: ActivityCategory;
  durationMinutes: number;
  screenshotUrl: string;
  flaggedSuspicious: boolean;
  projectId?: string;
  createdAt?: unknown;
}

export type AlertType =
  | "repeated-tardiness"
  | "prolonged-inactivity"
  | "suspicious-activity"
  | "low-hours"
  | "geofence-mismatch";

export interface AlertRecord {
  id: string;
  userId: string;
  userName: string;
  recipientEmail: string;
  alertType: AlertType;
  severity: "warning" | "critical";
  subject: string;
  message: string;
  emailDispatched: boolean;
  status: "unread" | "acknowledged" | "resolved";
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OfflineQueueItem {
  queueId: string;
  collection: "attendanceLogs" | "activityLogs";
  action: "create" | "update";
  docId: string;
  payload: Record<string, unknown>;
  queuedAt: string;
}

export interface WorkspaceSettings {
  companyName: string;
  companyLogoDataUrl?: string;
  accentColor?: string;
  navbarColor?: string;
  defaultHolidayCountry: string;
  idleAlertMinutes: number;
  lowHoursThreshold: number;
  enforceGeofence: boolean;
  autoEmailTardiness: boolean;
  requireOtPreApproval?: boolean;
  adminLockEnabled?: boolean;
  language?: LanguageCode;
}

export interface DesktopUpdaterStatus {
  state:
    | "dev"
    | "checking"
    | "available"
    | "downloading"
    | "downloaded"
    | "up-to-date"
    | "error";
  version?: string;
  percent?: number;
  message?: string;
}

export interface CountedDesktopBridge {
  isElectron: boolean;
  platform: string;
  getAppVersion: () => Promise<string>;
  checkForUpdates: () => Promise<{
    ok: boolean;
    state: string;
    version?: string;
    message?: string;
  }>;
  installUpdate: () => Promise<boolean>;
  onTrayAction: (
    callback: (action: "clock-in" | "clock-out") => void,
  ) => () => void;
  onOsIdleUpdate: (
    callback: (payload: { idleSeconds: number; locked?: boolean }) => void,
  ) => () => void;
  onUpdateStatus: (
    callback: (status: DesktopUpdaterStatus) => void,
  ) => () => void;
}

declare global {
  interface Window {
    countedDesktop?: CountedDesktopBridge;
  }
}
