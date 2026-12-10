import type {
  ActivityLog,
  AlertRecord,
  AppProductivityRule,
  AttendanceLog,
  AuditLogEntry,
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
  LeaveBalances,
  LeaveRequest,
  NotificationChannelConfig,
  OfficeBranch,
  OnboardingChecklist,
  PayrollConfig,
  PerformanceReview,
  PermissionKey,
  ProjectTask,
  ResolvedRosterDay,
  RosterOverrideRequest,
  SavedDashboardFilter,
  ScheduledDigestConfig,
  ShiftHandoffNote,
  ShiftPolicy,
  ShiftSwapPost,
  ShiftTemplate,
  UserProfile,
  UserRole,
  WeekdayKey,
  WeeklyPattern,
  WeeklyRosterPlan,
  WorkProject,
  WorkspaceSettings,
} from '../types';

export const BOOTSTRAP_ADMIN_EMAIL = 'octesybd@gmail.com';

export const DEMO_CREDENTIALS = {
  displayName: 'Mustaquim Ahmad',
  designation: 'IT Admin',
  email: 'mustaquim.ahmad@octesy.com',
  passcode: 'Octesy@2026',
  employeeCode: 'OCT-IT-001',
};

export const DEFAULT_WORKSPACE_SETTINGS: WorkspaceSettings = {
  companyName: 'Octesy Bangladesh Ltd.',
  defaultHolidayCountry: 'BD',
  idleAlertMinutes: 20,
  lowHoursThreshold: 6,
  enforceGeofence: true,
  autoEmailTardiness: true,
  requireOtPreApproval: true,
  adminLockEnabled: false,
  language: 'en',
};

export const DEPARTMENTS_LIST = [
  'IT & Infrastructure',
  'Engineering',
  'People & HR',
  'Operations',
  'Finance & Accounts',
  'Product & Design',
  'Sales & Growth',
  'Executive & Admin',
] as const;

export const DESIGNATIONS_BY_DEPT: Record<string, string[]> = {
  'IT & Infrastructure': [
    'IT Admin',
    'Systems & Network Engineer',
    'Security & Compliance Analyst',
    'IT Support Specialist',
  ],
  Engineering: [
    'Engineering Lead',
    'Senior Software Engineer',
    'Software Engineer',
    'QA Automation Engineer',
  ],
  'People & HR': [
    'HR Operations Lead',
    'People & Culture Specialist',
    'Talent Acquisition Partner',
  ],
  Operations: [
    'Operations Manager',
    'Field Operations Specialist',
    'Logistics Coordinator',
  ],
  'Finance & Accounts': [
    'Payroll & Finance Lead',
    'Senior Accountant',
    'Accounts Executive',
  ],
  'Product & Design': [
    'Product Manager',
    'Senior UI/UX Designer',
    'Design Systems Lead',
  ],
  'Sales & Growth': [
    'Business Development Lead',
    'Account Executive',
    'Growth Strategist',
  ],
  'Executive & Admin': [
    'Operations Director',
    'Office Administrator',
    'Executive Coordinator',
  ],
};

export const PERMISSION_CATALOG: {
  key: PermissionKey;
  label: string;
  description: string;
}[] = [
  {
    key: 'view_dashboard',
    label: 'Live Dashboard',
    description: 'View live team presence, analytics & day reports',
  },
  {
    key: 'clock_terminal',
    label: 'Time Clock Terminal',
    description: 'Use desktop/mobile Clock ON & Clock OUT workstation',
  },
  {
    key: 'manage_roster',
    label: 'Monthly & 3M Roster',
    description: 'Create named shifts, weekly rosters & approve temporary swaps',
  },
  {
    key: 'manage_payroll',
    label: 'BDT Payroll & Payslips',
    description: 'Configure salaries, OT/late deductions & issue PDF payslips',
  },
  {
    key: 'manage_employees',
    label: 'Employees & Depts',
    description: 'Create employees, assign departments & toggle Active/Inactive',
  },
  {
    key: 'approve_requests',
    label: 'Approvals Queue',
    description: 'Approve or reject timesheets, leaves & punch requests',
  },
  {
    key: 'export_payroll',
    label: 'PDF & Excel Exports',
    description: 'Export filtered attendance & payroll reports',
  },
  {
    key: 'view_monitoring',
    label: 'Timelines & Captures',
    description: 'Inspect app usage, screenshots & bottleneck alerts',
  },
  {
    key: 'manage_access',
    label: 'Access Control',
    description: 'Assign RBAC roles & per-feature user permissions',
  },
  {
    key: 'manage_policies',
    label: 'Settings & Policies',
    description: 'Configure shifts, geofences, overtime & tardiness emails',
  },
];

export const DEFAULT_ROLE_PERMISSIONS: Record<UserRole, PermissionKey[]> = {
  admin: [
    'view_dashboard',
    'clock_terminal',
    'manage_roster',
    'manage_payroll',
    'manage_employees',
    'approve_requests',
    'export_payroll',
    'view_monitoring',
    'manage_access',
    'manage_policies',
  ],
  manager: [
    'view_dashboard',
    'clock_terminal',
    'manage_roster',
    'manage_payroll',
    'manage_employees',
    'approve_requests',
    'export_payroll',
    'view_monitoring',
  ],
  employee: ['clock_terminal', 'view_monitoring'],
};

export const DEFAULT_LEAVE_BALANCES: LeaveBalances = {
  casual: 10,
  sick: 14,
  earned: 18,
  maternity: 112,
  paternity: 7,
  compensatory: 2,
};

export const BD_OFFICES = [
  {
    id: 'dhaka_gulshan_hq',
    name: 'Dhaka Gulshan-2 HQ',
    address: 'Road 71, Gulshan-2, Dhaka 1212',
    lat: 23.7937,
    lng: 90.4066,
  },
  {
    id: 'dhaka_motijheel',
    name: 'Dhaka Motijheel Hub',
    address: 'Dilkusha C/A, Motijheel, Dhaka 1000',
    lat: 23.7272,
    lng: 90.4184,
  },
  {
    id: 'chattogram_agrabad',
    name: 'Chattogram Agrabad Center',
    address: 'Sheikh Mujib Road, Agrabad, Chattogram 4100',
    lat: 22.3237,
    lng: 91.8124,
  },
  {
    id: 'sylhet_zindabazar',
    name: 'Sylhet Regional Desk',
    address: 'Zindabazar, Sylhet 3100',
    lat: 24.8949,
    lng: 91.8687,
  },
];

export const DEFAULT_OFFICES: OfficeBranch[] = BD_OFFICES.map((o, i) => ({
  ...o,
  radiusMeters: i === 2 ? 600 : 500,
  active: true,
}));

export const DEFAULT_SHIFTS: ShiftPolicy[] = [
  {
    id: 'dhaka_hq_regular',
    name: 'Dhaka Corporate Day (Sun-Thu)',
    startTime: '09:00',
    endTime: '18:00',
    graceMinutes: 15,
    breakMinutes: 60,
    overtimeMultiplier: 1.5,
    latePenaltyThreshold: 3,
    workDays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'],
    officeLat: 23.7937,
    officeLng: 90.4066,
    geofenceRadiusMeters: 500,
  },
  {
    id: 'chattogram_ops',
    name: 'Chattogram Operations Shift',
    startTime: '08:30',
    endTime: '17:30',
    graceMinutes: 10,
    breakMinutes: 60,
    overtimeMultiplier: 2.0,
    latePenaltyThreshold: 3,
    workDays: ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'],
    officeLat: 22.3237,
    officeLng: 91.8124,
    geofenceRadiusMeters: 600,
  },
  {
    id: 'hybrid_engineering',
    name: 'Hybrid Engineering Flex',
    startTime: '10:00',
    endTime: '19:00',
    graceMinutes: 20,
    breakMinutes: 60,
    overtimeMultiplier: 1.5,
    latePenaltyThreshold: 4,
    workDays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'],
    officeLat: 23.7937,
    officeLng: 90.4066,
    geofenceRadiusMeters: 15000,
  },
];

export const BANGLADESH_HOLIDAYS_2026: Holiday[] = [
  {
    id: 'bd_2026_02_21',
    title: 'Shaheed Day & International Mother Language Day',
    date: '2026-02-21',
    country: 'BD',
    category: 'government',
    isPaid: true,
    description: 'National public holiday honoring language martyrs of 1952.',
  },
  {
    id: 'bd_2026_03_17',
    title: 'Shab-e-Barat (Observed)',
    date: '2026-03-04',
    country: 'BD',
    category: 'religious',
    isPaid: true,
    description: 'Gazetted religious holiday subject to lunar sighting.',
  },
  {
    id: 'bd_2026_03_26',
    title: 'Independence & National Day',
    date: '2026-03-26',
    country: 'BD',
    category: 'government',
    isPaid: true,
    description: 'Annual commemoration of Bangladesh Independence Declaration.',
  },
  {
    id: 'bd_2026_03_20',
    title: 'Eid-ul-Fitr (3-Day Gazette)',
    date: '2026-03-21',
    country: 'BD',
    category: 'religious',
    isPaid: true,
    description: 'Festival marking the end of Ramadan (subject to moon sighting).',
  },
  {
    id: 'bd_2026_04_14',
    title: 'Pohela Boishakh (Bengali New Year)',
    date: '2026-04-14',
    country: 'BD',
    category: 'government',
    isPaid: true,
    description: 'First day of the Bengali calendar 1433.',
  },
  {
    id: 'bd_2026_05_01',
    title: 'May Day (International Workers Day)',
    date: '2026-05-01',
    country: 'BD',
    category: 'government',
    isPaid: true,
    description: 'Mandatory paid holiday under Bangladesh Labor Act.',
  },
  {
    id: 'bd_2026_05_27',
    title: 'Eid-ul-Azha (3-Day Gazette)',
    date: '2026-05-28',
    country: 'BD',
    category: 'religious',
    isPaid: true,
    description: 'Major religious holiday observed nationwide.',
  },
  {
    id: 'bd_2026_08_05',
    title: 'July Mass Uprising Day',
    date: '2026-08-05',
    country: 'BD',
    category: 'government',
    isPaid: true,
    description: 'National public holiday in Bangladesh.',
  },
  {
    id: 'bd_2026_10_21',
    title: 'Durga Puja (Bijoya Dashami)',
    date: '2026-10-20',
    country: 'BD',
    category: 'religious',
    isPaid: true,
    description: 'Gazetted public holiday for Bijoya Dashami.',
  },
  {
    id: 'bd_2026_12_16',
    title: 'Victory Day (Bijoy Dibosh)',
    date: '2026-12-16',
    country: 'BD',
    category: 'government',
    isPaid: true,
    description: 'Commemoration of the 1971 Liberation War victory.',
  },
  {
    id: 'bd_2026_12_25',
    title: 'Christmas Day',
    date: '2026-12-25',
    country: 'BD',
    category: 'religious',
    isPaid: true,
    description: 'Gazetted public holiday across Bangladesh.',
  },
];

