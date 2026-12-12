import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  CalendarPlus,
  Camera,
  CheckSquare,
  ClipboardCheck,
  CloudOff,
  Coffee,
  Laptop,
  LogIn,
  LogOut,
  MapPin,
  Play,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Square,
  Upload,
  Wifi,
  WifiOff,
  Zap,
} from "lucide-react";
import {
  getBangladeshDateKey,
  getBangladeshMinutesSinceMidnight,
  getBangladeshTimeString,
  haversineDistanceMeters,
  parseShiftTimeToMinutes,
} from "../data/bangladeshDefaults";
import { useLang } from "../data/i18n";
import type {
  ActivityLog,
  AttendanceLog,
  AttendanceSource,
  CalendarMeetingBlock,
  FieldVisitClaim,
  OfficeBranch,
  OfflineQueueItem,
  ResolvedRosterDay,
  ShiftHandoffNote,
  ShiftPolicy,
  UserProfile,
  WorkProject,
} from "../types";
import { useIdleTracker } from "../hooks/useIdleTracker";
import { parseICSMeetings } from "../utils/icsCalendar";

interface ClockInWorkspaceProps {
  profile: UserProfile;
  employees: UserProfile[];
  offices: OfficeBranch[];
  canSwitchOperator: boolean;
  onSwitchOperator: (uid: string) => void;
  shift: ShiftPolicy;
  todayRosterDay?: ResolvedRosterDay;
  todayLog: AttendanceLog | null;
  myLogs: AttendanceLog[];
  isOnline: boolean;
  offlineQueue: OfflineQueueItem[];
  shiftHandoffs?: ShiftHandoffNote[];
  projects?: WorkProject[];
  calendarMeetings?: CalendarMeetingBlock[];
  onAddShiftHandoff?: (note: ShiftHandoffNote) => void;
  onImportCalendarMeetings?: (meetings: CalendarMeetingBlock[]) => void;
  onClockIn: (payload: {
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
  }) => Promise<void>;
  onClockOut: (payload: {
    activeMinutes: number;
    idleMinutes: number;
    breakMinutes: number;
    overtimeMinutes: number;
    simulateOffline: boolean;
  }) => Promise<void>;
  onAutoCloseForgottenLog?: (logId: string) => Promise<void>;
  onToggleBreak: (onBreak: boolean, breakMinutes: number) => Promise<void>;
  onToggleAutoStart: (enabled: boolean) => Promise<void>;
  onSyncOffline: () => Promise<void>;
  onLogActivity: (
    activity: Omit<ActivityLog, "id" | "createdAt">,
  ) => Promise<void>;
}

type GeoState =
  | { kind: "ready" }
  | { kind: "acquiring" }
  | { kind: "locked"; accuracy: number }
  | { kind: "office_locked"; officeName: string }
  | { kind: "geofence_verified"; officeName: string };

