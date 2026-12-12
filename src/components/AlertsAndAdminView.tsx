import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BellRing,
  BookmarkCheck,
  Check,
  CheckCircle2,
  Database,
  Download,
  History,
  ImagePlus,
  KeyRound,
  Languages,
  Laptop,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Settings,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
  UserCog,
} from "lucide-react";
import {
  COUNTRY_HOLIDAY_OPTIONS,
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSION_CATALOG,
} from "../data/bangladeshDefaults";
import type {
  AlertRecord,
  AuditLogEntry,
  DeliveryLogEntry,
  DepartmentOtBudget,
  DesktopUpdaterStatus,
  LanguageCode,
  NotificationChannelConfig,
  OfficeBranch,
  PermissionKey,
  ShiftPolicy,
  UserProfile,
  UserRole,
  WorkspaceSettings,
} from "../types";
import { ADMIN_PIN_STORAGE_KEY, hashAdminPin } from "./AdminLockGate";
import { ResizableDataTable, type ResizableColumn } from "./ResizableDataTable";
import { useLang } from "../data/i18n";
import type {
  TrialEvaluationStatus,
  WorkspaceLaunchMode,
} from "../utils/licenseManager";
import {
  BRAND_COLOR_PRESETS,
  DEFAULT_BRAND_ACCENT_HEX,
  NAVBAR_COLOR_PRESETS,
  processLogoUploadFile,
} from "../utils/brandingTheme";

const PERM_BN: Record<PermissionKey, { label: string; description: string }> = {
  view_dashboard: {
    label: "লাইভ ড্যাশবোর্ড",
    description: "দলের উপস্থিতি, বিশ্লেষণ ও দৈনিক প্রতিবেদন দেখুন",
  },
  clock_terminal: {
    label: "টাইম ক্লক টার্মিনাল",
    description: "ডেস্কটপ/মোবাইল ক্লক অন ও ক্লক আউট ওয়ার্কস্টেশন ব্যবহার করুন",
  },
  manage_roster: {
    label: "মাসিক ও ৩-মাসের রোস্টার",
    description: "শিফট তৈরি, সাপ্তাহিক রোস্টার ও সাময়িক অদলবদল অনুমোদন করুন",
  },
  manage_payroll: {
    label: "বিডিটি বেতন ও পে-স্লিপ",
    description:
      "বেতন কাঠামো, ওভারটাইম/বিলম্ব কর্তন ও পিডিএফ পে-স্লিপ তৈরি করুন",
  },
  manage_employees: {
    label: "কর্মচারী ও বিভাগ",
    description:
      "কর্মী যোগ, বিভাগ নির্ধারণ ও সক্রিয়/নিষ্ক্রিয় অবস্থা পরিবর্তন করুন",
  },
  approve_requests: {
    label: "অনুমোদন কিউ",
    description: "টাইমশিট, ছুটি ও পাঞ্চ অনুরোধ অনুমোদন বা প্রত্যাখ্যান করুন",
  },
  export_payroll: {
    label: "পিডিএফ ও এক্সেল এক্সপোর্ট",
    description: "ফিল্টারকৃত উপস্থিতি ও বেতন প্রতিবেদন ডাউনলোড করুন",
  },
  view_monitoring: {
    label: "টাইমলাইন ও ক্যাপচার",
    description: "অ্যাপ ব্যবহার, স্ক্রিনশট ও কাজের বাধা সতর্কতা দেখুন",
  },
  manage_access: {
    label: "অ্যাক্সেস কন্ট্রোল",
    description:
      "আরবিএসি ভূমিকা ও ফিচার-ভিত্তিক ব্যবহারকারীর অনুমতি নির্ধারণ করুন",
  },
  manage_policies: {
    label: "সেটিংস ও নীতিমালা",
    description: "শিফট, জিওফেন্স, ওভারটাইম ও বিলম্ব ইমেইল নিয়ম কনফিগার করুন",
  },
};

const AUDIT_CATEGORY_BN: Record<string, string> = {
  roster: "রোস্টার ও শিফট",
  payroll: "পেরোল ও দাবি",
  assets: "আইটি অ্যাসেট",
  expenses: "খরচ",
  projects: "প্রজেক্ট",
  hr: "এইচআর ও পারফরম্যান্স",
  helpdesk: "হেল্পডেস্ক",
  recruitment: "নিয়োগ",
  access: "অ্যাক্সেস কন্ট্রোল",
  attendance: "উপস্থিতি",
  policy: "নীতিমালা",
};

interface AlertsAndAdminViewProps {
  profile: UserProfile;
  isAdmin: boolean;
  isManagerOrAdmin: boolean;
  employees: UserProfile[];
  offices: OfficeBranch[];
  alerts: AlertRecord[];
  shift: ShiftPolicy;
  accessControlMap: Record<string, PermissionKey[]>;
  workspaceSettings: WorkspaceSettings;
  notificationChannels?: NotificationChannelConfig;
  departmentOtBudgets?: DepartmentOtBudget[];
  deliveryLogs?: DeliveryLogEntry[];
  auditLogs?: AuditLogEntry[];
  shiftsConfiguredCount?: number;
  rostersConfiguredCount?: number;
  focusSection?: "access" | "settings" | "alerts" | "audit";
  onUpdateAlertStatus: (
    alertId: string,
    status: "acknowledged" | "resolved",
  ) => Promise<void>;
  onTriggerTestAlert: () => Promise<void>;
  onUpdateUserRole: (uid: string, role: UserRole) => Promise<void>;
  onToggleUserPermission: (uid: string, permission: PermissionKey) => void;
  onResetUserPermissions: (uid: string, role: UserRole) => void;
  onUpdateShiftPolicy: (updated: Partial<ShiftPolicy>) => Promise<void>;
  onUpdateWorkspaceSettings: (updated: Partial<WorkspaceSettings>) => void;
  onSaveOffices?: (nextOffices: OfficeBranch[]) => void;
  onUpdateNotificationChannels?: (
    patch: Partial<NotificationChannelConfig>,
  ) => void;
  onUpdateDeptOtBudgets?: (next: DepartmentOtBudget[]) => void;
  onDispatchChannelTest?: (
    channel: "slack" | "email" | "whatsapp",
    summary: string,
  ) => void;
  trialStatus?: TrialEvaluationStatus;
  setupMode?: WorkspaceLaunchMode;
  forceTrialExpiredPreview?: boolean;
  onOpenSetupWizard?: () => void;
  onOpenLicenseModal?: () => void;
  onToggleExpiredPreview?: () => void;
}