export const COUNTRY_HOLIDAY_OPTIONS = [
  { code: 'BD', label: 'Bangladesh (Gazette 2026)' },
  { code: 'AE', label: 'United Arab Emirates' },
  { code: 'IN', label: 'India (Central Gazette)' },
  { code: 'UK', label: 'United Kingdom (Bank Holidays)' },
  { code: 'US', label: 'United States (Federal)' },
] as const;

export const EXTRA_COUNTRY_HOLIDAYS_2026: Holiday[] = [
  {
    id: 'ae_2026_01_01',
    title: 'New Year Day (UAE)',
    date: '2026-01-01',
    country: 'AE',
    category: 'government',
    isPaid: true,
    description: 'Official UAE public holiday.',
  },
  {
    id: 'ae_2026_12_02',
    title: 'UAE National Day',
    date: '2026-12-02',
    country: 'AE',
    category: 'government',
    isPaid: true,
    description: 'Commemoration of the UAE union.',
  },
  {
    id: 'in_2026_01_26',
    title: 'Republic Day (India)',
    date: '2026-01-26',
    country: 'IN',
    category: 'government',
    isPaid: true,
    description: 'Gazetted national holiday in India.',
  },
  {
    id: 'in_2026_08_15',
    title: 'Independence Day (India)',
    date: '2026-08-15',
    country: 'IN',
    category: 'government',
    isPaid: true,
    description: 'National public holiday across India.',
  },
  {
    id: 'uk_2026_05_25',
    title: 'Spring Bank Holiday (UK)',
    date: '2026-05-25',
    country: 'UK',
    category: 'government',
    isPaid: true,
    description: 'Official UK bank holiday.',
  },
  {
    id: 'uk_2026_12_25',
    title: 'Christmas Day (UK)',
    date: '2026-12-25',
    country: 'UK',
    category: 'government',
    isPaid: true,
    description: 'UK statutory bank holiday.',
  },
  {
    id: 'us_2026_07_04',
    title: 'Independence Day (US)',
    date: '2026-07-04',
    country: 'US',
    category: 'government',
    isPaid: true,
    description: 'US federal holiday.',
  },
  {
    id: 'us_2026_11_26',
    title: 'Thanksgiving Day (US)',
    date: '2026-11-26',
    country: 'US',
    category: 'government',
    isPaid: true,
    description: 'US federal holiday.',
  },
];