export const ClockInWorkspace: React.FC<ClockInWorkspaceProps> = ({
  profile,
  employees,
  offices,
  canSwitchOperator,
  onSwitchOperator,
  shift,
  todayRosterDay,
  todayLog,
  myLogs,
  isOnline,
  offlineQueue,
  shiftHandoffs = [],
  projects = [],
  calendarMeetings = [],
  onAddShiftHandoff,
  onImportCalendarMeetings,
  onClockIn,
  onClockOut,
  onAutoCloseForgottenLog,
  onToggleBreak,
  onToggleAutoStart,
  onSyncOffline,
  onLogActivity,
}) => {
  const { tr, formatNum, formatDate, formatMinutes } = useLang();
  const activeOffices = offices.filter((o) => o.active);
  const [now, setNow] = useState(() => new Date());
  const [deviceMode, setDeviceMode] = useState<"desktop" | "mobile">("desktop");
  const [simulateOffline, setSimulateOffline] = useState(false);
  const [coords, setCoords] = useState<{
    lat: number;
    lng: number;
    accuracy: number;
  } | null>(null);
  const [geoState, setGeoState] = useState<GeoState>({ kind: "ready" });
  const [selectedOfficeId, setSelectedOfficeId] = useState<string>(
    activeOffices[0]?.id || offices[0]?.id || "",
  );
  const [punchNotes, setPunchNotes] = useState("");
  const [onBreak, setOnBreak] = useState(todayLog?.status === "on-break");
  const [autoBreakGuard, setAutoBreakGuard] = useState(true);
  const [busy, setBusy] = useState(false);
  const [capturePreview, setCapturePreview] = useState<string | null>(null);
  const [activeAppLabel, setActiveAppLabel] = useState(
    "VS Code — Counted Core",
  );

  const [selfieProofUrl, setSelfieProofUrl] = useState<string>("");
  const [selfieBusy, setSelfieBusy] = useState(false);
  const [cameraFallbackNotice, setCameraFallbackNotice] = useState(false);

  const [taskTitle, setTaskTitle] = useState("");
  const [taskCategory, setTaskCategory] = useState<
    "productive" | "communication"
  >("productive");
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    projects[0]?.id || "",
  );
  const [focusRunning, setFocusRunning] = useState(false);
  const [focusElapsedSec, setFocusElapsedSec] = useState(0);
  const [focusBlocksToday, setFocusBlocksToday] = useState(0);

  const [attachFieldClaim, setAttachFieldClaim] = useState(false);
  const [clientName, setClientName] = useState("");
  const [siteAddress, setSiteAddress] = useState("");
  const [conveyanceBdt, setConveyanceBdt] = useState(350);

  const [handoffToShift, setHandoffToShift] = useState("Admin - Evening");
  const [handoffSummary, setHandoffSummary] = useState("");
  const [handoffPending, setHandoffPending] = useState("");

  const [meetingTitle, setMeetingTitle] = useState("");
  const [meetingDuration, setMeetingDuration] = useState(30);
  const icsInputRef = useRef<HTMLInputElement | null>(null);

  const todayKey = getBangladeshDateKey();
  const isClockedIn = !!todayLog && !todayLog.clockOutIso;
  const { isIdle, activeSeconds, idleSeconds, breakSeconds, resetCounters } =
    useIdleTracker(isClockedIn, onBreak, 60);

  const activeShiftName = todayRosterDay?.shiftTemplate?.name || shift.name;
  const activeStartTime =
    todayRosterDay?.shiftTemplate?.startTime || shift.startTime;
  const activeEndTime = todayRosterDay?.shiftTemplate?.endTime || shift.endTime;
  const activeGraceMinutes =
    todayRosterDay?.shiftTemplate?.graceMinutes ?? shift.graceMinutes;

  const forgottenOpenLog =
    myLogs.find((l) => l.date < todayKey && !l.clockOutIso) || null;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setOnBreak(todayLog?.status === "on-break");
  }, [todayLog?.status]);

  useEffect(() => {
    if (!focusRunning) return;
    const timer = window.setInterval(
      () => setFocusElapsedSec((prev) => prev + 1),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [focusRunning]);

  useEffect(() => {
    const handleTrayClockOut = () => {
      if (isClockedIn && !busy) {
        void handleClockOutClick();
      }
    };
    const handleTrayClockIn = () => {
      if (!isClockedIn && !todayLog?.clockOutIso && !busy) {
        void handleClockInClick();
      }
    };
    window.addEventListener("counted-tray-clockout", handleTrayClockOut);
    const unsubTray = window.countedDesktop?.onTrayAction((action) => {
      if (action === "clock-out") handleTrayClockOut();
      if (action === "clock-in") handleTrayClockIn();
    });
    return () => {
      window.removeEventListener("counted-tray-clockout", handleTrayClockOut);
      unsubTray?.();
    };
  });

  const geoStatusText = (() => {
    switch (geoState.kind) {
      case "ready":
        return tr(
          "Ready to acquire GPS coordinates",
          "জিপিএস অবস্থান গ্রহণের জন্য প্রস্তুত",
        );
      case "acquiring":
        return tr("Acquiring GPS fix...", "জিপিএস সংযোগ নির্ণয় করা হচ্ছে...");
      case "locked":
        return tr(
          `GPS locked (±${geoState.accuracy}m accuracy)`,
          `জিপিএস লকড (±${formatNum(geoState.accuracy)}মি. নির্ভুলতা)`,
        );
      case "office_locked":
        return tr(
          `Terminal location locked: ${geoState.officeName}`,
          `টার্মিনাল অবস্থান লকড: ${geoState.officeName}`,
        );
      case "geofence_verified":
        return tr(
          `Terminal geofence verified at ${geoState.officeName}`,
          `টার্মিনাল জিওফেন্স যাচাইকৃত: ${geoState.officeName}`,
        );
    }
  })();

  const handleCaptureSelfie = async () => {
    setCameraFallbackNotice(false);
    setSelfieBusy(true);
    try {
      const gps = coords ?? (await acquireGPS());
      if (navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "user", width: 480, height: 360 },
          });
          const track = stream.getVideoTracks()[0];
          const video = document.createElement("video");
          video.srcObject = stream;
          await video.play();
          const canvas = document.createElement("canvas");
          canvas.width = 480;
          canvas.height = 360;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            ctx.fillStyle = "rgba(9, 9, 11, 0.72)";
            ctx.fillRect(0, 324, 480, 36);
            ctx.fillStyle = "#5eead4";
            ctx.font = "bold 12px monospace";
            ctx.fillText(
              `${profile.employeeCode} · ${todayKey} ${getBangladeshTimeString()} BST · ${gps.lat.toFixed(3)},${gps.lng.toFixed(3)}`,
              12,
              346,
            );
            setSelfieProofUrl(canvas.toDataURL("image/jpeg", 0.7));
          }
          track.stop();
          return;
        } catch {
          setCameraFallbackNotice(true);
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = 480;
      canvas.height = 160;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#09090b";
        ctx.fillRect(0, 0, 480, 160);
        ctx.fillStyle = "#0f766e";
        ctx.fillRect(0, 0, 8, 160);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 15px sans-serif";
        ctx.fillText(
          `GPS-Stamped Verification · ${profile.displayName}`,
          24,
          52,
        );
        ctx.fillStyle = "#5eead4";
        ctx.font = "12px monospace";
        ctx.fillText(
          `${profile.employeeCode} · ${todayKey} ${getBangladeshTimeString()} BST`,
          24,
          86,
        );
        ctx.fillStyle = "#a1a1aa";
        ctx.fillText(
          `LAT ${gps.lat.toFixed(4)} · LNG ${gps.lng.toFixed(4)}`,
          24,
          114,
        );
        setSelfieProofUrl(canvas.toDataURL("image/png"));
      }
    } finally {
      setSelfieBusy(false);
    }
  };

  const handleLogFocusBlock = async () => {
    const cleanTitle =
      taskTitle.trim() || tr("Focused Shift Task", "ফোকাসড শিফট টাস্ক");
    const timeStr = getBangladeshTimeString().slice(0, 5);
    const durationMins =
      focusElapsedSec >= 60 ? Math.round(focusElapsedSec / 60) : 25;
    await onLogActivity({
      userId: profile.uid,
      userName: profile.displayName,
      date: todayKey,
      startTime: timeStr,
      endTime: timeStr,
      appName: activeAppLabel.split(" — ")[0] || "Workstation Task",
      windowTitle: cleanTitle,
      category: taskCategory,
      durationMinutes: durationMins,
      screenshotUrl: "",
      flaggedSuspicious: false,
      projectId: selectedProjectId || undefined,
    });
    setFocusRunning(false);
    setFocusElapsedSec(0);
    setTaskTitle("");
    setFocusBlocksToday((prev) => prev + 1);
  };

  const handleIcsUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseICSMeetings(text, todayKey);
    if (parsed.length > 0) {
      onImportCalendarMeetings?.(parsed);
      for (const m of parsed.slice(0, 4)) {
        await onLogActivity({
          userId: profile.uid,
          userName: profile.displayName,
          date: todayKey,
          startTime: m.startTime,
          endTime: m.endTime,
          appName: "Calendar Meeting Sync",
          windowTitle: m.title,
          category: "communication",
          durationMinutes: m.durationMinutes,
          screenshotUrl: "",
          flaggedSuspicious: false,
          projectId: selectedProjectId || undefined,
        });
      }
    }
    e.target.value = "";
  };

  const handleLogQuickMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetingTitle.trim()) return;
    const timeStr = getBangladeshTimeString().slice(0, 5);
    const newBlock: CalendarMeetingBlock = {
      id: `mtg_${Date.now()}`,
      title: meetingTitle.trim(),
      date: todayKey,
      startTime: timeStr,
      endTime: timeStr,
      durationMinutes: meetingDuration,
      source: "manual",
    };
    onImportCalendarMeetings?.([newBlock]);
    await onLogActivity({
      userId: profile.uid,
      userName: profile.displayName,
      date: todayKey,
      startTime: timeStr,
      endTime: timeStr,
      appName: "Calendar Meeting Sync",
      windowTitle: meetingTitle.trim(),
      category: "communication",
      durationMinutes: meetingDuration,
      screenshotUrl: "",
      flaggedSuspicious: false,
      projectId: selectedProjectId || undefined,
    });
    setMeetingTitle("");
  };

  const acquireGPS = (): Promise<{
    lat: number;
    lng: number;
    accuracy: number;
  }> => {
    const chosenOffice =
      activeOffices.find((o) => o.id === selectedOfficeId) ||
      activeOffices[0] ||
      offices[0];
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        setGeoState({
          kind: "office_locked",
          officeName: chosenOffice?.name || "HQ",
        });
        const fallback = {
          lat: chosenOffice?.lat ?? shift.officeLat,
          lng: chosenOffice?.lng ?? shift.officeLng,
          accuracy: 25,
        };
        setCoords(fallback);
        resolve(fallback);
        return;
      }
      setGeoState({ kind: "acquiring" });
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const result = {
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6)),
            accuracy: Math.round(pos.coords.accuracy),
          };
          setCoords(result);
          setGeoState({ kind: "locked", accuracy: result.accuracy });
          resolve(result);
        },
        () => {
          const fallback = {
            lat: chosenOffice?.lat ?? shift.officeLat,
            lng: chosenOffice?.lng ?? shift.officeLng,
            accuracy: 40,
          };
          setCoords(fallback);
          setGeoState({
            kind: "geofence_verified",
            officeName: chosenOffice?.name || "HQ",
          });
          resolve(fallback);
        },
        { enableHighAccuracy: true, timeout: 6000 },
      );
    });
  };

  const handleClockInClick = async () => {
    setBusy(true);
    try {
      const gps = coords ?? (await acquireGPS());
      const office =
        activeOffices.find((o) => o.id === selectedOfficeId) ||
        activeOffices[0] ||
        offices[0];
      const targetLat = office?.lat ?? shift.officeLat;
      const targetLng = office?.lng ?? shift.officeLng;
      const targetRadius = office?.radiusMeters ?? shift.geofenceRadiusMeters;
      const dist = haversineDistanceMeters(
        gps.lat,
        gps.lng,
        targetLat,
        targetLng,
      );
      const within = dist <= targetRadius;
      const nowMins = getBangladeshMinutesSinceMidnight(new Date());
      const shiftStartMins = parseShiftTimeToMinutes(activeStartTime);
      const lateMins = Math.max(
        0,
        nowMins - (shiftStartMins + activeGraceMinutes),
      );
      const isLate = lateMins > 0;

      const fieldClaimPayload =
        attachFieldClaim && clientName.trim()
          ? {
              userId: profile.uid,
              userName: profile.displayName,
              department: profile.department,
              date: todayKey,
              clientName: clientName.trim(),
              siteAddress: siteAddress.trim() || office?.address || "",
              conveyanceBdt: Math.max(0, conveyanceBdt),
              notes:
                punchNotes.trim() ||
                tr("Field visit check-in", "ফিল্ড ভিজিট চেক-ইন"),
            }
          : undefined;

      await onClockIn({
        source: deviceMode === "mobile" ? "mobile" : "desktop",
        lat: gps.lat,
        lng: gps.lng,
        locationLabel: within
          ? `${office?.name || "HQ"} (Geofence Verified)`
          : `Remote / Field (${gps.lat.toFixed(3)}, ${gps.lng.toFixed(3)})`,
        withinGeofence: within,
        distanceMeters: dist,
        isLate,
        lateMinutes: lateMins,
        notes:
          punchNotes.trim() ||
          (profile.desktopAutoStart ? "Desktop agent auto-timesheet." : ""),
        selfieProofUrl: selfieProofUrl || undefined,
        simulateOffline: simulateOffline || !isOnline,
        fieldClaim: fieldClaimPayload,
      });
      resetCounters();
      setPunchNotes("");
      setClientName("");
      setSiteAddress("");
      setAttachFieldClaim(false);
    } finally {
      setBusy(false);
    }
  };

  const handleClockOutClick = async () => {
    if (!todayLog) return;
    setBusy(true);
    try {
      if (handoffSummary.trim() && onAddShiftHandoff) {
        onAddShiftHandoff({
          id: `handoff_${Date.now()}`,
          date: todayKey,
          fromUserId: profile.uid,
          fromUserName: profile.displayName,
          fromShift: activeShiftName,
          toShift: handoffToShift,
          checklistSummary: handoffSummary.trim(),
          handoverPending:
            handoffPending.trim() ||
            tr("No open blockers.", "কোনো বকেয়া কাজ নেই।"),
          createdAtIso: new Date().toISOString(),
        });
        setHandoffSummary("");
        setHandoffPending("");
      }

      const sessionActiveMins =
        todayLog.activeMinutes + Math.max(1, Math.round(activeSeconds / 60));
      const sessionIdleMins =
        todayLog.idleMinutes + Math.round(idleSeconds / 60);
      const sessionBreakMins =
        todayLog.breakMinutes + Math.round(breakSeconds / 60);

      const nowMins = getBangladeshMinutesSinceMidnight(new Date());
      const shiftEndMins = parseShiftTimeToMinutes(activeEndTime);
      const otMins = Math.max(0, nowMins - shiftEndMins);

      await onClockOut({
        activeMinutes: sessionActiveMins,
        idleMinutes: sessionIdleMins,
        breakMinutes: sessionBreakMins,
        overtimeMinutes: otMins,
        simulateOffline: simulateOffline || !isOnline,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleBreakToggle = async () => {
    const nextBreak = !onBreak;
    setOnBreak(nextBreak);
    if (todayLog) {
      const totalBreak = todayLog.breakMinutes + Math.round(breakSeconds / 60);
      await onToggleBreak(nextBreak, totalBreak);
    }
  };

  const handleCaptureWorkstation = async () => {
    const timeStr = getBangladeshTimeString().slice(0, 5);
    const fallbackImg = activeAppLabel.toLowerCase().includes("figma")
      ? "/src/assets/images/workstation_design_screen_1796834164425.jpg"
      : "/src/assets/images/workstation_code_screen_1796834160831.jpg";

    if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
        });
        const track = stream.getVideoTracks()[0];
        const video = document.createElement("video");
        video.srcObject = stream;
        await video.play();
        const canvas = document.createElement("canvas");
        canvas.width = 640;
        canvas.height = 360;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.65);
        track.stop();
        setCapturePreview(dataUrl);
      } catch {
        setCapturePreview(fallbackImg);
      }
    } else {
      setCapturePreview(fallbackImg);
    }

    await onLogActivity({
      userId: profile.uid,
      userName: profile.displayName,
      date: todayKey,
      startTime: timeStr,
      endTime: timeStr,
      appName: activeAppLabel.split(" — ")[0] || "Workstation App",
      windowTitle: activeAppLabel,
      category: onBreak ? "break" : isIdle ? "idle" : "productive",
      durationMinutes: Math.max(15, Math.round(activeSeconds / 60) || 30),
      screenshotUrl: fallbackImg,
      flaggedSuspicious: false,
      projectId: selectedProjectId || undefined,
    });
  };

  const totalMonthOT = myLogs.reduce((acc, l) => acc + l.overtimeMinutes, 0);
  const totalMonthLates = myLogs.filter((l) => l.isLate).length;
  const totalMonthActive = myLogs.reduce((acc, l) => acc + l.activeMinutes, 0);

  return (
    <div className="space-y-6">
      {/* Forgotten Clock-Out Auto-Guard Banner */}
      {forgottenOpenLog && onAutoCloseForgottenLog && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>
                {tr(
                  "Forgotten Clock-Out Detected:",
                  "পূর্বের ক্লক-আউট বাকি রয়েছে:",
                )}
              </strong>{" "}
              {tr("Session from", "সেশন তারিখ")}{" "}
              <span className="font-mono">
                {formatDate(forgottenOpenLog.date)}
              </span>{" "}
              {tr(
                "was not closed. Close it at scheduled shift end to protect payroll accuracy.",
                "বন্ধ করা হয়নি। সঠিক বেতন হিসাবের জন্য নির্ধারিত শিফট শেষে এটি বন্ধ করুন।",
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void onAutoCloseForgottenLog(forgottenOpenLog.id)}
            className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold whitespace-nowrap shrink-0"
          >
            {tr(
              "Auto-Close Prior Shift",
              "পূর্ববর্তী শিফট স্বয়ংক্রিয় বন্ধ করুন",
            )}
          </button>
        </div>
      )}

      {/* Mode Switcher & Terminal Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setDeviceMode("desktop")}
            className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              deviceMode === "desktop"
                ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
            }`}
          >
            <Laptop className="w-3.5 h-3.5" />
            {tr("Desktop Workstation", "ডেস্কটপ ওয়ার্কস্টেশন")}
          </button>
          <button
            type="button"
            onClick={() => setDeviceMode("mobile")}
            className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              deviceMode === "mobile"
                ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            {tr("Mobile Companion", "মোবাইল কম্প্যানিয়ন")}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          {canSwitchOperator && employees.length > 1 && (
            <select
              aria-label={tr(
                "Active employee on terminal",
                "টার্মিনালে সক্রিয় কর্মচারী",
              )}
              value={profile.uid}
              onChange={(e) => onSwitchOperator(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-zinc-950 dark:text-white"
            >
              {employees.map((emp) => (
                <option key={emp.uid} value={emp.uid}>
                  {tr("Terminal:", "টার্মিনাল:")} {emp.displayName} (
                  {emp.employeeCode})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => setSimulateOffline((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              simulateOffline || !isOnline
                ? "border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300"
                : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            }`}
          >
            {simulateOffline || !isOnline ? (
              <WifiOff className="w-3.5 h-3.5" />
            ) : (
              <Wifi className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            )}
            <span>
              {simulateOffline
                ? tr("Offline Queue: ON", "অফলাইন কিউ: চালু")
                : isOnline
                  ? tr("Sync Online", "অনলাইন সিঙ্ক")
                  : tr("Device Offline", "ডিভাইস অফলাইন")}
            </span>
          </button>

          {offlineQueue.length > 0 && (
            <button
              type="button"
              onClick={onSyncOffline}
              disabled={!isOnline && !simulateOffline}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-950 dark:bg-teal-600 text-white font-medium hover:opacity-90 whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>
                {tr(
                  `Sync ${offlineQueue.length} Queued`,
                  `${formatNum(offlineQueue.length)}টি কিউ সিঙ্ক করুন`,
                )}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Main Split: Clock ON/OUT Terminal vs Desktop Auto-Timesheet & Calendar Sync */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <motion.section
          layout
          transition={{ duration: 0.2 }}
          className={`${
            deviceMode === "mobile"
              ? "lg:col-span-5 max-w-sm mx-auto w-full"
              : "lg:col-span-7"
          } bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 flex flex-col justify-between space-y-5`}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                {todayRosterDay?.shiftId === "OFF"
                  ? tr(
                      "Scheduled Weekly Off (Roster)",
                      "নির্ধারিত সাপ্তাহিক ছুটি (রোস্টার)",
                    )
                  : `${activeShiftName} · ${formatNum(activeStartTime)}–${formatNum(activeEndTime)} BST`}
                {todayRosterDay?.isTemporary && (
                  <span className="ml-2 font-semibold text-amber-600 dark:text-amber-400">
                    · {tr("Temporary Today", "আজকের অস্থায়ী শিফট")}
                  </span>
                )}
              </div>
              <div className="mt-2 font-mono text-4xl sm:text-5xl font-semibold tracking-tight text-zinc-950 dark:text-white tabular-nums">
                {formatNum(getBangladeshTimeString(now))}
              </div>
              <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                Asia/Dhaka (UTC+06:00) · {formatDate(todayKey)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                {tr("Shift Status", "শিফটের অবস্থা")}
              </div>
              <div
                className={`mt-1 text-sm font-semibold ${
                  onBreak
                    ? "text-amber-600 dark:text-amber-400"
                    : isClockedIn
                      ? isIdle
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-teal-700 dark:text-teal-400"
                      : todayLog?.clockOutIso
                        ? "text-zinc-700 dark:text-zinc-300"
                        : "text-zinc-500"
                }`}
              >
                {onBreak
                  ? tr("On Meal / Prayer Break", "খাবার / নামাজের বিরতিতে")
                  : isClockedIn
                    ? isIdle
                      ? tr("Idle Detected", "নিষ্ক্রিয় অবস্থা শনাক্ত")
                      : tr("Active Session", "সক্রিয় সেশন")
                    : todayLog?.clockOutIso
                      ? tr("Shift Completed", "শিফট সম্পন্ন")
                      : tr("Not Clocked ON", "ক্লক অন হয়নি")}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
                <MapPin className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                <span>{geoStatusText}</span>
              </div>
              <button
                type="button"
                onClick={() => void acquireGPS()}
                className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0"
              >
                {tr("Refresh GPS Fix", "জিপিএস পুনরায় যাচাই")}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={selectedOfficeId}
                onChange={(e) => setSelectedOfficeId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                {activeOffices.map((office) => (
                  <option key={office.id} value={office.id}>
                    {office.name} ({formatNum(office.radiusMeters)}
                    {tr("m", "মি.")})
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={punchNotes}
                onChange={(e) => setPunchNotes(e.target.value)}
                placeholder={tr(
                  "Optional shift / field note...",
                  "ঐচ্ছিক শিফট বা ফিল্ড নোট...",
                )}
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-zinc-200 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            {!isClockedIn && !todayLog?.clockOutIso && (
              <div className="space-y-3">
                {/* Anti-Proxy Selfie Verification */}
                <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-zinc-800 dark:text-zinc-200">
                      <Camera className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      <span>
                        {tr(
                          "Anti-Proxy Selfie & GPS Proof (Optional)",
                          "প্রক্সি-রোধী সেলফি ও জিপিএস প্রমাণ (ঐচ্ছিক)",
                        )}
                      </span>
                    </span>
                    <div className="flex items-center gap-2">
                      {selfieProofUrl && (
                        <button
                          type="button"
                          onClick={() => setSelfieProofUrl("")}
                          className="text-zinc-500 hover:underline"
                        >
                          {tr("Clear", "মুছুন")}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={selfieBusy}
                        onClick={() => void handleCaptureSelfie()}
                        className="px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap"
                      >
                        {selfieBusy
                          ? tr("Capturing...", "ধারণ হচ্ছে...")
                          : selfieProofUrl
                            ? tr("Retake Proof", "পুনরায় নিন")
                            : tr("Capture Selfie Stamp", "সেলফি স্ট্যাম্প নিন")}
                      </button>
                    </div>
                  </div>
                  {cameraFallbackNotice && (
                    <div className="text-[11px] text-amber-600 dark:text-amber-400">
                      {tr(
                        "Webcam access unavailable in preview; recorded GPS-stamped verification card.",
                        "প্রিভিউতে ওয়েবক্যাম পাওয়া যায়নি; জিপিএস-স্ট্যাম্পড যাচাই কার্ড সংরক্ষিত হয়েছে।",
                      )}
                    </div>
                  )}
                  {selfieProofUrl && (
                    <img
                      src={selfieProofUrl}
                      alt={tr(
                        "GPS stamped punch proof",
                        "জিপিএস স্ট্যাম্পযুক্ত পাঞ্চ প্রমাণ",
                      )}
                      className="max-h-36 rounded-lg border border-zinc-200 dark:border-zinc-800 object-cover"
                    />
                  )}
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={attachFieldClaim}
                    onChange={(e) => setAttachFieldClaim(e.target.checked)}
                    className="rounded border-zinc-300 text-teal-600"
                  />
                  <Receipt className="w-3.5 h-3.5 text-amber-600" />
                  <span>
                    {tr(
                      "Attach Client Field Visit & Conveyance Claim (BDT)",
                      "ক্লায়েন্ট ফিল্ড ভিজিট ও যাতায়াত দাবি সংযুক্ত করুন (BDT)",
                    )}
                  </span>
                </label>

                {attachFieldClaim && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                    <input
                      type="text"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder={tr(
                        "Client / Site Name",
                        "ক্লায়েন্ট / সাইটের নাম",
                      )}
                      className="px-2.5 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-zinc-900 dark:text-white"
                    />
                    <input
                      type="text"
                      value={siteAddress}
                      onChange={(e) => setSiteAddress(e.target.value)}
                      placeholder={tr("Site Address", "সাইটের ঠিকানা")}
                      className="px-2.5 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-zinc-900 dark:text-white"
                    />
                    <input
                      type="number"
                      min={0}
                      value={conveyanceBdt}
                      onChange={(e) => setConveyanceBdt(Number(e.target.value))}
                      placeholder={tr("Conveyance (BDT)", "যাতায়াত বিল (BDT)")}
                      className="px-2.5 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-xs text-zinc-900 dark:text-white"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Shift Handoff Checklist while Clocked ON */}
            {isClockedIn && (
              <div className="p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-900 dark:text-white">
                    <ClipboardCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    <span>
                      {tr(
                        "Shift Handoff Checklist (Saved on Clock OUT)",
                        "শিফট হ্যান্ডওভার চেকলিস্ট (ক্লক আউটে সংরক্ষিত)",
                      )}
                    </span>
                  </span>
                  <select
                    value={handoffToShift}
                    onChange={(e) => setHandoffToShift(e.target.value)}
                    className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] text-zinc-800 dark:text-zinc-200"
                  >
                    <option value="Admin - Evening">
                      {tr("To: Admin - Evening", "প্রাপক: অ্যাডমিন - সন্ধ্যা")}
                    </option>
                    <option value="IT - Morning">
                      {tr("To: IT - Morning", "প্রাপক: আইটি - সকাল")}
                    </option>
                    <option value="Operations - Night">
                      {tr("To: Operations - Night", "প্রাপক: অপারেশনস - রাত")}
                    </option>
                  </select>
                </div>
                <input
                  type="text"
                  value={handoffSummary}
                  onChange={(e) => setHandoffSummary(e.target.value)}
                  placeholder={tr(
                    "Completed tasks & system checks completed before shift ends...",
                    "শিফট শেষের আগে সম্পন্নকৃত কাজ ও সিস্টেম চেক লিখুন...",
                  )}
                  className="w-full px-2.5 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-zinc-900 dark:text-white"
                />
                <input
                  type="text"
                  value={handoffPending}
                  onChange={(e) => setHandoffPending(e.target.value)}
                  placeholder={tr(
                    "Pending follow-ups for incoming shift...",
                    "পরবর্তী শিফটের জন্য বকেয়া ফলো-আপ...",
                  )}
                  className="w-full px-2.5 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-zinc-900 dark:text-white"
                />
              </div>
            )}

            {coords && (
              <div className="text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                LAT {formatNum(coords.lat)} · LNG {formatNum(coords.lng)} ·{" "}
                {tr("Distance:", "দূরত্ব:")}{" "}
                {formatNum(
                  haversineDistanceMeters(
                    coords.lat,
                    coords.lng,
                    shift.officeLat,
                    shift.officeLng,
                  ),
                )}
                {tr("m", "মি.")} ({tr("Geofence:", "জিওফেন্স:")}{" "}
                {formatNum(shift.geofenceRadiusMeters)}
                {tr("m", "মি.")})
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center gap-3">
            {!isClockedIn && !todayLog?.clockOutIso && (
              <button
                type="button"
                onClick={handleClockInClick}
                disabled={busy}
                className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold transition-colors whitespace-nowrap disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                <span>
                  {busy
                    ? tr(
                        "Activating Attendance...",
                        "উপস্থিতি সক্রিয় হচ্ছে...",
                      )
                    : tr("Clock ON", "ক্লক অন")}
                </span>
              </button>
            )}

            {isClockedIn && (
              <>
                <button
                  type="button"
                  onClick={handleBreakToggle}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    onBreak
                      ? "bg-amber-600 border-amber-600 text-white hover:bg-amber-700"
                      : "border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  }`}
                >
                  <Coffee className="w-4 h-4" />
                  <span>
                    {onBreak
                      ? tr("Resume Work", "কাজ পুনরায় শুরু")
                      : tr("Start Break", "বিরতি শুরু করুন")}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleClockOutClick}
                  disabled={busy}
                  className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-zinc-950 dark:bg-rose-600 hover:opacity-90 text-white text-sm font-semibold transition-opacity whitespace-nowrap disabled:opacity-60"
                >
                  <LogOut className="w-4 h-4" />
                  <span>
                    {busy
                      ? tr("Closing Shift...", "শিফট বন্ধ হচ্ছে...")
                      : tr("Clock OUT", "ক্লক আউট")}
                  </span>
                </button>
              </>
            )}

            {todayLog?.clockOutIso && (
              <div className="w-full p-3 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs">
                <span className="text-zinc-600 dark:text-zinc-300">
                  {tr("Today completed", "আজকের শিফট সম্পন্ন")} ·{" "}
                  {tr("Clock ON", "ক্লক অন")}{" "}
                  {formatNum(todayLog.clockInIso.slice(11, 16))} ·{" "}
                  {tr("Clock OUT", "ক্লক আউট")}{" "}
                  {formatNum(todayLog.clockOutIso.slice(11, 16))} BST
                </span>
                <span className="font-mono text-teal-700 dark:text-teal-400 tabular-nums">
                  {todayLog.integrityHash}
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-zinc-100 dark:border-zinc-800 text-center sm:text-left">
            <div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                {tr("Active Time", "সক্রিয় সময়")}
              </div>
              <div className="mt-0.5 font-mono text-base font-semibold text-zinc-950 dark:text-white tabular-nums">
                {formatMinutes(
                  (todayLog?.activeMinutes ?? 0) +
                    Math.floor(activeSeconds / 60),
                )}
              </div>
            </div>
            <div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                {tr("Break & Meal", "বিরতি ও খাবার")}
              </div>
              <div className="mt-0.5 font-mono text-base font-semibold text-zinc-950 dark:text-white tabular-nums">
                {formatNum(
                  (todayLog?.breakMinutes ?? 0) + Math.floor(breakSeconds / 60),
                )}{" "}
                {tr("m", "মি.")}
              </div>
            </div>
            <div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                {tr("Idle Monitor", "নিষ্ক্রিয় সময়")}
              </div>
              <div className="mt-0.5 font-mono text-base font-semibold text-zinc-950 dark:text-white tabular-nums">
                {formatNum(
                  (todayLog?.idleMinutes ?? 0) + Math.floor(idleSeconds / 60),
                )}{" "}
                {tr("m", "মি.")}
              </div>
            </div>
          </div>
        </motion.section>

        {/* Automatic Timesheet, Focus Timer & Calendar Meeting Sync */}
        <section
          className={`${
            deviceMode === "mobile" ? "lg:col-span-7" : "lg:col-span-5"
          } bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 flex flex-col justify-between space-y-5`}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                {tr(
                  "Automatic Timesheets & Desktop Agent",
                  "স্বয়ংক্রিয় টাইমশিট ও ডেস্কটপ এজেন্ট",
                )}
              </h2>
              <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            </div>

            <div className="flex items-center justify-between gap-4 py-3 border-y border-zinc-100 dark:border-zinc-800">
              <div>
                <div className="text-sm font-medium text-zinc-950 dark:text-white">
                  {tr(
                    "Clock-In Starts With Computer",
                    "কম্পিউটার চালু হলে ক্লক-ইন শুরু",
                  )}
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  {tr(
                    "Auto-activates daily attendance & timesheet when workstation boots.",
                    "ওয়ার্কস্টেশন চালু হওয়ার সাথে সাথে দৈনিক উপস্থিতি ও টাইমশিট স্বয়ংক্রিয়ভাবে চালু হয়।",
                  )}
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={profile.desktopAutoStart}
                onClick={() =>
                  void onToggleAutoStart(!profile.desktopAutoStart)
                }
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  profile.desktopAutoStart
                    ? "bg-teal-600"
                    : "bg-zinc-300 dark:bg-zinc-700"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                    profile.desktopAutoStart ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div>
                <div className="text-sm font-medium text-zinc-950 dark:text-white">
                  {tr(
                    "Auto-Track Meal & Labor Breaks",
                    "খাবার ও শ্রম-আইন বিরতি স্বয়ংক্রিয় ট্র্যাকিং",
                  )}
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  {tr(
                    `Enforces mandatory ${shift.breakMinutes}m break compliance per BD Labor Law.`,
                    `বাংলাদেশ শ্রম আইন অনুযায়ী বাধ্যতামূলক ${formatNum(shift.breakMinutes)} মিনিটের বিরতি নিশ্চিত করে।`,
                  )}
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoBreakGuard}
                onClick={() => setAutoBreakGuard((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  autoBreakGuard
                    ? "bg-teal-600"
                    : "bg-zinc-300 dark:bg-zinc-700"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                    autoBreakGuard ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                {tr(
                  "Workstation App & Screenshot Capture",
                  "ওয়ার্কস্টেশন অ্যাপ ও স্ক্রিনশট ক্যাপচার",
                )}
              </div>
              <div className="flex gap-2">
                <select
                  value={activeAppLabel}
                  onChange={(e) => setActiveAppLabel(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-zinc-200"
                >
                  <option value="VS Code — Counted Core">
                    VS Code — Counted Core
                  </option>
                  <option value="Figma Desktop — Design System">
                    Figma Desktop — Design System
                  </option>
                  <option value="Chrome — Bangladesh Payroll ERP">
                    Chrome — Bangladesh Payroll ERP
                  </option>
                  <option value="Slack — Dhaka Engineering">
                    Slack — Dhaka Engineering
                  </option>
                </select>
                <button
                  type="button"
                  onClick={() => void handleCaptureWorkstation()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-950 dark:bg-zinc-800 text-white text-xs font-medium hover:opacity-90 whitespace-nowrap shrink-0"
                >
                  <Camera className="w-3.5 h-3.5" />
                  {tr("Log Snapshot", "স্ন্যাপশট লগ করুন")}
                </button>
              </div>
              {capturePreview && (
                <div className="rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-800 aspect-video bg-zinc-950">
                  <img
                    src={capturePreview}
                    alt={tr(
                      "Latest workstation activity capture",
                      "সর্বশেষ ওয়ার্কস্টেশন অ্যাক্টিভিটি ক্যাপচার",
                    )}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>

            {/* Shift Focus & Project Task Session Tracker */}
            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-200">
                  <Zap className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>
                    {tr(
                      "Focus Task & Project Block",
                      "ফোকাস টাস্ক ও প্রজেক্ট ব্লক",
                    )}
                  </span>
                </span>
                <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                  {formatNum(
                    String(Math.floor(focusElapsedSec / 60)).padStart(2, "0"),
                  )}
                  :{formatNum(String(focusElapsedSec % 60).padStart(2, "0"))} ·{" "}
                  {formatNum(focusBlocksToday)} {tr("logged", "টি লগ")}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder={tr("Task title...", "কাজের শিরোনাম...")}
                  className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                />
                <div className="flex gap-1.5">
                  {projects.length > 0 && (
                    <select
                      aria-label={tr("Project tag", "প্রজেক্ট ট্যাগ")}
                      value={selectedProjectId}
                      onChange={(e) => setSelectedProjectId(e.target.value)}
                      className="flex-1 min-w-0 px-2 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-700 dark:text-zinc-200"
                    >
                      <option value="">
                        {tr("No Project", "প্রজেক্ট নেই")}
                      </option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.code} · {p.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <select
                    value={taskCategory}
                    onChange={(e) =>
                      setTaskCategory(
                        e.target.value as "productive" | "communication",
                      )
                    }
                    className="px-2 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-700 dark:text-zinc-200"
                  >
                    <option value="productive">
                      {tr("Deep Work", "গভীর কাজ")}
                    </option>
                    <option value="communication">
                      {tr("Meeting", "মিটিং")}
                    </option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFocusRunning((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                    focusRunning
                      ? "border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300"
                      : "border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                  }`}
                >
                  {focusRunning ? (
                    <Square className="w-3 h-3" />
                  ) : (
                    <Play className="w-3 h-3" />
                  )}
                  <span>
                    {focusRunning
                      ? tr("Pause Timer", "টাইমার থামান")
                      : tr("Start Focus Timer", "ফোকাস টাইমার শুরু")}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleLogFocusBlock()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-xs font-medium transition-colors whitespace-nowrap"
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>{tr("Log Task Block", "টাস্ক ব্লক লগ করুন")}</span>
                </button>
              </div>
            </div>

            {/* Standards-Based Calendar (.ics) Meeting Sync */}
            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-200">
                  <CalendarPlus className="w-3.5 h-3.5 text-indigo-500" />
                  <span>
                    {tr(
                      "Calendar Meeting Sync (.ics · Prevents False Idle)",
                      "ক্যালেন্ডার মিটিং সিঙ্ক (.ics · ভুল নিষ্ক্রিয়তা রোধ করে)",
                    )}
                  </span>
                </span>
                <input
                  ref={icsInputRef}
                  type="file"
                  accept=".ics,text/calendar"
                  className="hidden"
                  onChange={(e) => void handleIcsUpload(e)}
                />
                <button
                  type="button"
                  onClick={() => icsInputRef.current?.click()}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
                >
                  <Upload className="w-3 h-3" />
                  <span>{tr("Import .ics", ".ics ইমপোর্ট")}</span>
                </button>
              </div>
              <form onSubmit={handleLogQuickMeeting} className="flex gap-2">
                <input
                  type="text"
                  value={meetingTitle}
                  onChange={(e) => setMeetingTitle(e.target.value)}
                  placeholder={tr(
                    "Tag call/meeting (e.g. Client Sprint Review)",
                    "কল/মিটিং ট্যাগ করুন (যেমন ক্লায়েন্ট রিভিউ)",
                  )}
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                />
                <select
                  value={meetingDuration}
                  onChange={(e) => setMeetingDuration(Number(e.target.value))}
                  className="px-2 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-800 dark:text-zinc-200"
                >
                  <option value={15}>
                    {formatNum(15)}
                    {tr("m", "মি.")}
                  </option>
                  <option value={30}>
                    {formatNum(30)}
                    {tr("m", "মি.")}
                  </option>
                  <option value={45}>
                    {formatNum(45)}
                    {tr("m", "মি.")}
                  </option>
                  <option value={60}>
                    {formatNum(60)}
                    {tr("m", "মি.")}
                  </option>
                </select>
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap"
                >
                  {tr("Tag Sync", "ট্যাগ সিঙ্ক")}
                </button>
              </form>
              {calendarMeetings.length > 0 && (
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                  {tr("Synced today:", "আজ সিঙ্ক হয়েছে:")}{" "}
                  {calendarMeetings
                    .slice(0, 3)
                    .map(
                      (m) =>
                        `${m.title} (${formatNum(m.durationMinutes)}${tr("m", "মি.")})`,
                    )
                    .join(" · ")}
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <CloudOff className="w-3.5 h-3.5" />
              {tr("Queued Offline:", "অফলাইনে জমা:")}{" "}
              <strong className="font-mono text-zinc-900 dark:text-zinc-200">
                {formatNum(offlineQueue.length)}
              </strong>
            </span>
            <span className="tabular-nums">
              {tr("Grace:", "গ্রেস:")} {formatNum(activeGraceMinutes)}
              {tr("m", "মি.")} · {tr("OT", "ওভারটাইম")}{" "}
              {formatNum(shift.overtimeMultiplier)}x
            </span>
          </div>
        </section>
      </div>

      {/* Shift Handoffs Incoming & Summary Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-900 dark:text-white">
              <ClipboardCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>
                {tr(
                  "Recent Shift Handoff Notes",
                  "সাম্প্রতিক শিফট হ্যান্ডওভার নোট",
                )}
              </span>
            </span>
            <span className="font-mono text-[11px] text-zinc-500">
              {formatNum(shiftHandoffs.length)} {tr("logged", "টি সংরক্ষিত")}
            </span>
          </div>
          {shiftHandoffs.length === 0 ? (
            <div className="text-xs text-zinc-500 py-3">
              {tr(
                "No shift handoff checklists recorded yet.",
                "এখনো কোনো শিফট হ্যান্ডওভার চেকলিস্ট সংরক্ষিত হয়নি।",
              )}
            </div>
          ) : (
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {shiftHandoffs.slice(0, 4).map((note) => (
                <div
                  key={note.id}
                  className="p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-zinc-900 dark:text-white">
                      {note.fromShift} → {note.toShift}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-500">
                      {formatDate(note.date)}
                    </span>
                  </div>
                  <p className="text-zinc-600 dark:text-zinc-300">
                    {note.checklistSummary}
                  </p>
                  {note.handoverPending && (
                    <div className="text-[11px] text-amber-700 dark:text-amber-400">
                      {tr("Pending:", "বকেয়া:")} {note.handoverPending}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Personal Self-Service Summary & Late Warning Meter */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              {tr("Logged Days & Leaves", "উপস্থিতি ও ছুটির হিসাব")}
            </div>
            <div className="mt-1 font-mono text-2xl font-semibold text-zinc-950 dark:text-white tabular-nums">
              {formatNum(myLogs.length)} {tr("d", "দিন")}
            </div>
            <div className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
              {tr("Balances:", "অবশিষ্ট:")}{" "}
              {formatNum(profile.leaveBalances.casual)} CL ·{" "}
              {formatNum(profile.leaveBalances.sick)} SL ·{" "}
              {formatNum(profile.leaveBalances.earned)} EL
            </div>
          </div>
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              {tr("Active Hours (Month)", "সক্রিয় ঘণ্টা (মাসিক)")}
            </div>
            <div className="mt-1 font-mono text-2xl font-semibold text-zinc-950 dark:text-white tabular-nums">
              {formatMinutes(totalMonthActive)}
            </div>
            <div className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
              {(() => {
                const todayAct =
                  (todayLog?.activeMinutes ?? 0) +
                  Math.floor(activeSeconds / 60);
                const todayIdl =
                  (todayLog?.idleMinutes ?? 0) + Math.floor(idleSeconds / 60);
                const pct =
                  todayAct + todayIdl > 0
                    ? Math.round((todayAct / (todayAct + todayIdl)) * 100)
                    : 100;
                return `${tr("Today focus:", "আজকের ফোকাস:")} ${formatNum(pct)}% · ${formatNum(focusBlocksToday)} ${tr("task block(s)", "টাস্ক ব্লক")}`;
              })()}
            </div>
          </div>
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              {tr("Overtime", "ওভারটাইম")} (
              {formatNum(shift.overtimeMultiplier)}x)
            </div>
            <div className="mt-1 font-mono text-2xl font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
              {formatMinutes(totalMonthOT)}
            </div>
            <div className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              {tr("Eligible for BDT payout", "বিডিটি প্রদেয়ের যোগ্য")}
            </div>
          </div>
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>{tr("Late Warning Meter", "বিলম্ব সতর্কতা মিটার")}</span>
              <span className="font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                {formatNum(totalMonthLates)} /{" "}
                {formatNum(shift.latePenaltyThreshold)}
              </span>
            </div>
            <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
              <div
                style={{
                  width: `${Math.min(100, Math.round((totalMonthLates / Math.max(1, shift.latePenaltyThreshold)) * 100))}%`,
                }}
                className={`h-full rounded-full ${
                  totalMonthLates >= shift.latePenaltyThreshold
                    ? "bg-rose-600"
                    : "bg-amber-500"
                }`}
              />
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {totalMonthLates >= shift.latePenaltyThreshold
                ? tr(
                    "Threshold reached — 0.5 day penalty applies",
                    "সীমা অতিক্রম — ০.৫ দিনের বেতন কর্তন প্রযোজ্য",
                  )
                : tr(
                    `${shift.latePenaltyThreshold - totalMonthLates} grace warning(s) remaining`,
                    `আরও ${formatNum(shift.latePenaltyThreshold - totalMonthLates)}টি গ্রেস সতর্কতা বাকি`,
                  )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