export const AlertsAndAdminView: React.FC<AlertsAndAdminViewProps> = ({
  profile,
  isAdmin,
  isManagerOrAdmin,
  employees,
  offices,
  alerts,
  shift,
  accessControlMap,
  workspaceSettings,
  notificationChannels,
  departmentOtBudgets = [],
  deliveryLogs = [],
  auditLogs = [],
  shiftsConfiguredCount = 1,
  rostersConfiguredCount = 0,
  focusSection = "access",
  onUpdateAlertStatus,
  onTriggerTestAlert,
  onUpdateUserRole,
  onToggleUserPermission,
  onResetUserPermissions,
  onUpdateShiftPolicy,
  onUpdateWorkspaceSettings,
  onSaveOffices,
  onUpdateNotificationChannels,
  onUpdateDeptOtBudgets,
  onDispatchChannelTest,
  trialStatus,
  setupMode = "demo",
  forceTrialExpiredPreview = false,
  onOpenSetupWizard,
  onOpenLicenseModal,
  onToggleExpiredPreview,
}) => {
  const { isBn, tr, formatNum, formatRole, formatStatus, formatDept } =
    useLang();
  const [activeSubTab, setActiveSubTab] = useState<
    "access" | "settings" | "alerts" | "audit"
  >(focusSection);
  const [updaterStatus, setUpdaterStatus] =
    useState<DesktopUpdaterStatus | null>(null);
  const [desktopVersion, setDesktopVersion] = useState<string>("1.0.0");

  useEffect(() => {
    const bridge = window.countedDesktop;
    if (!bridge) return;
    void bridge
      .getAppVersion()
      .then((v) => {
        if (v) setDesktopVersion(v);
      })
      .catch(() => {});
    const unsub = bridge.onUpdateStatus((status) => setUpdaterStatus(status));
    return () => unsub();
  }, []);
  const [auditCategoryFilter, setAuditCategoryFilter] = useState<string>("all");
  const [selectedAccessUid, setSelectedAccessUid] = useState<string>(
    employees.find((e) => e.uid !== profile.uid)?.uid ||
      employees[0]?.uid ||
      profile.uid,
  );

  const [graceMinutes, setGraceMinutes] = useState(shift.graceMinutes);
  const [overtimeMultiplier, setOvertimeMultiplier] = useState(
    shift.overtimeMultiplier,
  );
  const [latePenaltyThreshold, setLatePenaltyThreshold] = useState(
    shift.latePenaltyThreshold,
  );
  const [geofenceRadiusMeters, setGeofenceRadiusMeters] = useState(
    shift.geofenceRadiusMeters,
  );
  const [savingPolicy, setSavingPolicy] = useState(false);

  const [companyName, setCompanyName] = useState(workspaceSettings.companyName);
  const [companyLogoDataUrl, setCompanyLogoDataUrl] = useState(
    workspaceSettings.companyLogoDataUrl || "",
  );
  const [accentColor, setAccentColor] = useState(
    workspaceSettings.accentColor || "",
  );
  const [navbarColor, setNavbarColor] = useState(
    workspaceSettings.navbarColor || "",
  );
  const [logoError, setLogoError] = useState<string | null>(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [defaultHolidayCountry, setDefaultHolidayCountry] = useState(
    workspaceSettings.defaultHolidayCountry,
  );
  const [idleAlertMinutes, setIdleAlertMinutes] = useState(
    workspaceSettings.idleAlertMinutes,
  );
  const [lowHoursThreshold, setLowHoursThreshold] = useState(
    workspaceSettings.lowHoursThreshold,
  );
  const [enforceGeofence, setEnforceGeofence] = useState(
    workspaceSettings.enforceGeofence,
  );
  const [autoEmailTardiness, setAutoEmailTardiness] = useState(
    workspaceSettings.autoEmailTardiness,
  );
  const [requireOtPreApproval, setRequireOtPreApproval] = useState(
    Boolean(workspaceSettings.requireOtPreApproval ?? true),
  );
  const [adminLockEnabled, setAdminLockEnabled] = useState(
    Boolean(workspaceSettings.adminLockEnabled ?? false),
  );
  const [language, setLanguage] = useState<LanguageCode>(
    workspaceSettings.language || "en",
  );

  // 2FA PIN update state
  const [newAdminPin, setNewAdminPin] = useState("");
  const [pinStatus, setPinStatus] = useState<"length_error" | "saved" | null>(
    null,
  );

  // Branch Geofence Builder state
  const [branchName, setBranchName] = useState("");
  const [branchAddr, setBranchAddr] = useState("");
  const [branchLat, setBranchLat] = useState(23.7925);
  const [branchLng, setBranchLng] = useState(90.4078);
  const [branchRadius, setBranchRadius] = useState(400);

  // Notification channels & Slack test state
  const [slackUrl, setSlackUrl] = useState(
    notificationChannels?.slackWebhookUrl ||
      "https://hooks.slack.com/services/octesy-hr-alerts",
  );
  const [slackStatus, setSlackStatus] = useState<
    "sending" | "live" | "queued_local" | "queued_offline" | null
  >(null);

  React.useEffect(() => {
    setActiveSubTab(focusSection);
  }, [focusSection]);

  React.useEffect(() => {
    setCompanyName(workspaceSettings.companyName);
    setCompanyLogoDataUrl(workspaceSettings.companyLogoDataUrl || "");
    setAccentColor(workspaceSettings.accentColor || "");
    setNavbarColor(workspaceSettings.navbarColor || "");
    setDefaultHolidayCountry(workspaceSettings.defaultHolidayCountry);
    setIdleAlertMinutes(workspaceSettings.idleAlertMinutes);
    setLowHoursThreshold(workspaceSettings.lowHoursThreshold);
    setEnforceGeofence(workspaceSettings.enforceGeofence);
    setAutoEmailTardiness(workspaceSettings.autoEmailTardiness);
    setRequireOtPreApproval(
      Boolean(workspaceSettings.requireOtPreApproval ?? true),
    );
    setAdminLockEnabled(Boolean(workspaceSettings.adminLockEnabled ?? false));
    setLanguage(workspaceSettings.language || "en");
  }, [workspaceSettings]);

  const targetAccessUser =
    employees.find((e) => e.uid === selectedAccessUid) ||
    employees[0] ||
    profile;
  const targetUserPerms: PermissionKey[] =
    accessControlMap[targetAccessUser.uid] ||
    DEFAULT_ROLE_PERMISSIONS[targetAccessUser.role];

  const filteredAuditLogs = useMemo(() => {
    if (auditCategoryFilter === "all") return auditLogs;
    return auditLogs.filter((entry) => entry.category === auditCategoryFilter);
  }, [auditLogs, auditCategoryFilter]);

  const handleSetAdminPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newAdminPin.length < 4 || newAdminPin.length > 8) {
      setPinStatus("length_error");
      return;
    }
    const hashed = await hashAdminPin(newAdminPin);
    window.localStorage.setItem(ADMIN_PIN_STORAGE_KEY, hashed);
    setNewAdminPin("");
    setAdminLockEnabled(true);
    onUpdateWorkspaceSettings({ adminLockEnabled: true });
    setPinStatus("saved");
  };

  const handleAddBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchName.trim() || !onSaveOffices) return;
    const next: OfficeBranch = {
      id: `branch_${Date.now()}`,
      name: branchName.trim(),
      address: branchAddr.trim() || "Bangladesh Project Site",
      lat: branchLat,
      lng: branchLng,
      radiusMeters: Math.max(50, branchRadius),
      active: true,
    };
    onSaveOffices([...offices, next]);
    setBranchName("");
    setBranchAddr("");
  };

  const handleTestSlackDispatch = async () => {
    setSlackStatus("sending");
    onUpdateNotificationChannels?.({ slackWebhookUrl: slackUrl.trim() });
    try {
      const resp = await fetch("/api/notify/slack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          webhookUrl: slackUrl.trim(),
          text: `[Counted HR Dispatch] Attendance & OT digest test sent by ${profile.displayName} (${companyName}).`,
        }),
      });
      if (resp.ok) {
        setSlackStatus("live");
        onDispatchChannelTest?.("slack", "Live Slack Webhook Test");
      } else {
        setSlackStatus("queued_local");
        onDispatchChannelTest?.("slack", "Slack Test Queued");
      }
    } catch {
      setSlackStatus("queued_offline");
    }
  };

  const handleDownloadDesktopLauncher = () => {
    const appOrigin =
      typeof window !== "undefined"
        ? window.location.origin
        : "http://127.0.0.1:3000";
    const electronScript = `// Counted Desktop Shell (.exe) — Powered by Octesy
// Embedded server, zero auto-DevTools, Tray & PowerMonitor IPC, GitHub Releases autoUpdater
const { app, BrowserWindow, Tray, Menu, powerMonitor, nativeImage, ipcMain, shell } = require('electron');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

let autoUpdater = null;
try { ({ autoUpdater } = require('electron-updater')); } catch {}

let mainWindow = null;
let tray = null;
let localServer = null;

function createWindow() {
  const preloadPath = path.join(__dirname, 'preload.cjs');
  mainWindow = new BrowserWindow({
    width: 1380,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    title: 'Counted — Every One. Every hour.',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      ...(fs.existsSync(preloadPath) ? { preload: preloadPath } : {}),
    },
  });
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://') || url.startsWith('mailto:')) shell.openExternal(url);
    return { action: 'deny' };
  });

  const distIndex = path.join(__dirname, 'dist', 'index.html');
  if (app.isPackaged && fs.existsSync(distIndex)) {
    const server = http.createServer((req, res) => {
      const p = (req.url || '/').split('?')[0];
      const file = p === '/' ? distIndex : path.join(__dirname, 'dist', p);
      fs.createReadStream(fs.existsSync(file) && !fs.statSync(file).isDirectory() ? file : distIndex).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      localServer = server;
      mainWindow.loadURL('http://127.0.0.1:' + server.address().port);
    });
  } else {
    mainWindow.loadURL('${appOrigin}');
  }

  setInterval(() => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('counted:os-idle', { idleSeconds: powerMonitor.getSystemIdleTime(), locked: false });
    }
  }, 5000);
  powerMonitor.on('lock-screen', () => mainWindow?.webContents.send('counted:os-idle', { idleSeconds: 9999, locked: true }));
  powerMonitor.on('unlock-screen', () => mainWindow?.webContents.send('counted:os-idle', { idleSeconds: 0, locked: false }));
}

ipcMain.handle('counted:get-version', () => app.getVersion());
ipcMain.handle('counted:check-updates', async () => {
  if (!autoUpdater || !app.isPackaged) return { ok: false, state: 'dev', message: 'Runs in packaged .exe' };
  await autoUpdater.checkForUpdates();
  return { ok: true, state: 'checking' };
});
ipcMain.handle('counted:install-update', () => { if (autoUpdater && app.isPackaged) autoUpdater.quitAndInstall(); return false; });

app.whenReady().then(() => {
  if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: true });
  createWindow();
  tray = new Tray(nativeImage.createEmpty());
  tray.setToolTip('Counted — Powered by Octesy');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Clock ON Terminal', click: () => { mainWindow?.show(); mainWindow?.webContents.send('counted:tray-action', 'clock-in'); } },
    { label: 'Clock OUT Shift', click: () => { mainWindow?.show(); mainWindow?.webContents.send('counted:tray-action', 'clock-out'); } },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]));
  if (autoUpdater && app.isPackaged) autoUpdater.checkForUpdatesAndNotify().catch(() => {});
});
app.on('window-all-closed', () => { localServer?.close(); if (process.platform !== 'darwin') app.quit(); });
`;
    const blob = new Blob([electronScript], {
      type: "text/javascript;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "main.cjs";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPreloadScript = () => {
    const preloadScript = `// preload.cjs — Secure IPC bridge for Counted Desktop (.exe)
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('countedDesktop', {
  isElectron: true,
  platform: process.platform,
  getAppVersion: () => ipcRenderer.invoke('counted:get-version'),
  checkForUpdates: () => ipcRenderer.invoke('counted:check-updates'),
  installUpdate: () => ipcRenderer.invoke('counted:install-update'),
  onTrayAction: (cb) => {
    const h = (_e, a) => cb(a);
    ipcRenderer.on('counted:tray-action', h);
    return () => ipcRenderer.removeListener('counted:tray-action', h);
  },
  onOsIdleUpdate: (cb) => {
    const h = (_e, p) => cb(p);
    ipcRenderer.on('counted:os-idle', h);
    return () => ipcRenderer.removeListener('counted:os-idle', h);
  },
  onUpdateStatus: (cb) => {
    const h = (_e, s) => cb(s);
    ipcRenderer.on('counted:updater-status', h);
    return () => ipcRenderer.removeListener('counted:updater-status', h);
  },
});
`;
    const blob = new Blob([preloadScript], {
      type: "text/javascript;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "preload.cjs";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadBuilderConfig = () => {
    const builderJson = JSON.stringify(
      {
        appId: "com.octesy.counted",
        productName: "Counted",
        directories: { output: "release" },
        files: [
          "dist/**/*",
          "main.cjs",
          "preload.cjs",
          "public/pwa-512x512.png",
          "public/pwa-192x192.png",
        ],
        extraMetadata: { main: "main.cjs" },
        publish: [
          {
            provider: "github",
            owner: "octesy",
            repo: "counted-attendance-app",
            releaseType: "release",
          },
        ],
        win: {
          target: [{ target: "nsis", arch: ["x64"] }],
          icon: "public/pwa-512x512.png",
          artifactName: "Counted-Setup-${version}.exe",
        },
      },
      null,
      2,
    );
    const blob = new Blob([builderJson], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "electron-builder.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCheckDesktopUpdates = async () => {
    const bridge = window.countedDesktop;
    if (!bridge) {
      setUpdaterStatus({
        state: "dev",
        message: tr(
          "Running in web browser — GitHub Releases auto-updater activates inside the packaged .exe.",
          "ওয়েব ব্রাউজারে চলছে — গিটহাব রিলিজ অটো-আপডেটার প্যাকেজড .exe ফাইলে কাজ করে।",
        ),
      });
      return;
    }
    const res = await bridge.checkForUpdates();
    setUpdaterStatus({
      state: (res.state as DesktopUpdaterStatus["state"]) || "checking",
      version: res.version,
      message: res.message,
    });
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPolicy(true);
    try {
      await onUpdateShiftPolicy({
        graceMinutes,
        overtimeMultiplier,
        latePenaltyThreshold,
        geofenceRadiusMeters,
      });
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleLogoFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setLogoError(null);
    setLogoUploading(true);
    try {
      const processedUrl = await processLogoUploadFile(file);
      setCompanyLogoDataUrl(processedUrl);
      onUpdateWorkspaceSettings({ companyLogoDataUrl: processedUrl });
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      if (code === "INVALID_FORMAT") {
        setLogoError(
          tr(
            "Only PNG or JPG image files are allowed.",
            "শুধুমাত্র PNG বা JPG ইমেজ ফাইল আপলোড করা যাবে।",
          ),
        );
      } else if (code === "FILE_TOO_LARGE") {
        setLogoError(
          tr(
            "Logo file must be smaller than 5 MB.",
            "লোগো ফাইল ৫ মেগাবাইটের কম হতে হবে।",
          ),
        );
      } else {
        setLogoError(
          tr(
            "Could not read the selected image file.",
            "নির্বাচিত ইমেজ ফাইলটি পড়া যায়নি।",
          ),
        );
      }
    } finally {
      setLogoUploading(false);
    }
  };

  const handleRemoveLogo = () => {
    setLogoError(null);
    setCompanyLogoDataUrl("");
    onUpdateWorkspaceSettings({ companyLogoDataUrl: "" });
  };

  const handleSelectAccentColor = (hex: string) => {
    setAccentColor(hex);
    onUpdateWorkspaceSettings({ accentColor: hex });
  };

  const handleSelectNavbarColor = (hex: string) => {
    setNavbarColor(hex);
    onUpdateWorkspaceSettings({ navbarColor: hex });
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateWorkspaceSettings({
      companyName: companyName.trim() || "Octesy Bangladesh Ltd.",
      companyLogoDataUrl,
      accentColor,
      navbarColor,
      defaultHolidayCountry,
      idleAlertMinutes,
      lowHoursThreshold,
      enforceGeofence,
      autoEmailTardiness,
      requireOtPreApproval,
      adminLockEnabled,
      language,
    });
  };

  const rbacColumns: ResizableColumn<UserProfile>[] = useMemo(
    () => [
      {
        id: "user",
        label: tr("User", "ব্যবহারকারী"),
        defaultWidth: 185,
        minWidth: 140,
        renderCell: (emp) => (
          <div className="min-w-0">
            <div className="font-medium text-zinc-950 dark:text-white truncate">
              {emp.displayName}
            </div>
            <div className="text-xs font-mono text-zinc-500">
              {emp.employeeCode}
            </div>
          </div>
        ),
      },
      {
        id: "department",
        label: tr("Department", "বিভাগ"),
        defaultWidth: 150,
        minWidth: 110,
        renderCell: (emp) => (
          <span className="text-xs text-zinc-600 dark:text-zinc-300 truncate block">
            {formatDept(emp.department)}
          </span>
        ),
      },
      {
        id: "role",
        label: tr("Role", "ভূমিকা"),
        defaultWidth: 120,
        minWidth: 95,
        renderCell: (emp) =>
          isAdmin ? (
            <select
              value={emp.role}
              onChange={(e) =>
                void onUpdateUserRole(emp.uid, e.target.value as UserRole)
              }
              className="w-full px-2 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs font-medium text-zinc-900 dark:text-white"
            >
              <option value="employee">{formatRole("employee")}</option>
              <option value="manager">{formatRole("manager")}</option>
              <option value="admin">{formatRole("admin")}</option>
            </select>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs text-zinc-700 dark:text-zinc-300">
              <Shield className="w-3 h-3 text-zinc-400" />
              {formatRole(emp.role)}
            </span>
          ),
      },
      {
        id: "perms",
        label: tr("Permissions", "অনুমতি"),
        defaultWidth: 150,
        minWidth: 125,
        align: "right",
        renderCell: (emp) => {
          const isSelected = emp.uid === targetAccessUser.uid;
          const permCount = (
            accessControlMap[emp.uid] || DEFAULT_ROLE_PERMISSIONS[emp.role]
          ).length;
          return (
            <button
              type="button"
              onClick={() => setSelectedAccessUid(emp.uid)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                isSelected
                  ? "bg-teal-700 border-teal-700 text-white"
                  : "border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
              }`}
            >
              {tr("Configure", "বিন্যাস")} ({formatNum(permCount)}/
              {formatNum(PERMISSION_CATALOG.length)})
            </button>
          );
        },
      },
    ],
    [
      isAdmin,
      targetAccessUser.uid,
      accessControlMap,
      tr,
      formatNum,
      formatDept,
      formatRole,
    ],
  );

  const auditColumns: ResizableColumn<AuditLogEntry>[] = useMemo(
    () => [
      {
        id: "timestamp",
        label: tr("Timestamp (BST)", "সময় (BST)"),
        defaultWidth: 170,
        minWidth: 145,
        renderCell: (entry) => (
          <span className="font-mono text-xs text-zinc-500 tabular-nums whitespace-nowrap">
            {formatNum(entry.timestampIso.slice(0, 19).replace("T", " "))}
          </span>
        ),
      },
      {
        id: "actor",
        label: tr("Actor", "সম্পাদক"),
        defaultWidth: 185,
        minWidth: 135,
        renderCell: (entry) => (
          <span className="text-xs font-medium text-zinc-900 dark:text-white whitespace-nowrap">
            {entry.actorName}{" "}
            <span className="font-mono text-[10px] text-zinc-400">
              ({formatRole(entry.actorRole)})
            </span>
          </span>
        ),
      },
      {
        id: "category",
        label: tr("Category", "বিভাগ"),
        defaultWidth: 115,
        minWidth: 95,
        renderCell: (entry) => (
          <span className="font-mono uppercase text-[11px] text-teal-700 dark:text-teal-400">
            {isBn
              ? AUDIT_CATEGORY_BN[entry.category] || entry.category
              : entry.category}
          </span>
        ),
      },
      {
        id: "action",
        label: tr("Action", "কার্যক্রম"),
        defaultWidth: 260,
        minWidth: 180,
        renderCell: (entry) => (
          <span className="text-xs text-zinc-800 dark:text-zinc-200">
            {entry.action}
          </span>
        ),
      },
      {
        id: "target",
        label: tr("Target", "লক্ষ্য"),
        defaultWidth: 220,
        minWidth: 150,
        renderCell: (entry) => (
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {entry.targetLabel}
          </span>
        ),
      },
    ],
    [isBn, tr, formatNum, formatRole],
  );

  const unreadAlertsCount = alerts.filter((a) => a.status === "unread").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setActiveSubTab("access")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              activeSubTab === "access"
                ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{tr("Access & 2FA Lock", "অ্যাক্সেস ও টু-এফএ লক")}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab("settings")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              activeSubTab === "settings"
                ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>
              {tr("Branches, Language & .exe", "শাখা, ভাষা ও ডেস্কটপ .exe")}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab("alerts")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              activeSubTab === "alerts"
                ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
            }`}
          >
            <BellRing className="w-3.5 h-3.5" />
            <span>
              {tr(
                `Messaging & Alerts (${unreadAlertsCount})`,
                `বার্তা ও সতর্কতা (${formatNum(unreadAlertsCount)})`,
              )}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab("audit")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              activeSubTab === "audit"
                ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>
              {tr(
                `Audit Log (${auditLogs.length})`,
                `অডিট লগ (${formatNum(auditLogs.length)})`,
              )}
            </span>
          </button>
        </div>

        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          {tr("Signed in as", "সাইন-ইন করেছেন")}{" "}
          <strong className="text-zinc-900 dark:text-white">
            {profile.displayName}
          </strong>{" "}
          · <span className="font-mono">{formatRole(profile.role)}</span>
        </span>
      </div>

      {/* SECTION 1: RBAC + ADMIN 2FA PIN LOCK */}
      {activeSubTab === "access" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-6 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <UserCog className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                  <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                    {tr(
                      "User Roles & Account Scope",
                      "ব্যবহারকারীর ভূমিকা ও অ্যাকাউন্ট পরিধি",
                    )}
                  </h3>
                </div>
                <span className="text-xs font-mono text-zinc-500 tabular-nums">
                  {tr(
                    `${employees.length} accounts`,
                    `${formatNum(employees.length)}টি অ্যাকাউন্ট`,
                  )}
                </span>
              </div>

              <ResizableDataTable
                tableId="rbac_users_v1"
                rows={employees}
                rowKey={(emp) => emp.uid}
                columns={rbacColumns}
                rowClassName={(emp) =>
                  emp.uid === targetAccessUser.uid
                    ? "bg-teal-50/50 dark:bg-teal-950/20"
                    : ""
                }
              />
            </section>

            <section className="lg:col-span-6 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-100 dark:border-zinc-800">
                <div>
                  <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                    {tr("Access Control:", "অ্যাক্সেস কন্ট্রোল:")}{" "}
                    {targetAccessUser.displayName}
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {targetAccessUser.designation} ·{" "}
                    {formatDept(targetAccessUser.department)} ·{" "}
                    {tr("Role:", "ভূমিকা:")}{" "}
                    <span className="font-medium">
                      {formatRole(targetAccessUser.role)}
                    </span>
                  </p>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() =>
                      onResetUserPermissions(
                        targetAccessUser.uid,
                        targetAccessUser.role,
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{tr("Reset Defaults", "ডিফল্ট রিসেট")}</span>
                  </button>
                )}
              </div>

              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {PERMISSION_CATALOG.map((perm) => {
                  const granted = targetUserPerms.includes(perm.key);
                  const bnCopy = PERM_BN[perm.key];
                  return (
                    <div
                      key={perm.key}
                      className="py-3 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-zinc-950 dark:text-white">
                          {isBn && bnCopy ? bnCopy.label : perm.label}
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {isBn && bnCopy
                            ? bnCopy.description
                            : perm.description}
                        </div>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={granted}
                        disabled={!isAdmin}
                        onClick={() =>
                          onToggleUserPermission(targetAccessUser.uid, perm.key)
                        }
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors disabled:opacity-50 ${
                          granted
                            ? "bg-teal-600"
                            : "bg-zinc-300 dark:bg-zinc-700"
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                            granted ? "translate-x-5" : "translate-x-0"
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* 2FA Admin Security PIN Lock */}
          <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <div>
                  <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                    {tr(
                      "2FA / Admin PIN Lock (Payroll & BEFTN Protection)",
                      "টু-এফএ / অ্যাডমিন পিন লক (বেতন ও ব্যাংক ফাইল সুরক্ষা)",
                    )}
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {tr(
                      "Require a 4–8 digit PIN before opening BDT salary sheets or downloading bank advice files.",
                      "বিডিটি বেতন শিট খোলা বা ব্যাংক অ্যাডভাইস ফাইল ডাউনলোডের আগে ৪–৮ সংখ্যার পিন যাচাই বাধ্যতামূলক করুন।",
                    )}
                  </p>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!isAdmin}
                  checked={adminLockEnabled}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setAdminLockEnabled(checked);
                    onUpdateWorkspaceSettings({ adminLockEnabled: checked });
                  }}
                  className="rounded border-zinc-300 text-teal-600"
                />
                <span>
                  {adminLockEnabled
                    ? tr("Lock Active on Payroll", "পেরোলে পিন লক সক্রিয়")
                    : tr("Lock Disabled", "পিন লক নিষ্ক্রিয়")}
                </span>
              </label>
            </div>

            <form
              onSubmit={handleSetAdminPin}
              className="flex flex-wrap items-center gap-3 text-xs"
            >
              <input
                type="password"
                inputMode="numeric"
                value={newAdminPin}
                onChange={(e) =>
                  setNewAdminPin(e.target.value.replace(/\D/g, "").slice(0, 8))
                }
                placeholder={tr(
                  "Set or update 4–8 digit PIN...",
                  "৪–৮ সংখ্যার পিন লিখুন বা হালনাগাদ করুন...",
                )}
                className="w-60 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={!isAdmin}
                className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold disabled:opacity-50"
              >
                {tr("Save Admin PIN", "অ্যাডমিন পিন সংরক্ষণ")}
              </button>
              {pinStatus && (
                <span className="text-teal-700 dark:text-teal-400 font-medium">
                  {pinStatus === "length_error"
                    ? tr(
                        "PIN must be 4–8 numeric digits.",
                        "পিন অবশ্যই ৪ থেকে ৮ সংখ্যার হতে হবে।",
                      )
                    : tr(
                        "Admin 2FA PIN updated and lock activated for Payroll.",
                        "অ্যাডমিন টু-এফএ পিন হালনাগাদ হয়েছে এবং পেরোল লক সক্রিয় হয়েছে।",
                      )}
                </span>
              )}
            </form>
          </section>
        </div>
      )}

      {/* SECTION 2: BRANCHES, LANGUAGE, OT CAPS & DESKTOP .EXE */}
      {activeSubTab === "settings" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-6 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <Settings className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                {tr(
                  "Organization, Language & Tracking Rules",
                  "প্রতিষ্ঠান, ভাষা ও ট্র্যাকিং নিয়মাবলি",
                )}
              </h3>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Organization Name", "প্রতিষ্ঠানের নাম")}
                  </label>
                  <input
                    type="text"
                    disabled={!isAdmin}
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    <Languages className="w-3.5 h-3.5 inline mr-1" />
                    {tr(
                      "Interface & Payslip Language",
                      "ইন্টারফেস ও পে-স্লিপের ভাষা",
                    )}
                  </label>
                  <select
                    value={language}
                    onChange={(e) => {
                      const nextLang = e.target.value as LanguageCode;
                      setLanguage(nextLang);
                      onUpdateWorkspaceSettings({ language: nextLang });
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                  >
                    <option value="en">
                      {tr("English (International)", "ইংরেজি (আন্তর্জাতিক)")}
                    </option>
                    <option value="bn">বাংলা (Bangla Bilingual)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Holiday Calendar", "ছুটির ক্যালেন্ডার")}
                  </label>
                  <select
                    disabled={!isAdmin}
                    value={defaultHolidayCountry}
                    onChange={(e) => setDefaultHolidayCountry(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                  >
                    {COUNTRY_HOLIDAY_OPTIONS.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Idle Alert (mins)", "নিষ্ক্রিয় সতর্কতা (মিনিট)")}
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    disabled={!isAdmin}
                    value={idleAlertMinutes}
                    onChange={(e) =>
                      setIdleAlertMinutes(Number(e.target.value))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Low Hours Rule (hrs)", "কম কর্মঘণ্টার সীমা (ঘণ্টা)")}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    disabled={!isAdmin}
                    value={lowHoursThreshold}
                    onChange={(e) =>
                      setLowHoursThreshold(Number(e.target.value))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Top Navbar Logo (PNG/JPG) & Theme Color Controls */}
              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-white">
                    <Palette className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span>
                      {tr(
                        "Top Navbar Logo & Theme Colors",
                        "টপ ন্যাভবার লোগো ও থিম কালার",
                      )}
                    </span>
                  </div>
                  {(accentColor || navbarColor || companyLogoDataUrl) &&
                    isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setAccentColor("");
                          setNavbarColor("");
                          setCompanyLogoDataUrl("");
                          setLogoError(null);
                          onUpdateWorkspaceSettings({
                            accentColor: "",
                            navbarColor: "",
                            companyLogoDataUrl: "",
                          });
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>{tr("Reset Branding", "রিসেট")}</span>
                      </button>
                    )}
                </div>

                {/* Upload Company Logo (PNG / JPG) */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                      {tr(
                        "Navbar Logo (PNG or JPG)",
                        "ন্যাভবার লোগো (PNG বা JPG)",
                      )}
                    </span>
                    <span className="text-[11px] text-zinc-400">
                      {tr(
                        "Shown beside company name · Capped at 24×96px",
                        "কোম্পানির নামের পাশে · সর্বোচ্চ ২৪×৯৬px",
                      )}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      {companyLogoDataUrl ? (
                        <img
                          src={companyLogoDataUrl}
                          alt={companyName || "Company Logo"}
                          className="h-6 max-w-[96px] w-auto object-contain rounded-sm shrink-0 border border-zinc-200/70 dark:border-zinc-700/70"
                        />
                      ) : (
                        <div className="h-6 w-6 rounded border border-dashed border-zinc-300 dark:border-zinc-700 flex items-center justify-center text-zinc-400 shrink-0">
                          <ImagePlus className="w-3.5 h-3.5" />
                        </div>
                      )}
                      <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
                        {companyName.trim() || "Octesy Bangladesh Ltd."}
                      </span>
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <input
                          ref={logoInputRef}
                          type="file"
                          accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                          onChange={handleLogoFileChange}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={logoUploading}
                          onClick={() => logoInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 disabled:opacity-50"
                        >
                          <Upload className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                          <span>
                            {logoUploading
                              ? tr("Processing...", "প্রসেসিং...")
                              : tr("Upload Logo", "লোগো আপলোড")}
                          </span>
                        </button>
                        {companyLogoDataUrl && (
                          <button
                            type="button"
                            onClick={handleRemoveLogo}
                            title={tr("Remove Logo", "লোগো সরান")}
                            className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {logoError && (
                    <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                      {logoError}
                    </p>
                  )}
                </div>

                {/* Color Choosers: Primary Brand Accent + Top Navbar Background */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                        {tr("Brand Accent Color", "ব্র্যান্ড অ্যাকসেন্ট কালার")}
                      </span>
                      {accentColor && isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleSelectAccentColor("")}
                          className="text-[10px] font-medium text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                        >
                          {tr("Default", "ডিফল্ট")}
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {BRAND_COLOR_PRESETS.map((preset) => {
                        const selected =
                          accentColor.toLowerCase() ===
                          preset.hex.toLowerCase();
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            disabled={!isAdmin}
                            title={tr(preset.labelEn, preset.labelBn)}
                            aria-label={preset.labelEn}
                            onClick={() => handleSelectAccentColor(preset.hex)}
                            className={`w-6 h-6 rounded-full border border-white dark:border-zinc-800 shadow-xs flex items-center justify-center transition-transform hover:scale-110 disabled:opacity-60 ${preset.swatchClass} ${
                              selected
                                ? "ring-2 ring-zinc-900 dark:ring-white ring-offset-1 dark:ring-offset-zinc-950"
                                : ""
                            }`}
                          >
                            {selected && (
                              <Check className="w-3 h-3 text-white" />
                            )}
                          </button>
                        );
                      })}
                      <label
                        title={tr("Custom Hex Color", "কাস্টম কালার বেছে নিন")}
                        className="inline-flex items-center cursor-pointer"
                      >
                        <input
                          type="color"
                          disabled={!isAdmin}
                          value={accentColor || DEFAULT_BRAND_ACCENT_HEX}
                          onChange={(e) =>
                            handleSelectAccentColor(e.target.value)
                          }
                          className="w-6 h-6 rounded-full border border-zinc-300 dark:border-zinc-700 bg-transparent cursor-pointer p-0 overflow-hidden disabled:opacity-60"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                        {tr("Top Navbar Color", "টপ ন্যাভবার কালার")}
                      </span>
                      {navbarColor && isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleSelectNavbarColor("")}
                          className="text-[10px] font-medium text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                        >
                          {tr("Default", "ডিফল্ট")}
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {NAVBAR_COLOR_PRESETS.map((preset) => {
                        const selected =
                          navbarColor.toLowerCase() ===
                          preset.hex.toLowerCase();
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            disabled={!isAdmin}
                            title={tr(preset.labelEn, preset.labelBn)}
                            aria-label={preset.labelEn}
                            onClick={() => handleSelectNavbarColor(preset.hex)}
                            className={`w-6 h-6 rounded-full border border-zinc-300 dark:border-zinc-700 shadow-xs flex items-center justify-center transition-transform hover:scale-110 disabled:opacity-60 ${preset.swatchClass} ${
                              selected
                                ? "ring-2 ring-teal-600 dark:ring-teal-400 ring-offset-1 dark:ring-offset-zinc-950"
                                : ""
                            }`}
                          >
                            {selected && (
                              <Check
                                className={`w-3 h-3 ${
                                  preset.id === "default" ||
                                  preset.id === "mist"
                                    ? "text-zinc-900 dark:text-white"
                                    : "text-white"
                                }`}
                              />
                            )}
                          </button>
                        );
                      })}
                      <label
                        title={tr(
                          "Custom Navbar Color",
                          "কাস্টম ন্যাভবার কালার",
                        )}
                        className="inline-flex items-center cursor-pointer"
                      >
                        <input
                          type="color"
                          disabled={!isAdmin}
                          value={navbarColor || "#09090b"}
                          onChange={(e) =>
                            handleSelectNavbarColor(e.target.value)
                          }
                          className="w-6 h-6 rounded-full border border-zinc-300 dark:border-zinc-700 bg-transparent cursor-pointer p-0 overflow-hidden disabled:opacity-60"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-1 text-xs">
                <label className="flex items-center justify-between p-3 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                  <span className="text-zinc-700 dark:text-zinc-200 font-medium">
                    {tr(
                      "Enforce Office Geolocation Verification on Clock ON",
                      "ক্লক অন করার সময় অফিস জিওলোকেশন যাচাই বাধ্যতামূলক করুন",
                    )}
                  </span>
                  <input
                    type="checkbox"
                    disabled={!isAdmin}
                    checked={enforceGeofence}
                    onChange={(e) => setEnforceGeofence(e.target.checked)}
                    className="rounded border-zinc-300 text-teal-600"
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                  <span className="text-zinc-700 dark:text-zinc-200 font-medium">
                    {tr(
                      "Require Manager Pre-Approval for Overtime BDT Payout",
                      "ওভারটাইম বিডিটি পেমেন্টের জন্য ম্যানেজারের পূর্বানুমোদন বাধ্যতামূলক করুন",
                    )}
                  </span>
                  <input
                    type="checkbox"
                    disabled={!isAdmin}
                    checked={requireOtPreApproval}
                    onChange={(e) => setRequireOtPreApproval(e.target.checked)}
                    className="rounded border-zinc-300 text-teal-600"
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                  <span className="text-zinc-700 dark:text-zinc-200 font-medium">
                    {tr(
                      "Automated Tardiness Notices",
                      "স্বয়ংক্রিয় বিলম্ব সতর্কতা",
                    )}
                  </span>
                  <input
                    type="checkbox"
                    disabled={!isAdmin}
                    checked={autoEmailTardiness}
                    onChange={(e) => setAutoEmailTardiness(e.target.checked)}
                    className="rounded border-zinc-300 text-teal-600"
                  />
                </label>
              </div>

              {isAdmin && (
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  {tr("Save Workspace Settings", "ওয়ার্কস্পেস সেটিংস সংরক্ষণ")}
                </button>
              )}
            </form>
          </section>

          {/* Shift Policy & Department OT Budget Caps */}
          <section className="lg:col-span-6 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <SlidersHorizontal className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                {tr(
                  "Shift Policy & Department OT Budget Caps (BDT)",
                  "শিফট নীতিমালা ও বিভাগীয় ওভারটাইম বাজেট সীমা (BDT)",
                )}
              </h3>
            </div>

            <form onSubmit={handleSavePolicy} className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                    {tr("Grace (m)", "ছাড় (মি.)")}
                  </label>
                  <input
                    type="number"
                    value={graceMinutes}
                    onChange={(e) => setGraceMinutes(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                    {tr("OT Mult", "ওটি গুণক")}
                  </label>
                  <input
                    type="number"
                    step="0.25"
                    value={overtimeMultiplier}
                    onChange={(e) =>
                      setOvertimeMultiplier(Number(e.target.value))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                    {tr("Late Thresh", "বিলম্ব সীমা")}
                  </label>
                  <input
                    type="number"
                    value={latePenaltyThreshold}
                    onChange={(e) =>
                      setLatePenaltyThreshold(Number(e.target.value))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                    {tr("Radius (m)", "ব্যাসার্ধ (মি.)")}
                  </label>
                  <input
                    type="number"
                    value={geofenceRadiusMeters}
                    onChange={(e) =>
                      setGeofenceRadiusMeters(Number(e.target.value))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                  />
                </div>
              </div>
              {isAdmin && (
                <button
                  type="submit"
                  disabled={savingPolicy}
                  className="w-full py-2 rounded-lg bg-zinc-950 dark:bg-zinc-800 text-white text-xs font-semibold"
                >
                  {savingPolicy
                    ? tr("Saving...", "সংরক্ষণ হচ্ছে...")
                    : tr("Update Shift Policy", "শিফট নীতিমালা হালনাগাদ")}
                </button>
              )}
            </form>

            {departmentOtBudgets.length > 0 && onUpdateDeptOtBudgets && (
              <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-2 text-xs">
                <div className="font-semibold text-zinc-800 dark:text-zinc-200">
                  {tr(
                    "Monthly Department OT BDT Budget Caps",
                    "মাসিক বিভাগীয় ওভারটাইম বাজেট সীমা (BDT)",
                  )}
                </div>
                {departmentOtBudgets.map((b) => (
                  <div
                    key={b.department}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="text-zinc-600 dark:text-zinc-300 truncate">
                      {formatDept(b.department)}
                    </span>
                    <input
                      type="number"
                      step={5000}
                      min={0}
                      disabled={!isAdmin}
                      value={b.monthlyBudgetBdt}
                      onChange={(e) =>
                        onUpdateDeptOtBudgets(
                          departmentOtBudgets.map((item) =>
                            item.department === b.department
                              ? {
                                  ...item,
                                  monthlyBudgetBdt: Math.max(
                                    0,
                                    Number(e.target.value),
                                  ),
                                }
                              : item,
                          ),
                        )
                      }
                      className="w-28 px-2.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-right text-zinc-900 dark:text-white"
                    />
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Dynamic Multi-Branch Geofence Builder */}
          <section className="lg:col-span-12 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                  {tr(
                    `Multi-Branch & Client-Site Geofence Builder (${offices.length})`,
                    `বহু-শাখা ও ক্লায়েন্ট-সাইট জিওফেন্স নির্মাতা (${formatNum(offices.length)})`,
                  )}
                </h3>
              </div>
            </div>

            {isAdmin && onSaveOffices && (
              <form
                onSubmit={handleAddBranch}
                className="grid grid-cols-1 sm:grid-cols-6 gap-2.5 text-xs"
              >
                <input
                  type="text"
                  required
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  placeholder={tr("Branch / Site Name", "শাখা / সাইটের নাম")}
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white"
                />
                <input
                  type="text"
                  value={branchAddr}
                  onChange={(e) => setBranchAddr(e.target.value)}
                  placeholder={tr("Address", "ঠিকানা")}
                  className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white"
                />
                <input
                  type="number"
                  step="0.0001"
                  value={branchLat}
                  onChange={(e) => setBranchLat(Number(e.target.value))}
                  aria-label={tr("Latitude", "অক্ষাংশ")}
                  className="px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-900 dark:text-white"
                />
                <input
                  type="number"
                  step="0.0001"
                  value={branchLng}
                  onChange={(e) => setBranchLng(Number(e.target.value))}
                  aria-label={tr("Longitude", "দ্রাঘিমাংশ")}
                  className="px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-teal-700 text-white font-semibold whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {tr(
                      `Add Site (${branchRadius}m)`,
                      `সাইট যোগ (${formatNum(branchRadius)} মি.)`,
                    )}
                  </span>
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {offices.map((o) => (
                <div
                  key={o.id}
                  className="p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-zinc-950 dark:text-white truncate">
                      {o.name}
                    </div>
                    <div className="text-zinc-500 truncate">{o.address}</div>
                    <div className="font-mono text-[11px] text-zinc-400">
                      {formatNum(o.lat.toFixed(4))},{" "}
                      {formatNum(o.lng.toFixed(4))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {onSaveOffices && (
                      <>
                        <input
                          type="number"
                          min={50}
                          max={20000}
                          step={50}
                          disabled={!isAdmin}
                          value={o.radiusMeters}
                          onChange={(e) =>
                            onSaveOffices(
                              offices.map((item) =>
                                item.id === o.id
                                  ? {
                                      ...item,
                                      radiusMeters: Math.max(
                                        50,
                                        Number(e.target.value),
                                      ),
                                    }
                                  : item,
                              ),
                            )
                          }
                          className="w-20 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-right"
                        />
                        <button
                          type="button"
                          disabled={!isAdmin}
                          onClick={() =>
                            onSaveOffices(
                              offices.map((item) =>
                                item.id === o.id
                                  ? { ...item, active: !item.active }
                                  : item,
                              ),
                            )
                          }
                          className={`px-2.5 py-1 rounded font-semibold ${
                            o.active
                              ? "bg-teal-700 text-white"
                              : "border border-zinc-300 dark:border-zinc-700 text-zinc-500"
                          }`}
                        >
                          {o.active
                            ? tr("Active", "সক্রিয়")
                            : tr("Paused", "স্থগিত")}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Windows Desktop (.exe) Packaging */}
          <section className="lg:col-span-12 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Laptop className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                  {tr(
                    "Windows Desktop (.exe) Tray & Idle Hook",
                    "উইন্ডোজ ডেস্কটপ (.exe) ট্রে ও নিষ্ক্রিয়তা হুক",
                  )}
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadDesktopLauncher}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-xs font-medium whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{tr("main.cjs (Desktop)", "main.cjs (ডেস্কটপ)")}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPreloadScript}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-medium whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{tr("preload.cjs (IPC)", "preload.cjs (IPC)")}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBuilderConfig}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-medium whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {tr("electron-builder.json", "electron-builder.json")}
                  </span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {[
                {
                  label: tr(
                    `Geofences Active (${offices.filter((o) => o.active).length})`,
                    `সক্রিয় জিওফেন্স (${formatNum(offices.filter((o) => o.active).length)})`,
                  ),
                  done: offices.length > 0,
                },
                {
                  label: tr(
                    `Shift Templates (${shiftsConfiguredCount})`,
                    `শিফট টেমপ্লেট (${formatNum(shiftsConfiguredCount)})`,
                  ),
                  done: shiftsConfiguredCount > 0,
                },
                {
                  label: tr(
                    `3M Rolling Rosters (${rostersConfiguredCount})`,
                    `৩-মাসের রোলিং রোস্টার (${formatNum(rostersConfiguredCount)})`,
                  ),
                  done: rostersConfiguredCount > 0,
                },
                {
                  label: tr(
                    `Active Workforce (${employees.filter((e) => e.status === "active").length})`,
                    `সক্রিয় জনবল (${formatNum(employees.filter((e) => e.status === "active").length)})`,
                  ),
                  done: employees.some((e) => e.status === "active"),
                },
              ].map((step) => (
                <div
                  key={step.label}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                >
                  <span className="text-zinc-700 dark:text-zinc-200">
                    {step.label}
                  </span>
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${step.done ? "text-teal-600" : "text-zinc-300"}`}
                  />
                </div>
              ))}
            </div>

            {/* Commercial Distribution: Clean Onboarding, License Key & GitHub Releases Auto-Updater */}
            <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-900 dark:text-white inline-flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5 text-teal-600" />
                    {tr("Workspace Onboarding", "ওয়ার্কস্পেস সেটআপ")}
                  </span>
                  <span className="font-mono text-[11px] uppercase text-teal-700 dark:text-teal-400">
                    {setupMode === "production"
                      ? tr("Clean", "ক্লিন")
                      : tr("Demo", "ডেমো")}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {tr(
                    "Switch between a blank company setup (0 sample data) or the Bangladesh demo dataset.",
                    "খালি কোম্পানি সেটআপ (০ নমুনা ডেটা) অথবা বাংলাদেশ ডেমো ডেটাসেটের মধ্যে পরিবর্তন করুন।",
                  )}
                </p>
                {onOpenSetupWizard && (
                  <button
                    type="button"
                    onClick={onOpenSetupWizard}
                    className="w-full py-1.5 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    {tr("Open Setup Wizard", "সেটআপ উইজার্ড খুলুন")}
                  </button>
                )}
              </div>

              <div className="p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-900 dark:text-white inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                    {tr("License & 14d Trial", "লাইসেন্স ও ১৪-দিন ট্রায়াল")}
                  </span>
                  <span className="font-mono text-[11px] text-teal-700 dark:text-teal-400">
                    {trialStatus?.isLicensed
                      ? trialStatus.license?.plan.toUpperCase()
                      : `${formatNum(trialStatus?.daysRemaining ?? 14)}d`}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {trialStatus?.isLicensed
                    ? tr(
                        `Active for ${trialStatus.license?.companyName}.`,
                        `${trialStatus.license?.companyName}-এর জন্য সক্রিয়।`,
                      )
                    : tr(
                        "Activate an offline-verified Octesy license key or preview the expiry lock screen.",
                        "অফলাইন যাচাইকৃত অক্টেসি লাইসেন্স সক্রিয় করুন বা মেয়াদোত্তীর্ণ স্ক্রিন পরীক্ষা করুন।",
                      )}
                </p>
                <div className="flex items-center gap-2">
                  {onOpenLicenseModal && (
                    <button
                      type="button"
                      onClick={onOpenLicenseModal}
                      className="flex-1 py-1.5 px-3 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold"
                    >
                      {trialStatus?.isLicensed
                        ? tr("Manage", "পরিচালনা")
                        : tr("Activate", "সক্রিয় করুন")}
                    </button>
                  )}
                  {onToggleExpiredPreview && !trialStatus?.isLicensed && (
                    <button
                      type="button"
                      onClick={onToggleExpiredPreview}
                      className="py-1.5 px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300"
                    >
                      {forceTrialExpiredPreview
                        ? tr("Exit Preview", "বন্ধ")
                        : tr("Test Lock", "লক পরীক্ষা")}
                    </button>
                  )}
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-900 dark:text-white inline-flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5 text-teal-600" />
                    {tr("GitHub Auto-Updater", "গিটহাব অটো-আপডেটার")}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500">
                    v{desktopVersion}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {updaterStatus?.message ||
                    tr(
                      "Desktop .exe builds check GitHub Releases automatically via electron-updater.",
                      "ডেস্কটপ .exe বিল্ড স্বয়ংক্রিয়ভাবে গিটহাব রিলিজ থেকে আপডেট যাচাই করে।",
                    )}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCheckDesktopUpdates()}
                    className="flex-1 py-1.5 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    {tr("Check Releases", "আপডেট খুঁজুন")}
                  </button>
                  {updaterStatus?.state === "downloaded" && (
                    <button
                      type="button"
                      onClick={() =>
                        void window.countedDesktop?.installUpdate()
                      }
                      className="py-1.5 px-3 rounded-lg bg-teal-700 text-white font-semibold"
                    >
                      {tr("Restart & Update", "রিস্টার্ট ও আপডেট")}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* SECTION 3: LIVE MESSAGING DISPATCHER & ALERTS */}
      {activeSubTab === "alerts" && (
        <div className="space-y-6">
          <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <MessageSquare className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                {tr(
                  "Slack, Email & WhatsApp Alert Delivery",
                  "স্ল্যাক, ইমেইল ও হোয়াটসঅ্যাপ সতর্কতা ডেলিভারি",
                )}
              </h3>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
              <div className="lg:col-span-7 space-y-2">
                <label className="block font-medium text-zinc-600 dark:text-zinc-300">
                  {tr(
                    "Slack Incoming Webhook URL (Server-Side Dispatch via /api/notify/slack)",
                    "স্ল্যাক ইনকামিং ওয়েব-হুক ইউআরএল (/api/notify/slack-এর মাধ্যমে প্রেরিত)",
                  )}
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={slackUrl}
                    onChange={(e) => setSlackUrl(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => void handleTestSlackDispatch()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 text-white font-semibold whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{tr("Test Slack", "স্ল্যাক পরীক্ষা")}</span>
                  </button>
                </div>
                {slackStatus && (
                  <div className="text-teal-700 dark:text-teal-400 font-medium">
                    {slackStatus === "sending"
                      ? tr("Sending...", "পাঠানো হচ্ছে...")
                      : slackStatus === "live"
                        ? tr(
                            "Delivered live via /api/notify/slack.",
                            "/api/notify/slack-এর মাধ্যমে সরাসরি প্রেরিত হয়েছে।",
                          )
                        : slackStatus === "queued_local"
                          ? tr(
                              "Queued locally (replace sample URL with a live https://hooks.slack.com/services/... webhook for external delivery).",
                              "স্থানীয়ভাবে সারিবদ্ধ হয়েছে (বহিঃস্থ ডেলিভারির জন্য আসল Slack ওয়েব-হুক ব্যবহার করুন)।",
                            )
                          : tr("Queued offline.", "অফলাইনে সারিবদ্ধ হয়েছে।")}
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 space-y-2">
                <div className="font-medium text-zinc-600 dark:text-zinc-300">
                  {tr(
                    `Recent Dispatches (${deliveryLogs.length})`,
                    `সাম্প্রতিক প্রেরণ (${formatNum(deliveryLogs.length)})`,
                  )}
                </div>
                <div className="space-y-1.5 max-h-28 overflow-y-auto">
                  {deliveryLogs.slice(0, 4).map((d) => (
                    <div
                      key={d.id}
                      className="p-2 rounded bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between"
                    >
                      <span className="truncate">
                        <strong className="uppercase font-mono">
                          {d.channel}
                        </strong>{" "}
                        · {d.subject}
                      </span>
                      <span className="font-mono text-teal-700 dark:text-teal-400">
                        {formatStatus(d.status)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <BellRing className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <div>
                  <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                    {tr(
                      "Automated Tardiness & Inactivity Queue",
                      "স্বয়ংক্রিয় বিলম্ব ও নিষ্ক্রিয়তা কিউ",
                    )}
                  </h2>
                </div>
              </div>

              {isManagerOrAdmin && (
                <button
                  type="button"
                  onClick={() => void onTriggerTestAlert()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-xs font-medium whitespace-nowrap"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>
                    {tr(
                      "Run Tardiness Scan & Alert",
                      "বিলম্ব স্ক্যান ও সতর্কতা চালান",
                    )}
                  </span>
                </button>
              )}
            </div>

            {alerts.length === 0 ? (
              <div className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
                {tr(
                  "No active tardiness or inactivity alerts right now.",
                  "এই মুহূর্তে কোনো সক্রিয় বিলম্ব বা নিষ্ক্রিয়তার সতর্কতা নেই।",
                )}
              </div>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {alerts.map((al) => (
                  <div
                    key={al.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span
                          className={`font-semibold font-mono text-xs ${
                            al.severity === "critical"
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-amber-600 dark:text-amber-400"
                          }`}
                        >
                          [
                          {al.severity === "critical"
                            ? tr("CRITICAL", "জরুরি")
                            : formatStatus(al.severity)}
                          ]
                        </span>
                        <span className="font-semibold text-zinc-950 dark:text-white">
                          {al.subject}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-300">
                        {al.message}
                      </p>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400">
                        {tr("Recipient:", "প্রাপক:")}{" "}
                        <span className="font-mono">{al.recipientEmail}</span> ·{" "}
                        <span>
                          {tr("Status:", "অবস্থা:")} {formatStatus(al.status)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <a
                        href={`mailto:${al.recipientEmail}?subject=${encodeURIComponent(al.subject)}&body=${encodeURIComponent(al.message)}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>{tr("Email", "ইমেইল")}</span>
                      </a>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(`${al.subject}: ${al.message}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-teal-700 dark:text-teal-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{tr("WhatsApp", "হোয়াটসঅ্যাপ")}</span>
                      </a>
                      {isManagerOrAdmin && al.status !== "resolved" && (
                        <button
                          type="button"
                          onClick={() =>
                            void onUpdateAlertStatus(al.id, "resolved")
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-medium whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{tr("Resolve", "সমাধান")}</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* SECTION 4: AUDIT LOG */}
      {activeSubTab === "audit" && (
        <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <div>
                <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                  {tr(
                    "Compliance & Administrative Audit Log",
                    "কমপ্লায়েন্স ও প্রশাসনিক অডিট লগ",
                  )}
                </h2>
              </div>
            </div>

            <select
              value={auditCategoryFilter}
              onChange={(e) => setAuditCategoryFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
            >
              <option value="all">
                {tr(
                  `All Categories (${auditLogs.length})`,
                  `সকল বিভাগ (${formatNum(auditLogs.length)})`,
                )}
              </option>
              <option value="roster">
                {tr("Roster & Shifts", "রোস্টার ও শিফট")}
              </option>
              <option value="payroll">
                {tr("Payroll & Claims", "বেতন ও দাবি")}
              </option>
              <option value="assets">{tr("IT Assets", "আইটি অ্যাসেট")}</option>
              <option value="expenses">{tr("Expenses", "খরচ")}</option>
              <option value="projects">{tr("Projects", "প্রজেক্ট")}</option>
              <option value="hr">
                {tr("HR & Performance", "এইচআর ও পারফরম্যান্স")}
              </option>
              <option value="helpdesk">{tr("Helpdesk", "হেল্পডেস্ক")}</option>
              <option value="recruitment">{tr("Recruitment", "নিয়োগ")}</option>
              <option value="access">
                {tr("Access Control", "অ্যাক্সেস কন্ট্রোল")}
              </option>
              <option value="attendance">{tr("Attendance", "উপস্থিতি")}</option>
              <option value="policy">{tr("Policies", "নীতিমালা")}</option>
            </select>
          </div>

          <ResizableDataTable
            tableId="audit_log_v1"
            rows={filteredAuditLogs}
            rowKey={(entry) => entry.id}
            columns={auditColumns}
            emptyMessage={tr(
              "No audit events recorded under this filter yet.",
              "এই ফিল্টারের অধীনে এখনও কোনো অডিট ইভেন্ট নথিভুক্ত হয়নি।",
            )}
          />
        </section>
      )}
    </div>
  );
};