export function getBangladeshDateKey(date: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

export function getPreviousDateKey(daysAgo: number): string {
  const d = new Date(Date.now() - daysAgo * 86400000);
  return getBangladeshDateKey(d);
}

export function getBangladeshTimeString(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

export function getBangladeshMinutesSinceMidnight(date: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  return hour * 60 + minute;
}

export function parseShiftTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function formatMinutesAsHours(mins: number): string {
  const safe = Math.max(0, Math.round(mins));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

export const DEMO_ADMIN_PROFILE: UserProfile = {
  uid: 'demo_admin_octesy',
  displayName: 'Mustaquim Ahmad',
  email: 'mustaquim.ahmad@octesy.com',
  role: 'admin',
  department: 'IT & Infrastructure',
  designation: 'IT Admin',
  employeeCode: 'OCT-IT-001',
  officeLocation: 'Dhaka Gulshan-2 HQ',
  shiftId: 'dhaka_hq_regular',
  avatarUrl: '/src/assets/images/avatar_tanvir_1796834162374.jpg',
  leaveBalances: { ...DEFAULT_LEAVE_BALANCES },
  desktopAutoStart: true,
  status: 'active',
};

export function createSeedEmployees(): UserProfile[] {
  return [
    DEMO_ADMIN_PROFILE,
    {
      uid: 'emp_tanvir_01',
      displayName: 'Tanvir Ahmed',
      email: 'tanvir.ahmed@octesy.com',
      role: 'employee',
      department: 'Engineering',
      designation: 'Senior Software Engineer',
      employeeCode: 'BD-ENG-104',
      officeLocation: 'Dhaka Gulshan-2 HQ',
      shiftId: 'dhaka_hq_regular',
      avatarUrl: '/src/assets/images/avatar_tanvir_1796834162374.jpg',
      leaveBalances: { casual: 8, sick: 12, earned: 15, maternity: 0, paternity: 7, compensatory: 2 },
      desktopAutoStart: true,
      status: 'active',
    },
    {
      uid: 'emp_nusrat_02',
      displayName: 'Nusrat Jahan',
      email: 'nusrat.jahan@octesy.com',
      role: 'manager',
      department: 'People & HR',
      designation: 'HR Operations Lead',
      employeeCode: 'BD-HR-018',
      officeLocation: 'Dhaka Gulshan-2 HQ',
      shiftId: 'dhaka_hq_regular',
      avatarUrl: '/src/assets/images/avatar_nusrat_1796834163628.jpg',
      leaveBalances: { casual: 9, sick: 14, earned: 17, maternity: 112, paternity: 0, compensatory: 3 },
      desktopAutoStart: true,
      status: 'active',
    },
    {
      uid: 'emp_rafiq_03',
      displayName: 'Rafiqul Islam',
      email: 'rafiq.islam@octesy.com',
      role: 'employee',
      department: 'Operations',
      designation: 'Field Operations Specialist',
      employeeCode: 'BD-OPS-209',
      officeLocation: 'Chattogram Agrabad Center',
      shiftId: 'chattogram_ops',
      avatarUrl: '/src/assets/images/avatar_rafiq_1796834163583.jpg',
      leaveBalances: { casual: 6, sick: 10, earned: 14, maternity: 0, paternity: 7, compensatory: 1 },
      desktopAutoStart: false,
      status: 'active',
    },
    {
      uid: 'emp_sadia_04',
      displayName: 'Sadia Afrin',
      email: 'sadia.afrin@octesy.com',
      role: 'employee',
      department: 'Finance & Accounts',
      designation: 'Payroll & Finance Lead',
      employeeCode: 'BD-FIN-042',
      officeLocation: 'Dhaka Motijheel Hub',
      shiftId: 'dhaka_hq_regular',
      avatarUrl: '/src/assets/images/avatar_nusrat_1796834163628.jpg',
      leaveBalances: { casual: 10, sick: 14, earned: 18, maternity: 112, paternity: 0, compensatory: 2 },
      desktopAutoStart: true,
      status: 'active',
    },
  ];
}

export function createSeedAttendance(todayKey: string): Omit<AttendanceLog, 'createdAt' | 'updatedAt'>[] {
  const d1 = getPreviousDateKey(1);
  const d2 = getPreviousDateKey(2);
  const d3 = getPreviousDateKey(3);
  const d4 = getPreviousDateKey(4);
  const d5 = getPreviousDateKey(5);

  return [
    {
      id: `att_${todayKey}_tanvir`,
      userId: 'emp_tanvir_01',
      userName: 'Tanvir Ahmed',
      department: 'Engineering',
      date: todayKey,
      clockInIso: `${todayKey}T09:04:00+06:00`,
      clockOutIso: '',
      source: 'desktop',
      lat: 23.7941,
      lng: 90.4069,
      locationLabel: 'Dhaka Gulshan-2 HQ (Geofence Verified)',
      withinGeofence: true,
      distanceMeters: 54,
      status: 'active',
      approvalStatus: 'pending',
      isLate: false,
      lateMinutes: 0,
      overtimeMinutes: 0,
      breakMinutes: 45,
      activeMinutes: 392,
      idleMinutes: 14,
      notes: 'Auto-started on Windows workstation boot.',
      integrityHash: 'sha256_9a82b1c4f019e22d',
      syncedOffline: false,
      reviewedBy: '',
    },
    {
      id: `att_${todayKey}_nusrat`,
      userId: 'emp_nusrat_02',
      userName: 'Nusrat Jahan',
      department: 'People & HR',
      date: todayKey,
      clockInIso: `${todayKey}T08:56:00+06:00`,
      clockOutIso: '',
      source: 'web',
      lat: 23.7935,
      lng: 90.4064,
      locationLabel: 'Dhaka Gulshan-2 HQ (Geofence Verified)',
      withinGeofence: true,
      distanceMeters: 29,
      status: 'on-break',
      approvalStatus: 'approved',
      isLate: false,
      lateMinutes: 0,
      overtimeMinutes: 0,
      breakMinutes: 60,
      activeMinutes: 410,
      idleMinutes: 8,
      notes: 'Lunch & Zuhr prayer break logged automatically.',
      integrityHash: 'sha256_4f77d0a3b92c118e',
      syncedOffline: false,
      reviewedBy: 'system',
    },
    {
      id: `att_${todayKey}_rafiq`,
      userId: 'emp_rafiq_03',
      userName: 'Rafiqul Islam',
      department: 'Operations',
      date: todayKey,
      clockInIso: `${todayKey}T09:12:00+06:00`,
      clockOutIso: `${todayKey}T18:45:00+06:00`,
      source: 'mobile',
      lat: 22.3289,
      lng: 91.8191,
      locationLabel: 'Agrabad Access Rd, Chattogram (Field)',
      withinGeofence: false,
      distanceMeters: 910,
      status: 'completed',
      approvalStatus: 'pending',
      isLate: true,
      lateMinutes: 32,
      overtimeMinutes: 75,
      breakMinutes: 60,
      activeMinutes: 475,
      idleMinutes: 38,
      notes: 'Port clearance site check-in via mobile.',
      integrityHash: 'sha256_7d33e201f84a662b',
      syncedOffline: true,
      reviewedBy: '',
    },
    {
      id: `att_${todayKey}_sadia`,
      userId: 'emp_sadia_04',
      userName: 'Sadia Afrin',
      department: 'Finance & Accounts',
      date: todayKey,
      clockInIso: `${todayKey}T09:24:00+06:00`,
      clockOutIso: '',
      source: 'desktop',
      lat: 23.7274,
      lng: 90.4182,
      locationLabel: 'Dhaka Motijheel Hub (Geofence Verified)',
      withinGeofence: true,
      distanceMeters: 42,
      status: 'active',
      approvalStatus: 'pending',
      isLate: true,
      lateMinutes: 9,
      overtimeMinutes: 0,
      breakMinutes: 30,
      activeMinutes: 340,
      idleMinutes: 12,
      notes: 'Monthly payroll sheet reconciliation.',
      integrityHash: 'sha256_5c91f48e1a2b9031',
      syncedOffline: false,
      reviewedBy: '',
    },
    {
      id: `att_${d1}_tanvir`,
      userId: 'emp_tanvir_01',
      userName: 'Tanvir Ahmed',
      department: 'Engineering',
      date: d1,
      clockInIso: `${d1}T09:01:00+06:00`,
      clockOutIso: `${d1}T18:35:00+06:00`,
      source: 'desktop',
      lat: 23.7939,
      lng: 90.4067,
      locationLabel: 'Dhaka Gulshan-2 HQ (Geofence Verified)',
      withinGeofence: true,
      distanceMeters: 31,
      status: 'completed',
      approvalStatus: 'approved',
      isLate: false,
      lateMinutes: 0,
      overtimeMinutes: 35,
      breakMinutes: 60,
      activeMinutes: 485,
      idleMinutes: 19,
      notes: 'Completed shift with 35m overtime.',
      integrityHash: 'sha256_2b19d884a10f4c7e',
      syncedOffline: false,
      reviewedBy: 'demo_admin_octesy',
    },
    {
      id: `att_${d1}_nusrat`,
      userId: 'emp_nusrat_02',
      userName: 'Nusrat Jahan',
      department: 'People & HR',
      date: d1,
      clockInIso: `${d1}T08:58:00+06:00`,
      clockOutIso: `${d1}T18:05:00+06:00`,
      source: 'web',
      lat: 23.7937,
      lng: 90.4066,
      locationLabel: 'Dhaka Gulshan-2 HQ (Geofence Verified)',
      withinGeofence: true,
      distanceMeters: 22,
      status: 'completed',
      approvalStatus: 'approved',
      isLate: false,
      lateMinutes: 0,
      overtimeMinutes: 5,
      breakMinutes: 60,
      activeMinutes: 470,
      idleMinutes: 12,
      notes: 'Payroll review & onboarding.',
      integrityHash: 'sha256_3e8a10bc8821d402',
      syncedOffline: false,
      reviewedBy: 'demo_admin_octesy',
    },
    {
      id: `att_${d1}_sadia`,
      userId: 'emp_sadia_04',
      userName: 'Sadia Afrin',
      department: 'Finance & Accounts',
      date: d1,
      clockInIso: `${d1}T09:10:00+06:00`,
      clockOutIso: `${d1}T18:20:00+06:00`,
      source: 'desktop',
      lat: 23.7272,
      lng: 90.4184,
      locationLabel: 'Dhaka Motijheel Hub (Geofence Verified)',
      withinGeofence: true,
      distanceMeters: 18,
      status: 'completed',
      approvalStatus: 'approved',
      isLate: false,
      lateMinutes: 0,
      overtimeMinutes: 20,
      breakMinutes: 55,
      activeMinutes: 460,
      idleMinutes: 15,
      notes: 'Tax compliance filing.',
      integrityHash: 'sha256_6a149e0f23b1c012',
      syncedOffline: false,
      reviewedBy: 'demo_admin_octesy',
    },
    {
      id: `att_${d2}_tanvir`,
      userId: 'emp_tanvir_01',
      userName: 'Tanvir Ahmed',
      department: 'Engineering',
      date: d2,
      clockInIso: `${d2}T09:22:00+06:00`,
      clockOutIso: `${d2}T18:50:00+06:00`,
      source: 'desktop',
      lat: 23.7937,
      lng: 90.4066,
      locationLabel: 'Dhaka Gulshan-2 HQ (Geofence Verified)',
      withinGeofence: true,
      distanceMeters: 44,
      status: 'completed',
      approvalStatus: 'approved',
      isLate: true,
      lateMinutes: 7,
      overtimeMinutes: 50,
      breakMinutes: 60,
      activeMinutes: 465,
      idleMinutes: 22,
      notes: 'API release deployment.',
      integrityHash: 'sha256_810dc324a0e77101',
      syncedOffline: false,
      reviewedBy: 'demo_admin_octesy',
    },
    {
      id: `att_${d2}_rafiq`,
      userId: 'emp_rafiq_03',
      userName: 'Rafiqul Islam',
      department: 'Operations',
      date: d2,
      clockInIso: `${d2}T08:48:00+06:00`,
      clockOutIso: `${d2}T18:10:00+06:00`,
      source: 'mobile',
      lat: 22.3237,
      lng: 91.8124,
      locationLabel: 'Chattogram Agrabad Center (Geofence Verified)',
      withinGeofence: true,
      distanceMeters: 75,
      status: 'completed',
      approvalStatus: 'approved',
      isLate: true,
      lateMinutes: 8,
      overtimeMinutes: 40,
      breakMinutes: 60,
      activeMinutes: 455,
      idleMinutes: 25,
      notes: 'Warehouse audit.',
      integrityHash: 'sha256_1b42c9910de8a340',
      syncedOffline: false,
      reviewedBy: 'demo_admin_octesy',
    },
    {
      id: `att_${d3}_tanvir`,
      userId: 'emp_tanvir_01',
      userName: 'Tanvir Ahmed',
      department: 'Engineering',
      date: d3,
      clockInIso: `${d3}T08:55:00+06:00`,
      clockOutIso: `${d3}T18:15:00+06:00`,
      source: 'desktop',
      lat: 23.7937,
      lng: 90.4066,
      locationLabel: 'Dhaka Gulshan-2 HQ (Geofence Verified)',
      withinGeofence: true,
      distanceMeters: 28,
      status: 'completed',
      approvalStatus: 'approved',
      isLate: false,
      lateMinutes: 0,
      overtimeMinutes: 15,
      breakMinutes: 60,
      activeMinutes: 480,
      idleMinutes: 10,
      notes: 'Core attendance sync module.',
      integrityHash: 'sha256_99f21a83c02b1190',
      syncedOffline: false,
      reviewedBy: 'demo_admin_octesy',
    },
    {
      id: `att_${d3}_nusrat`,
      userId: 'emp_nusrat_02',
      userName: 'Nusrat Jahan',
      department: 'People & HR',
      date: d3,
      clockInIso: `${d3}T09:02:00+06:00`,
      clockOutIso: `${d3}T18:00:00+06:00`,
      source: 'web',
      lat: 23.7937,
      lng: 90.4066,
      locationLabel: 'Dhaka Gulshan-2 HQ (Geofence Verified)',
      withinGeofence: true,
      distanceMeters: 30,
      status: 'completed',
      approvalStatus: 'approved',
      isLate: false,
      lateMinutes: 0,
      overtimeMinutes: 0,
      breakMinutes: 60,
      activeMinutes: 465,
      idleMinutes: 14,
      notes: 'Leave policy updates.',
      integrityHash: 'sha256_52e0c874a110d22f',
      syncedOffline: false,
      reviewedBy: 'demo_admin_octesy',
    },
    {
      id: `att_${d4}_sadia`,
      userId: 'emp_sadia_04',
      userName: 'Sadia Afrin',
      department: 'Finance & Accounts',
      date: d4,
      clockInIso: `${d4}T08:59:00+06:00`,
      clockOutIso: `${d4}T18:40:00+06:00`,
      source: 'desktop',
      lat: 23.7272,
      lng: 90.4184,
      locationLabel: 'Dhaka Motijheel Hub (Geofence Verified)',
      withinGeofence: true,
      distanceMeters: 20,
      status: 'completed',
      approvalStatus: 'approved',
      isLate: false,
      lateMinutes: 0,
      overtimeMinutes: 40,
      breakMinutes: 60,
      activeMinutes: 495,
      idleMinutes: 10,
      notes: 'Quarter-end reconciliation.',
      integrityHash: 'sha256_721be90a44c3f810',
      syncedOffline: false,
      reviewedBy: 'demo_admin_octesy',
    },
    {
      id: `att_${d5}_tanvir`,
      userId: 'emp_tanvir_01',
      userName: 'Tanvir Ahmed',
      department: 'Engineering',
      date: d5,
      clockInIso: `${d5}T09:05:00+06:00`,
      clockOutIso: `${d5}T18:00:00+06:00`,
      source: 'desktop',
      lat: 23.7937,
      lng: 90.4066,
      locationLabel: 'Dhaka Gulshan-2 HQ (Geofence Verified)',
      withinGeofence: true,
      distanceMeters: 35,
      status: 'completed',
      approvalStatus: 'approved',
      isLate: false,
      lateMinutes: 0,
      overtimeMinutes: 0,
      breakMinutes: 60,
      activeMinutes: 460,
      idleMinutes: 15,
      notes: 'Sprint planning & code reviews.',
      integrityHash: 'sha256_a19f4402be883c10',
      syncedOffline: false,
      reviewedBy: 'demo_admin_octesy',
    },
  ];
}

export function createSeedLeaveRequests(todayKey: string): Omit<LeaveRequest, 'createdAt' | 'updatedAt'>[] {
  return [
    {
      id: 'leave_tanvir_001',
      userId: 'emp_tanvir_01',
      userName: 'Tanvir Ahmed',
      department: 'Engineering',
      leaveType: 'casual',
      startDate: todayKey,
      endDate: todayKey,
      daysCount: 1,
      reason: 'Personal family medical appointment in Uttara.',
      status: 'pending',
      reviewerId: '',
      reviewerNote: '',
    },
    {
      id: 'leave_rafiq_002',
      userId: 'emp_rafiq_03',
      userName: 'Rafiqul Islam',
      department: 'Operations',
      leaveType: 'punch-correction',
      startDate: todayKey,
      endDate: todayKey,
      daysCount: 0.5,
      reason: 'Chattogram traffic delay near Karnaphuli tunnel; mobile GPS synced offline.',
      status: 'pending',
      reviewerId: '',
      reviewerNote: '',
    },
  ];
}

export function createSeedActivities(todayKey: string): Omit<ActivityLog, 'createdAt'>[] {
  return [
    {
      id: `act_${todayKey}_1`,
      userId: 'emp_tanvir_01',
      userName: 'Tanvir Ahmed',
      date: todayKey,
      startTime: '09:05',
      endTime: '11:30',
      appName: 'VS Code',
      windowTitle: 'payroll-engine.ts — counted-core',
      category: 'productive',
      durationMinutes: 145,
      screenshotUrl: '/src/assets/images/workstation_code_screen_1796834160831.jpg',
      flaggedSuspicious: false,
    },
    {
      id: `act_${todayKey}_2`,
      userId: 'emp_tanvir_01',
      userName: 'Tanvir Ahmed',
      date: todayKey,
      startTime: '11:30',
      endTime: '13:00',
      appName: 'Figma Desktop',
      windowTitle: 'Attendance Timeline UI — Octesy Design System',
      category: 'productive',
      durationMinutes: 90,
      screenshotUrl: '/src/assets/images/workstation_design_screen_1796834164425.jpg',
      flaggedSuspicious: false,
    },
    {
      id: `act_${todayKey}_3`,
      userId: 'emp_tanvir_01',
      userName: 'Tanvir Ahmed',
      date: todayKey,
      startTime: '13:00',
      endTime: '14:00',
      appName: 'Scheduled Meal & Prayer Break',
      windowTitle: 'Auto-logged labor compliance break',
      category: 'break',
      durationMinutes: 60,
      screenshotUrl: '',
      flaggedSuspicious: false,
    },
    {
      id: `act_${todayKey}_4`,
      userId: 'emp_nusrat_02',
      userName: 'Nusrat Jahan',
      date: todayKey,
      startTime: '09:10',
      endTime: '11:15',
      appName: 'Slack & Google Meet',
      windowTitle: 'Dhaka HR Onboarding & Payroll Sync',
      category: 'communication',
      durationMinutes: 125,
      screenshotUrl: '',
      flaggedSuspicious: false,
    },
    {
      id: `act_${todayKey}_5`,
      userId: 'emp_rafiq_03',
      userName: 'Rafiqul Islam',
      date: todayKey,
      startTime: '14:15',
      endTime: '14:53',
      appName: 'System Idle',
      windowTitle: 'No keyboard/mouse input for 38 minutes',
      category: 'idle',
      durationMinutes: 38,
      screenshotUrl: '',
      flaggedSuspicious: true,
    },
    {
      id: `act_${todayKey}_6`,
      userId: 'emp_rafiq_03',
      userName: 'Rafiqul Islam',
      date: todayKey,
      startTime: '15:05',
      endTime: '15:47',
      appName: 'Chrome (youtube.com)',
      windowTitle: 'Non-work video streaming during shift hours',
      category: 'unproductive',
      durationMinutes: 42,
      screenshotUrl: '',
      flaggedSuspicious: true,
    },
  ];
}

export function createSeedAlerts(): Omit<AlertRecord, 'createdAt' | 'updatedAt'>[] {
  return [
    {
      id: 'alert_tardiness_rafiq',
      userId: 'emp_rafiq_03',
      userName: 'Rafiqul Islam',
      recipientEmail: 'rafiq.islam@octesy.com',
      alertType: 'repeated-tardiness',
      severity: 'critical',
      subject: 'Automated Tardiness Notice: 3rd Late Arrival This Month',
      message: 'Rafiqul Islam clocked in 32 minutes after shift start (08:30 BST). Threshold of 3 late arrivals reached; 0.5-day penalty review queued.',
      emailDispatched: true,
      status: 'unread',
    },
    {
      id: 'alert_inactivity_rafiq',
      userId: 'emp_rafiq_03',
      userName: 'Rafiqul Islam',
      recipientEmail: 'nusrat.jahan@octesy.com',
      alertType: 'prolonged-inactivity',
      severity: 'warning',
      subject: 'Prolonged Inactivity Detected (38m Continuous Idle)',
      message: 'Workstation reported zero input activity between 14:15 and 14:53 BST outside scheduled meal break window.',
      emailDispatched: true,
      status: 'unread',
    },
  ];
}

// --- Monthly & Rolling 3-Month Shift Roster Engine ---

export const WEEKDAYS_BD: WeekdayKey[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const DEFAULT_SHIFT_TEMPLATES: ShiftTemplate[] = [
  {
    id: 'shift_it_morning',
    name: 'IT - Morning',
    code: 'IT-MORN',
    departmentTag: 'IT & Infrastructure',
    startTime: '08:00',
    endTime: '17:00',
    graceMinutes: 15,
    breakMinutes: 60,
    overtimeMultiplier: 1.5,
    colorTone: 'teal',
  },
  {
    id: 'shift_admin_evening',
    name: 'Admin - Evening',
    code: 'ADM-EVE',
    departmentTag: 'Executive & Admin',
    startTime: '14:00',
    endTime: '22:00',
    graceMinutes: 15,
    breakMinutes: 60,
    overtimeMultiplier: 1.75,
    colorTone: 'amber',
  },
  {
    id: 'shift_corporate_day',
    name: 'Corporate Standard',
    code: 'CORP-DAY',
    departmentTag: 'All Departments',
    startTime: '09:00',
    endTime: '18:00',
    graceMinutes: 15,
    breakMinutes: 60,
    overtimeMultiplier: 1.5,
    colorTone: 'indigo',
  },
  {
    id: 'shift_ops_field',
    name: 'Operations - Field Day',
    code: 'OPS-FLD',
    departmentTag: 'Operations',
    startTime: '08:30',
    endTime: '17:30',
    graceMinutes: 10,
    breakMinutes: 60,
    overtimeMultiplier: 2.0,
    colorTone: 'teal',
  },
  {
    id: 'shift_it_night',
    name: 'IT - Night Support',
    code: 'IT-NGT',
    departmentTag: 'IT & Infrastructure',
    startTime: '22:00',
    endTime: '06:00',
    graceMinutes: 15,
    breakMinutes: 45,
    overtimeMultiplier: 2.0,
    colorTone: 'rose',
  },
];

export function addMonths(ym: string, offset: number): string {
  const [yStr, mStr] = ym.split('-');
  const y = Number(yStr) || 2026;
  const m = Number(mStr) || 1;
  const d = new Date(Date.UTC(y, m - 1 + offset, 1));
  const outYear = d.getUTCFullYear();
  const outMonth = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${outYear}-${outMonth}`;
}

export function formatMonthLabel(ym: string): string {
  const [yStr, mStr] = ym.split('-');
  const y = Number(yStr) || 2026;
  const m = Number(mStr) || 1;
  const d = new Date(Date.UTC(y, m - 1, 1));
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export function getMonthHorizon(anchorYm: string): string[] {
  return [addMonths(anchorYm, 0), addMonths(anchorYm, 1), addMonths(anchorYm, 2)];
}

export function getEffectiveAnchorMonth(planStartMonth: string, currentActiveMonth: string): string {
  return currentActiveMonth >= planStartMonth ? currentActiveMonth : planStartMonth;
}

export function getMonthDates(ym: string): string[] {
  const [yStr, mStr] = ym.split('-');
  const y = Number(yStr) || 2026;
  const m = Number(mStr) || 1;
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const list: string[] = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    list.push(`${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
  }
  return list;
}

export function getWeekdayForDate(dateKey: string): WeekdayKey {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
  return WEEKDAYS_BD[dt.getUTCDay()];
}

export function makeDefaultWeeklyPattern(workShiftId: string, includeSaturday = false): WeeklyPattern {
  return {
    Sun: workShiftId,
    Mon: workShiftId,
    Tue: workShiftId,
    Wed: workShiftId,
    Thu: workShiftId,
    Fri: 'OFF',
    Sat: includeSaturday ? workShiftId : 'OFF',
  };
}

export function resolveEmployeeRosterForDate(params: {
  employee: UserProfile;
  dateKey: string;
  activeMonthAnchor: string;
  shiftTemplates: ShiftTemplate[];
  rosterPlans: WeeklyRosterPlan[];
  overrides: RosterOverrideRequest[];
}): ResolvedRosterDay {
  const { employee, dateKey, activeMonthAnchor, shiftTemplates, rosterPlans, overrides } = params;
  const weekday = getWeekdayForDate(dateKey);
  const dateMonth = dateKey.slice(0, 7);

  // 1. Check approved single-day Temporary override first (strictly single date; never affects next month)
  const approvedOverride = overrides.find(
    (o) =>
      o.userId === employee.uid &&
      o.date === dateKey &&
      o.approvalStatus === 'approved',
  );
  const pendingOverride =
    overrides.find(
      (o) =>
        o.userId === employee.uid &&
        o.date === dateKey &&
        o.approvalStatus === 'pending',
    ) || null;

  if (approvedOverride) {
    const tpl =
      approvedOverride.requestedShiftId === 'OFF'
        ? null
        : shiftTemplates.find((s) => s.id === approvedOverride.requestedShiftId) || null;
    return {
      date: dateKey,
      weekday,
      shiftId: approvedOverride.requestedShiftId,
      shiftTemplate: tpl,
      source: 'temporary-override',
      isTemporary: true,
      planStatus: 'approved',
      pendingOverride,
    };
  }

  // Helper: check if dateMonth is covered by a plan's rolling 3-month window
  const isMonthCoveredByPlan = (plan: WeeklyRosterPlan): boolean => {
    const effectiveAnchor = getEffectiveAnchorMonth(plan.startMonth, activeMonthAnchor);
    const horizon = getMonthHorizon(effectiveAnchor);
    return horizon.includes(dateMonth) || (dateMonth >= plan.startMonth && dateMonth <= horizon[2]);
  };

  // 2. Check employee-specific approved weekly roster
  const empPlan = rosterPlans.find(
    (p) =>
      p.targetType === 'employee' &&
      p.targetId === employee.uid &&
      p.approvalStatus === 'approved' &&
      isMonthCoveredByPlan(p),
  );
  if (empPlan) {
    const sid = empPlan.weeklyPattern[weekday];
    const tpl = sid === 'OFF' ? null : shiftTemplates.find((s) => s.id === sid) || null;
    return {
      date: dateKey,
      weekday,
      shiftId: sid,
      shiftTemplate: tpl,
      source: 'employee-roster',
      isTemporary: false,
      planStatus: 'approved',
      pendingOverride,
    };
  }

  // 3. Check department-level approved weekly roster
  const deptPlan = rosterPlans.find(
    (p) =>
      p.targetType === 'department' &&
      p.targetId === employee.department &&
      p.approvalStatus === 'approved' &&
      isMonthCoveredByPlan(p),
  );
  if (deptPlan) {
    const sid = deptPlan.weeklyPattern[weekday];
    const tpl = sid === 'OFF' ? null : shiftTemplates.find((s) => s.id === sid) || null;
    return {
      date: dateKey,
      weekday,
      shiftId: sid,
      shiftTemplate: tpl,
      source: 'department-roster',
      isTemporary: false,
      planStatus: 'approved',
      pendingOverride,
    };
  }

  // 4. Fallback to profile default weekly pattern
  const fallbackShiftId =
    weekday === 'Fri' || weekday === 'Sat'
      ? 'OFF'
      : shiftTemplates[2]?.id || shiftTemplates[0]?.id || 'OFF';
  const tpl =
    fallbackShiftId === 'OFF'
      ? null
      : shiftTemplates.find((s) => s.id === fallbackShiftId) || null;
  return {
    date: dateKey,
    weekday,
    shiftId: fallbackShiftId,
    shiftTemplate: tpl,
    source: 'default-shift',
    isTemporary: false,
    planStatus: 'approved',
    pendingOverride,
  };
}

export function createSeedWeeklyRosters(currentMonthKey: string): WeeklyRosterPlan[] {
  return [
    {
      id: 'roster_dept_it',
      targetType: 'department',
      targetId: 'IT & Infrastructure',
      targetLabel: 'IT & Infrastructure (Department)',
      department: 'IT & Infrastructure',
      weeklyPattern: makeDefaultWeeklyPattern('shift_it_morning', false),
      startMonth: currentMonthKey,
      horizonAnchorMonth: currentMonthKey,
      createdBy: 'Mustaquim Ahmad',
      createdByRole: 'admin',
      approvalStatus: 'approved',
      approvedBy: 'Mustaquim Ahmad',
      notes: 'Auto-expands 3-month rolling IT Morning roster across Sun–Thu.',
      updatedAtIso: new Date().toISOString(),
    },
    {
      id: 'roster_dept_eng',
      targetType: 'department',
      targetId: 'Engineering',
      targetLabel: 'Engineering (Department)',
      department: 'Engineering',
      weeklyPattern: makeDefaultWeeklyPattern('shift_corporate_day', false),
      startMonth: currentMonthKey,
      horizonAnchorMonth: currentMonthKey,
      createdBy: 'Mustaquim Ahmad',
      createdByRole: 'admin',
      approvalStatus: 'approved',
      approvedBy: 'Mustaquim Ahmad',
      notes: 'Standard Corporate Day rolling 3-month engineering schedule.',
      updatedAtIso: new Date().toISOString(),
    },
    {
      id: 'roster_dept_ops',
      targetType: 'department',
      targetId: 'Operations',
      targetLabel: 'Operations (Department)',
      department: 'Operations',
      weeklyPattern: makeDefaultWeeklyPattern('shift_ops_field', true),
      startMonth: currentMonthKey,
      horizonAnchorMonth: currentMonthKey,
      createdBy: 'Nusrat Jahan',
      createdByRole: 'manager',
      approvalStatus: 'approved',
      approvedBy: 'Mustaquim Ahmad',
      notes: 'Includes Saturday field operations coverage (Sat–Thu).',
      updatedAtIso: new Date().toISOString(),
    },
    {
      id: 'roster_emp_sadia_pending',
      targetType: 'employee',
      targetId: 'emp_sadia_04',
      targetLabel: 'Sadia Afrin',
      department: 'Finance & Accounts',
      weeklyPattern: {
        Sun: 'shift_corporate_day',
        Mon: 'shift_corporate_day',
        Tue: 'shift_admin_evening',
        Wed: 'shift_corporate_day',
        Thu: 'shift_corporate_day',
        Fri: 'OFF',
        Sat: 'OFF',
      },
      startMonth: currentMonthKey,
      horizonAnchorMonth: currentMonthKey,
      createdBy: 'Sadia Afrin',
      createdByRole: 'employee',
      approvalStatus: 'pending',
      notes: 'Proposed Tuesday evening shift for Motijheel bank clearing reconciliation.',
      updatedAtIso: new Date().toISOString(),
    },
  ];
}

export function createSeedRosterOverrides(todayKey: string): RosterOverrideRequest[] {
  const nextDayDate = new Date(`${todayKey}T00:00:00Z`);
  nextDayDate.setUTCDate(nextDayDate.getUTCDate() + 2);
  const swapDate = nextDayDate.toISOString().slice(0, 10);

  return [
    {
      id: `ovr_${todayKey}_tanvir`,
      userId: 'emp_tanvir_01',
      userName: 'Tanvir Ahmed',
      department: 'Engineering',
      date: todayKey,
      originalShiftId: 'shift_corporate_day',
      requestedShiftId: 'shift_admin_evening',
      reason: 'Server migration deployment window (one-day Temporary evening swap).',
      isTemporary: true,
      approvalStatus: 'approved',
      reviewedBy: 'Mustaquim Ahmad',
      createdAtIso: new Date().toISOString(),
    },
    {
      id: `ovr_${swapDate}_rafiq`,
      userId: 'emp_rafiq_03',
      userName: 'Rafiqul Islam',
      department: 'Operations',
      date: swapDate,
      originalShiftId: 'shift_ops_field',
      requestedShiftId: 'shift_it_morning',
      reason: 'Early port customs inspection at Chattogram Agrabad.',
      isTemporary: true,
      approvalStatus: 'pending',
      createdAtIso: new Date().toISOString(),
    },
  ];
}

// --- BDT Payroll, Field Visits, Audit Log, Notifications & Saved Filters ---

export const DEFAULT_PAYROLL_PROFILES: Record<string, PayrollConfig> = {
  demo_admin_octesy: {
    baseSalaryBdt: 115000,
    festivalBonusPct: 50,
    conveyanceAllowanceBdt: 5000,
    kioskPin: '1001',
    bankName: 'BRAC Bank PLC',
    bankAccountNumber: '1501204488910001',
    mfsProvider: 'bKash',
    mfsNumber: '01711001001',
    pfEmployeePct: 8,
    pfEmployerPct: 8,
    tinNumber: 'TIN-4920118842',
    investmentRebateBdt: 180000,
  },
  emp_tanvir_01: {
    baseSalaryBdt: 88000,
    festivalBonusPct: 50,
    conveyanceAllowanceBdt: 3500,
    kioskPin: '1002',
    bankName: 'City Bank PLC',
    bankAccountNumber: '1122334490121',
    mfsProvider: 'bKash',
    mfsNumber: '01712001002',
    pfEmployeePct: 8,
    pfEmployerPct: 8,
    tinNumber: 'TIN-3309184421',
    investmentRebateBdt: 120000,
  },
  emp_nusrat_02: {
    baseSalaryBdt: 72000,
    festivalBonusPct: 50,
    conveyanceAllowanceBdt: 3500,
    kioskPin: '1003',
    bankName: 'Dutch-Bangla Bank PLC',
    bankAccountNumber: '1011050099182',
    mfsProvider: 'Nagad',
    mfsNumber: '01811001003',
    pfEmployeePct: 8,
    pfEmployerPct: 8,
    tinNumber: 'TIN-7721903312',
    investmentRebateBdt: 90000,
  },
  emp_rafiq_03: {
    baseSalaryBdt: 45000,
    festivalBonusPct: 50,
    conveyanceAllowanceBdt: 4500,
    kioskPin: '1004',
    bankName: 'BRAC Bank PLC',
    bankAccountNumber: '2201409988112',
    mfsProvider: 'bKash',
    mfsNumber: '01911001004',
    pfEmployeePct: 5,
    pfEmployerPct: 5,
    tinNumber: 'TIN-5510293847',
    investmentRebateBdt: 40000,
  },
  emp_sadia_04: {
    baseSalaryBdt: 68000,
    festivalBonusPct: 50,
    conveyanceAllowanceBdt: 3000,
    kioskPin: '1005',
    bankName: 'City Bank PLC',
    bankAccountNumber: '1122883300199',
    mfsProvider: 'Nagad',
    mfsNumber: '01611001005',
    pfEmployeePct: 8,
    pfEmployerPct: 8,
    tinNumber: 'TIN-6192837465',
    investmentRebateBdt: 75000,
  },
};

export function calculateBangladeshMonthlyTax(
  monthlyGrossTaxableBdt: number,
  annualInvestmentRebateBdt = 0,
): {
  annualTaxableBdt: number;
  annualGrossTaxBdt: number;
  annualRebateCreditBdt: number;
  monthlyTdsBdt: number;
} {
  // BD Income Tax Act: 1/3rd or BDT 450k exempted; simplified taxable salary base = 67% of annual gross
  const annualGross = Math.max(0, monthlyGrossTaxableBdt * 12);
  const exempted = Math.min(450000, Math.round(annualGross / 3));
  const taxable = Math.max(0, annualGross - exempted);

  let rem = taxable;
  let tax = 0;

  // Slab 1: First 350,000 -> 0%
  const s1 = Math.min(rem, 350000);
  rem -= s1;

  // Slab 2: Next 100,000 -> 5%
  if (rem > 0) {
    const s2 = Math.min(rem, 100000);
    tax += s2 * 0.05;
    rem -= s2;
  }
  // Slab 3: Next 400,000 -> 10%
  if (rem > 0) {
    const s3 = Math.min(rem, 400000);
    tax += s3 * 0.1;
    rem -= s3;
  }
  // Slab 4: Next 500,000 -> 15%
  if (rem > 0) {
    const s4 = Math.min(rem, 500000);
    tax += s4 * 0.15;
    rem -= s4;
  }
  // Slab 5: Next 500,000 -> 20%
  if (rem > 0) {
    const s5 = Math.min(rem, 500000);
    tax += s5 * 0.2;
    rem -= s5;
  }
  // Slab 6: Balance -> 25%
  if (rem > 0) {
    tax += rem * 0.25;
  }

  // Investment rebate credit: min(15% of eligible investment, 3% of taxable income)
  const rebateCredit = Math.min(
    Math.round(annualInvestmentRebateBdt * 0.15),
    Math.round(taxable * 0.03),
  );
  const netAnnualTax = taxable > 350000 ? Math.max(5000, Math.round(tax - rebateCredit)) : 0;

  return {
    annualTaxableBdt: taxable,
    annualGrossTaxBdt: Math.round(tax),
    annualRebateCreditBdt: rebateCredit,
    monthlyTdsBdt: Math.round(netAnnualTax / 12),
  };
}

export const DEFAULT_DEPT_OT_BUDGETS: DepartmentOtBudget[] = [
  { department: 'IT & Infrastructure', monthlyBudgetBdt: 35000 },
  { department: 'Engineering', monthlyBudgetBdt: 45000 },
  { department: 'Operations', monthlyBudgetBdt: 50000 },
  { department: 'Finance & Accounts', monthlyBudgetBdt: 25000 },
  { department: 'People & HR', monthlyBudgetBdt: 20000 },
];

export function createSeedLoans(todayKey: string): EmployeeLoan[] {
  return [
    {
      id: 'loan_rafiq_eid',
      userId: 'emp_rafiq_03',
      userName: 'Rafiqul Islam',
      title: 'Motorcycle Conveyance Advance',
      totalAmountBdt: 36000,
      monthlyInstallmentBdt: 3000,
      remainingBdt: 24000,
      status: 'active',
      createdDate: todayKey,
    },
    {
      id: 'loan_tanvir_home',
      userId: 'emp_tanvir_01',
      userName: 'Tanvir Ahmed',
      title: 'Workstation Upgrade Salary Advance',
      totalAmountBdt: 20000,
      monthlyInstallmentBdt: 5000,
      remainingBdt: 10000,
      status: 'active',
      createdDate: todayKey,
    },
  ];
}

export function createSeedITAssets(todayKey: string): ITAsset[] {
  return [
    {
      id: 'asset_mac_tanvir',
      userId: 'emp_tanvir_01',
      assetType: 'laptop',
      serialNumber: 'C02YM492LVDL',
      modelName: 'MacBook Pro 14" M3',
      assignedDate: todayKey,
      status: 'assigned',
    },
    {
      id: 'asset_rfid_tanvir',
      userId: 'emp_tanvir_01',
      assetType: 'rfid',
      serialNumber: 'ZK-RFID-104',
      modelName: 'Gulshan HQ Door RFID Badge',
      assignedDate: todayKey,
      status: 'assigned',
    },
    {
      id: 'asset_sim_rafiq',
      userId: 'emp_rafiq_03',
      assetType: 'sim',
      serialNumber: 'GP-8801711-209',
      modelName: 'Grameenphone Corporate Field SIM',
      assignedDate: todayKey,
      status: 'assigned',
    },
    {
      id: 'asset_lap_sadia',
      userId: 'emp_sadia_04',
      assetType: 'laptop',
      serialNumber: 'DELL-LAT-5440-98',
      modelName: 'Dell Latitude 5440',
      assignedDate: todayKey,
      status: 'assigned',
    },
  ];
}

export function createSeedEmployeeDocs(todayKey: string): EmployeeDocument[] {
  const in12Days = new Date(Date.now() + 12 * 86400000).toISOString().slice(0, 10);
  const in25Days = new Date(Date.now() + 25 * 86400000).toISOString().slice(0, 10);
  const nextYear = new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10);
  return [
    {
      id: 'doc_nid_tanvir',
      userId: 'emp_tanvir_01',
      docType: 'NID',
      docNumber: '1994269182001',
      issueDate: '2018-04-12',
      expiryDate: nextYear,
      fileName: 'Tanvir_Smart_NID.pdf',
    },
    {
      id: 'doc_contract_rafiq',
      userId: 'emp_rafiq_03',
      docType: 'Contract',
      docNumber: 'OCT-CTR-209',
      issueDate: todayKey,
      expiryDate: in12Days,
      fileName: 'Rafiq_Field_Contract_2026.pdf',
    },
    {
      id: 'doc_tin_sadia',
      userId: 'emp_sadia_04',
      docType: 'TIN',
      docNumber: '619283746511',
      issueDate: '2024-07-01',
      expiryDate: in25Days,
      fileName: 'Sadia_eTIN_NBR.pdf',
    },
  ];
}

export function createSeedShiftHandoffs(todayKey: string): ShiftHandoffNote[] {
  return [
    {
      id: `handoff_${todayKey}_1`,
      date: todayKey,
      fromUserId: 'demo_admin_octesy',
      fromUserName: 'Mustaquim Ahmad',
      fromShift: 'IT - Morning',
      toShift: 'Admin - Evening',
      checklistSummary: 'Gulshan-2 core switch firmware updated; ZKTeco biometric terminal synced at 16:45 BST.',
      handoverPending: 'Monitor Chattogram Agrabad VPN tunnel latency after 19:00 BST.',
      createdAtIso: new Date().toISOString(),
    },
  ];
}

export function parseZKTecoLogText(
  rawText: string,
  employees: UserProfile[],
  shift: ShiftPolicy,
): {
  parsedLogs: Omit<AttendanceLog, 'createdAt' | 'updatedAt'>[];
  unmatchedRows: number;
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  type PunchBucket = {
    emp: UserProfile;
    date: string;
    times: string[];
  };
  const grouped = new Map<string, PunchBucket>();
  let unmatchedRows = 0;

  for (const line of lines) {
    const parts = line.includes('\t')
      ? line.split('\t').map((s) => s.trim())
      : line.split(',').map((s) => s.trim());

    if (parts.length < 2) {
      unmatchedRows += 1;
      continue;
    }

    const badgeRaw = parts[0];
    const timestampRaw = parts[1];
    const matchedEmp = employees.find(
      (e) =>
        e.employeeCode.toLowerCase() === badgeRaw.toLowerCase() ||
        e.employeeCode.endsWith(badgeRaw) ||
        e.uid === badgeRaw,
    );
    if (!matchedEmp) {
      unmatchedRows += 1;
      continue;
    }

    const dtMatch = timestampRaw.match(/^(\d{4}-\d{2}-\d{2})[T\s](\d{2}:\d{2}(?::\d{2})?)/);
    if (!dtMatch) {
      unmatchedRows += 1;
      continue;
    }
    const dateKey = dtMatch[1];
    const timePart = dtMatch[2].length === 5 ? `${dtMatch[2]}:00` : dtMatch[2];
    const bucketKey = `${matchedEmp.uid}|${dateKey}`;
    const bucket = grouped.get(bucketKey) || { emp: matchedEmp, date: dateKey, times: [] };
    bucket.times.push(timePart);
    grouped.set(bucketKey, bucket);
  }

  const parsedLogs: Omit<AttendanceLog, 'createdAt' | 'updatedAt'>[] = [];
  const shiftStartMins = parseShiftTimeToMinutes(shift.startTime);
  const shiftEndMins = parseShiftTimeToMinutes(shift.endTime);

  for (const bucket of grouped.values()) {
    bucket.times.sort();
    const firstTime = bucket.times[0];
    const lastTime = bucket.times.length > 1 ? bucket.times[bucket.times.length - 1] : '';
    const inMins = parseShiftTimeToMinutes(firstTime.slice(0, 5));
    const lateMins = Math.max(0, inMins - (shiftStartMins + shift.graceMinutes));
    const outMins = lastTime ? parseShiftTimeToMinutes(lastTime.slice(0, 5)) : inMins;
    const totalSpanMins = lastTime ? Math.max(0, outMins - inMins) : 0;
    const otMins = lastTime ? Math.max(0, outMins - shiftEndMins) : 0;
    const activeMins = lastTime ? Math.max(30, totalSpanMins - shift.breakMinutes) : 0;

    parsedLogs.push({
      id: `att_zk_${bucket.date}_${bucket.emp.uid}`,
      userId: bucket.emp.uid,
      userName: bucket.emp.displayName,
      department: bucket.emp.department,
      date: bucket.date,
      clockInIso: `${bucket.date}T${firstTime}+06:00`,
      clockOutIso: lastTime ? `${bucket.date}T${lastTime}+06:00` : '',
      source: 'biometric',
      lat: shift.officeLat,
      lng: shift.officeLng,
      locationLabel: `${bucket.emp.officeLocation} (ZKTeco Biometric Terminal)`,
      withinGeofence: true,
      distanceMeters: 0,
      status: lastTime ? 'completed' : 'active',
      approvalStatus: 'approved',
      isLate: lateMins > 0,
      lateMinutes: lateMins,
      overtimeMinutes: otMins,
      overtimeApproved: otMins === 0,
      breakMinutes: lastTime ? shift.breakMinutes : 0,
      activeMinutes: activeMins,
      idleMinutes: 0,
      notes: `Imported from ZKTeco biometric log (${bucket.times.length} raw punch event${bucket.times.length > 1 ? 's' : ''}).`,
      integrityHash: `zk_${bucket.emp.employeeCode}_${bucket.date}`,
      syncedOffline: false,
      reviewedBy: 'zkteco-bridge',
    });
  }

  return { parsedLogs, unmatchedRows };
}

export function createSeedFieldClaims(todayKey: string): FieldVisitClaim[] {
  return [
    {
      id: `claim_${todayKey}_rafiq`,
      logId: `att_${todayKey}_rafiq`,
      userId: 'emp_rafiq_03',
      userName: 'Rafiqul Islam',
      department: 'Operations',
      date: todayKey,
      clientName: 'Chattogram Port Clearance Terminal',
      siteAddress: 'Agrabad Access Rd, Chattogram 4100',
      conveyanceBdt: 650,
      notes: 'Site inspection & customs manifest verification.',
      status: 'pending',
    },
  ];
}

export function createSeedAuditLogs(): AuditLogEntry[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'audit_init_1',
      timestampIso: nowIso,
      actorName: 'Mustaquim Ahmad',
      actorRole: 'admin',
      category: 'roster',
      action: 'Published 3-Month Rolling Roster',
      targetLabel: 'IT & Infrastructure (IT - Morning)',
    },
    {
      id: 'audit_init_2',
      timestampIso: nowIso,
      actorName: 'Mustaquim Ahmad',
      actorRole: 'admin',
      category: 'policy',
      action: 'Enabled Bangladesh Labor Law Break Compliance',
      targetLabel: 'Dhaka Corporate Day (60m break)',
    },
  ];
}

export const DEFAULT_NOTIFICATION_CHANNELS: NotificationChannelConfig = {
  smtpEnabled: true,
  smtpHost: 'smtp.octesy.com',
  slackWebhookUrl: 'https://hooks.slack.com/services/octesy-hr-alerts',
  whatsappEnabled: true,
  alertOnTardiness: true,
  alertOnRosterApproval: true,
  alertOnForgottenClockOut: true,
};

export function createDefaultSavedFilters(todayKey: string): SavedDashboardFilter[] {
  return [
    {
      id: 'filter_late_today',
      name: 'Late Arrivals Today',
      startDate: todayKey,
      endDate: todayKey,
      personId: 'all',
      department: 'all',
      status: 'late',
    },
    {
      id: 'filter_pending_week',
      name: 'Pending Approvals (7D)',
      startDate: getPreviousDateKey(6),
      endDate: todayKey,
      personId: 'all',
      department: 'all',
      status: 'pending',
    },
  ];
}

export function createSeedShiftSwaps(todayKey: string): ShiftSwapPost[] {
  return [
    {
      id: 'swap_demo_1',
      requesterId: 'emp_tanvir_01',
      requesterName: 'Tanvir Ahmed',
      department: 'Engineering',
      date: todayKey,
      offeredShiftId: 'tpl_eng_flex',
      wantedShiftId: 'tpl_it_morning',
      claimedByUid: 'demo_admin_octesy',
      claimedByName: 'Mustaquim Ahmad',
      reason: 'Attending Dhaka Tech Summit afternoon panel.',
      status: 'pending-approval',
    },
    {
      id: 'swap_demo_2',
      requesterId: 'emp_sadia_04',
      requesterName: 'Sadia Afrin',
      department: 'Finance & Accounts',
      date: todayKey,
      offeredShiftId: 'tpl_corp_day',
      wantedShiftId: 'tpl_admin_evening',
      reason: 'NBR VAT filing bank submission in Motijheel morning window.',
      status: 'open',
    },
  ];
}

export function createSeedAppRules(): AppProductivityRule[] {
  return [
    { id: 'rule_1', pattern: 'VS Code', department: 'ALL', category: 'productive' },
    { id: 'rule_2', pattern: 'Terminal / Git', department: 'Engineering', category: 'productive' },
    { id: 'rule_3', pattern: 'Slack', department: 'ALL', category: 'communication' },
    { id: 'rule_4', pattern: 'Google Meet', department: 'ALL', category: 'communication' },
    { id: 'rule_5', pattern: 'Tally / Excel', department: 'Finance & Accounts', category: 'productive' },
    { id: 'rule_6', pattern: 'YouTube', department: 'ALL', category: 'unproductive' },
    { id: 'rule_7', pattern: 'Facebook', department: 'ALL', category: 'unproductive' },
  ];
}

export function createSeedExpenses(todayKey: string): ExpenseClaim[] {
  return [
    {
      id: `exp_${todayKey}_1`,
      userId: 'emp_rafiq_03',
      userName: 'Rafiqul Islam',
      department: 'Operations',
      date: todayKey,
      category: 'travel',
      title: 'CNG & Port Gate Toll — Agrabad Customs Run',
      amountBdt: 920,
      distanceKm: 18.4,
      receiptName: 'agrabad_toll_slip.jpg',
      notes: 'Urgent clearance manifest hand-delivery.',
      status: 'approved',
    },
    {
      id: `exp_${todayKey}_2`,
      userId: 'emp_tanvir_01',
      userName: 'Tanvir Ahmed',
      department: 'Engineering',
      date: todayKey,
      category: 'meal',
      title: 'Client Architecture Deployment Dinner',
      amountBdt: 1450,
      receiptName: 'gulshan_dining_inv.pdf',
      notes: 'Post-release client sync at Gulshan Avenue.',
      status: 'pending',
    },
  ];
}

export function createSeedProjects(): WorkProject[] {
  return [
    {
      id: 'proj_octesy_erp',
      code: 'OCT-26-01',
      name: 'Counted Enterprise Core v3',
      clientName: 'Octesy Internal R&D',
      department: 'Engineering',
      budgetBdt: 1850000,
      hourlyRateBdt: 2800,
      allocatedHours: 480,
      status: 'active',
    },
    {
      id: 'proj_ctg_port',
      code: 'CTG-LOG-14',
      name: 'Chattogram Port RFID Gate Rollout',
      clientName: 'Karnaphuli Logistics Ltd.',
      department: 'Operations',
      budgetBdt: 920000,
      hourlyRateBdt: 2200,
      allocatedHours: 320,
      status: 'active',
    },
    {
      id: 'proj_nbr_compliance',
      code: 'FIN-TAX-09',
      name: 'FY 2026-27 NBR TDS & PF Audit Suite',
      clientName: 'Finance & Compliance Desk',
      department: 'Finance & Accounts',
      budgetBdt: 450000,
      hourlyRateBdt: 1900,
      allocatedHours: 160,
      status: 'active',
    },
  ];
}

export function createSeedProjectTasks(todayKey: string): ProjectTask[] {
  return [
    {
      id: 'task_1',
      projectId: 'proj_octesy_erp',
      title: 'ZKTeco Biometric Bridge & QR Kiosk Verification',
      assigneeId: 'demo_admin_octesy',
      assigneeName: 'Mustaquim Ahmad',
      dueDate: todayKey,
      loggedMinutes: 285,
      status: 'in-progress',
    },
    {
      id: 'task_2',
      projectId: 'proj_octesy_erp',
      title: 'Multi-Branch Geofence Telemetry Sync',
      assigneeId: 'emp_tanvir_01',
      assigneeName: 'Tanvir Ahmed',
      dueDate: todayKey,
      loggedMinutes: 410,
      status: 'done',
    },
    {
      id: 'task_3',
      projectId: 'proj_ctg_port',
      title: 'Agrabad Gate 4 Reader Calibration',
      assigneeId: 'emp_rafiq_03',
      assigneeName: 'Rafiqul Islam',
      dueDate: todayKey,
      loggedMinutes: 190,
      status: 'in-progress',
    },
    {
      id: 'task_4',
      projectId: 'proj_nbr_compliance',
      title: 'Reconcile Investment Rebate & BEFTN Sheet',
      assigneeId: 'emp_sadia_04',
      assigneeName: 'Sadia Afrin',
      dueDate: todayKey,
      loggedMinutes: 150,
      status: 'todo',
    },
  ];
}

export function createSeedAnnouncements(todayKey: string): CompanyAnnouncement[] {
  return [
    {
      id: 'ann_1',
      title: 'Updated 2026 Geofence, Overtime Pre-Approval & Conveyance Policy',
      category: 'policy',
      body: 'Effective immediately, overtime beyond shift hours requires manager pre-approval in Dashboard/Payroll, and field conveyance claims above BDT 500 should attach a receipt or route distance confirmation.',
      publishedBy: 'Mustaquim Ahmad (IT Admin)',
      publishedDate: todayKey,
      requireAck: true,
      acknowledgedBy: ['demo_admin_octesy', 'emp_nusrat_02'],
    },
    {
      id: 'ann_2',
      title: 'Scheduled ZKTeco Firmware & Door Badge Maintenance Window',
      category: 'it-notice',
      body: 'Gulshan-2 HQ and Motijheel Hub entrance tablets will restart for QR badge sync on Thursday 21:00 BST. Use mobile Clock ON/OUT if on late field duty.',
      publishedBy: 'IT & Infrastructure',
      publishedDate: todayKey,
      requireAck: false,
      acknowledgedBy: ['demo_admin_octesy'],
    },
  ];
}

export function createSeedReviews(todayKey: string): PerformanceReview[] {
  return [
    {
      id: 'rev_tanvir_2026',
      employeeId: 'emp_tanvir_01',
      employeeName: 'Tanvir Ahmed',
      reviewerName: 'Mustaquim Ahmad',
      reviewCycle: 'Annual KPI',
      kpiScore: 92,
      ratingLabel: 'Exceeds Expectations',
      strengths: 'Zero production downtime on Dhaka telemetry pipeline; mentored two junior engineers.',
      recommendedIncrementPct: 12,
      status: 'completed',
      reviewDate: todayKey,
    },
    {
      id: 'rev_rafiq_prob',
      employeeId: 'emp_rafiq_03',
      employeeName: 'Rafiqul Islam',
      reviewerName: 'Nusrat Jahan',
      reviewCycle: '6-Month Probation',
      kpiScore: 84,
      ratingLabel: 'Meets Expectations',
      strengths: 'Consistent on-time port manifest clearances in Chattogram Agrabad zone.',
      recommendedIncrementPct: 6,
      status: 'draft',
      reviewDate: todayKey,
    },
  ];
}

export function createSeedHrTickets(todayKey: string): HrTicket[] {
  const slaDate = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  return [
    {
      id: 'tkt_101',
      requesterId: 'emp_rafiq_03',
      requesterName: 'Rafiqul Islam',
      department: 'Operations',
      category: 'attendance-dispute',
      priority: 'high',
      subject: 'Agrabad morning biometric gate offline at 08:28 BST',
      description: 'Swiped RFID twice at Chattogram main gate; mobile punch logged 3 minutes late due to GPS warm-up.',
      status: 'open',
      slaDueDate: slaDate,
      createdAtIso: `${todayKey}T09:15:00+06:00`,
    },
    {
      id: 'tkt_102',
      requesterId: 'emp_sadia_04',
      requesterName: 'Sadia Afrin',
      department: 'Finance & Accounts',
      category: 'it-support',
      priority: 'medium',
      subject: 'Request second 27" monitor for BEFTN sheet reconciliation',
      description: 'Need dual display setup at Gulshan HQ Finance bay before monthly payroll closing.',
      status: 'in-progress',
      slaDueDate: slaDate,
      resolutionNote: 'IT inventory check underway for Dell P2723D monitor.',
      createdAtIso: `${todayKey}T10:40:00+06:00`,
    },
  ];
}

export function createSeedJobPostings(): JobPosting[] {
  return [
    {
      id: 'job_fe_dhaka',
      title: 'Senior React & TypeScript Engineer',
      department: 'Engineering',
      officeLocation: 'Dhaka Gulshan-2 HQ',
      salaryRangeBdt: 'BDT 95,000 – 130,000',
      openings: 2,
      status: 'open',
    },
    {
      id: 'job_ops_ctg',
      title: 'Field Compliance Coordinator',
      department: 'Operations',
      officeLocation: 'Chattogram Agrabad Center',
      salaryRangeBdt: 'BDT 42,000 – 55,000',
      openings: 1,
      status: 'open',
    },
  ];
}

export function createSeedCandidates(todayKey: string): JobCandidate[] {
  return [
    {
      id: 'cand_1',
      jobId: 'job_fe_dhaka',
      jobTitle: 'Senior React & TypeScript Engineer',
      fullName: 'Farhan Sadik',
      email: 'farhan.sadik@example.com',
      phone: '+880 1715-882910',
      expectedSalaryBdt: 110000,
      stage: 'offer',
      interviewDate: todayKey,
      notes: 'Strong system design and Firebase Realtime experience.',
    },
    {
      id: 'cand_2',
      jobId: 'job_ops_ctg',
      jobTitle: 'Field Compliance Coordinator',
      fullName: 'Mahmudul Hasan',
      email: 'mahmudul.ops@example.com',
      phone: '+880 1819-443120',
      expectedSalaryBdt: 48000,
      stage: 'interview',
      interviewDate: todayKey,
      notes: '4 years Chattogram port logistics background.',
    },
  ];
}

export function createSeedOnboardingTasks(todayKey: string): OnboardingChecklist[] {
  return [
    {
      id: 'chk_tanvir_onb',
      userId: 'emp_tanvir_01',
      userName: 'Tanvir Ahmed',
      kind: 'onboarding',
      hrCleared: true,
      financeCleared: true,
      itCleared: true,
      notes: 'NID verified, City Bank BEFTN active, MacBook Pro & RFID provisioned.',
      updatedDate: todayKey,
    },
    {
      id: 'chk_rafiq_onb',
      userId: 'emp_rafiq_03',
      userName: 'Rafiqul Islam',
      kind: 'onboarding',
      hrCleared: true,
      financeCleared: false,
      itCleared: true,
      notes: 'Awaiting signed TIN copy before annual assessment.',
      updatedDate: todayKey,
    },
  ];
}

export function createSeedDigestConfigs(): ScheduledDigestConfig[] {
  return [
    {
      id: 'dig_daily_exec',
      name: 'Daily Morning Attendance & Late Exception Digest',
      cadence: 'daily',
      channel: 'slack',
      recipient: '#octesy-ops-alerts',
      enabled: true,
    },
    {
      id: 'dig_weekly_fin',
      name: 'Weekly Department Overtime & BDT Budget Summary',
      cadence: 'weekly',
      channel: 'email',
      recipient: 'finance@octesy.com',
      enabled: true,
    },
  ];
}

export function createSeedCompOffClaims(todayKey: string): CompOffClaim[] {
  return [
    {
      id: `comp_${todayKey}_1`,
      userId: 'emp_tanvir_01',
      userName: 'Tanvir Ahmed',
      holidayDate: '2026-03-26',
      reason: 'Deployed emergency security patch during Independence Day window.',
      days: 1,
      status: 'pending',
    },
  ];
}

export function createSeedDeliveryLogs(): DeliveryLogEntry[] {
  return [
    {
      id: 'dlv_init_1',
      channel: 'slack',
      recipient: '#octesy-hr-alerts',
      subject: 'Daily Attendance Summary Ready (Asia/Dhaka)',
      status: 'sent',
      timestampIso: new Date().toISOString(),
    },
  ];
}

export function calculateFullAndFinalSettlementBDT(params: {
  baseSalaryBdt: number;
  workedDaysInFinalMonth: number;
  yearsOfService: number;
  unusedEarnedLeaveDays: number;
  pfAccumulatedEmployeeBdt: number;
  pfEmployerVestingPct: number;
  outstandingLoanBdt: number;
}): {
  proratedSalaryBdt: number;
  leaveEncashmentBdt: number;
  gratuityPayableBdt: number;
  pfPayoutBdt: number;
  loanRecoveryBdt: number;
  netSettlementBdt: number;
} {
  const proratedSalaryBdt = Math.round((params.baseSalaryBdt / 30) * Math.max(0, params.workedDaysInFinalMonth));
  const leaveEncashmentBdt = Math.round((params.baseSalaryBdt / 30) * Math.max(0, params.unusedEarnedLeaveDays));
  // Bangladesh Labor Act Section 27: 30 days wages per completed year after >= 1 year service
  const gratuityPayableBdt =
    params.yearsOfService >= 1 ? Math.round(params.baseSalaryBdt * params.yearsOfService) : 0;
  const employerPfShare = Math.round(
    params.pfAccumulatedEmployeeBdt * (Math.min(100, Math.max(0, params.pfEmployerVestingPct)) / 100),
  );
  const pfPayoutBdt = Math.max(0, Math.round(params.pfAccumulatedEmployeeBdt + employerPfShare));
  const loanRecoveryBdt = Math.max(0, Math.round(params.outstandingLoanBdt));
  const netSettlementBdt = Math.max(
    0,
    proratedSalaryBdt + leaveEncashmentBdt + gratuityPayableBdt + pfPayoutBdt - loanRecoveryBdt,
  );
  return {
    proratedSalaryBdt,
    leaveEncashmentBdt,
    gratuityPayableBdt,
    pfPayoutBdt,
    loanRecoveryBdt,
    netSettlementBdt,
  };
}


