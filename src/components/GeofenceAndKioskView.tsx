import React, { useEffect, useMemo, useRef, useState } from "react";
import jsQR from "jsqr";
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from "@vis.gl/react-google-maps";
import {
  Camera,
  CheckCircle2,
  Delete,
  Fingerprint,
  KeyRound,
  LogIn,
  LogOut,
  MapPin,
  Navigation,
  QrCode,
  Receipt,
  Route,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import {
  getBangladeshDateKey,
  getBangladeshTimeString,
  haversineDistanceMeters,
  parseZKTecoLogText,
} from "../data/bangladeshDefaults";
import { useLang } from "../data/i18n";
import type {
  AttendanceLog,
  FieldVisitClaim,
  OfficeBranch,
  PayrollConfig,
  ShiftPolicy,
  UserProfile,
} from "../types";

interface GeofenceAndKioskViewProps {
  employees: UserProfile[];
  offices: OfficeBranch[];
  attendanceLogs: AttendanceLog[];
  fieldClaims: FieldVisitClaim[];
  payrollProfiles: Record<string, PayrollConfig>;
  shift?: ShiftPolicy;
  isManagerOrAdmin: boolean;
  onDecideFieldClaim: (
    claimId: string,
    decision: "approved" | "rejected",
  ) => void;
  onQuickClockAction: (emp: UserProfile, action: "on" | "out") => Promise<void>;
  onImportBiometricLogs?: (
    logs: Omit<AttendanceLog, "createdAt" | "updatedAt">[],
  ) => void;
}

const SAMPLE_ZKTECO_DAT = `OCT-IT-001\t2026-12-10 08:52:10\t0\t1
BD-ENG-104\t2026-12-10 09:04:19\t0\t1
BD-ENG-104\t2026-12-10 18:22:05\t1\t1
BD-OPS-204\t2026-12-10 08:31:45\t0\t1
BD-FIN-209\t2026-12-10 09:11:02\t0\t1`;

interface GeofenceOverlaysProps {
  offices: OfficeBranch[];
  routePoints: { lat: number; lng: number }[];
  showRoute: boolean;
}

const GeofenceOverlays: React.FC<GeofenceOverlaysProps> = ({
  offices,
  routePoints,
  showRoute,
}) => {
  const map = useMap();
  const mapsLib = useMapsLibrary("maps");
  const circlesRef = useRef<Array<{ setMap: (map: null) => void }>>([]);
  const polylineRef = useRef<{ setMap: (map: null) => void } | null>(null);

  const officeSignature = useMemo(
    () =>
      offices
        .map((o) => `${o.id}:${o.lat}:${o.lng}:${o.radiusMeters}`)
        .join("|"),
    [offices],
  );
  const routeSignature = useMemo(
    () =>
      showRoute
        ? routePoints
            .map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`)
            .join(";")
        : "",
    [routePoints, showRoute],
  );

  useEffect(() => {
    if (!map || !mapsLib) return;

    circlesRef.current.forEach((c) => c.setMap(null));
    circlesRef.current = offices.map((office) => {
      return new mapsLib.Circle({
        map,
        center: { lat: office.lat, lng: office.lng },
        radius: office.radiusMeters,
        strokeColor: "#0f766e",
        strokeOpacity: 0.75,
        strokeWeight: 1.5,
        fillColor: "#14b8a6",
        fillOpacity: 0.12,
      });
    });

    if (polylineRef.current) {
      polylineRef.current.setMap(null);
      polylineRef.current = null;
    }

    if (showRoute && routePoints.length >= 2) {
      polylineRef.current = new mapsLib.Polyline({
        map,
        path: routePoints,
        geodesic: true,
        strokeColor: "#d97706",
        strokeOpacity: 0.85,
        strokeWeight: 3,
      });
    }

    return () => {
      circlesRef.current.forEach((c) => c.setMap(null));
      circlesRef.current = [];
      if (polylineRef.current) {
        polylineRef.current.setMap(null);
        polylineRef.current = null;
      }
    };
  }, [map, mapsLib, officeSignature, routeSignature, showRoute]);

  return null;
};

export const GeofenceAndKioskView: React.FC<GeofenceAndKioskViewProps> = ({
  employees,
  offices,
  attendanceLogs,
  fieldClaims,
  payrollProfiles,
  shift,
  isManagerOrAdmin,
  onDecideFieldClaim,
  onQuickClockAction,
  onImportBiometricLogs,
}) => {
  const { isBn, tr, formatNum, formatDate, formatStatus, formatDept } =
    useLang();
  const todayKey = getBangladeshDateKey();
  const [subTab, setSubTab] = useState<"map" | "kiosk" | "biometric">("map");
  const [selectedMarker, setSelectedMarker] = useState<
    | { kind: "office"; office: OfficeBranch }
    | { kind: "punch"; punch: AttendanceLog }
    | null
  >(null);
  const [showRouteBreadcrumbs, setShowRouteBreadcrumbs] = useState(true);
  const [mapCenterMode, setMapCenterMode] = useState<"national" | "dhaka">(
    "dhaka",
  );

  const [pinInput, setPinInput] = useState("");
  const [kioskMessage, setKioskMessage] = useState<{
    tone: "ok" | "err";
    text: string;
  } | null>(null);
  const [kioskBusy, setKioskBusy] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerStatus, setScannerStatus] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const [zkText, setZkText] = useState(SAMPLE_ZKTECO_DAT);
  const [zkFeedback, setZkFeedback] = useState<string | null>(null);

  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";
  const activeOffices = useMemo(
    () => offices.filter((o) => o.active),
    [offices],
  );
  const todayPunches = useMemo(
    () => attendanceLogs.filter((l) => l.date === todayKey),
    [attendanceLogs, todayKey],
  );

  const fieldRoutePoints = useMemo(() => {
    const pts = todayPunches
      .slice()
      .sort((a, b) => a.clockInIso.localeCompare(b.clockInIso))
      .map((l) => ({ lat: l.lat, lng: l.lng }));
    return pts;
  }, [todayPunches]);

  const totalRouteKm = useMemo(() => {
    if (fieldRoutePoints.length < 2) return 0;
    let meters = 0;
    for (let i = 1; i < fieldRoutePoints.length; i += 1) {
      meters += haversineDistanceMeters(
        fieldRoutePoints[i - 1].lat,
        fieldRoutePoints[i - 1].lng,
        fieldRoutePoints[i].lat,
        fieldRoutePoints[i].lng,
      );
    }
    return Number((meters / 1000).toFixed(2));
  }, [fieldRoutePoints]);

  const stopQrScanner = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScannerOpen(false);
  };

  useEffect(() => {
    return () => {
      stopQrScanner();
    };
  }, []);

  const handlePinDigit = (digit: string) => {
    if (pinInput.length >= 4) return;
    setPinInput((prev) => prev + digit);
  };

  const handleKioskVerify = async (pinOrQrPayload?: string) => {
    const rawCode = (pinOrQrPayload ?? pinInput).trim();
    if (!rawCode) {
      setKioskMessage({
        tone: "err",
        text: tr(
          "Enter a valid 4-digit PIN or scan an employee QR badge.",
          "সঠিক ৪-সংখ্যার পিন দিন অথবা কর্মচারীর কিউআর ব্যাজ স্ক্যান করুন।",
        ),
      });
      return;
    }

    const qrParts = rawCode.startsWith("COUNTED:") ? rawCode.split(":") : [];
    const matchedEmp = employees.find((e) => {
      const empPin = payrollProfiles[e.uid]?.kioskPin || "";
      if (qrParts.length >= 2) {
        return e.employeeCode === qrParts[1] || empPin === qrParts[2];
      }
      return (
        empPin === rawCode ||
        e.employeeCode.toLowerCase() === rawCode.toLowerCase()
      );
    });

    if (!matchedEmp) {
      setKioskMessage({
        tone: "err",
        text: tr(
          `No active staff member matched "${rawCode}".`,
          `"${rawCode}"-এর সাথে কোনো সক্রিয় কর্মচারী মেলেনি।`,
        ),
      });
      setPinInput("");
      return;
    }
    if (matchedEmp.status === "inactive") {
      setKioskMessage({
        tone: "err",
        text: tr(
          `${matchedEmp.displayName} is currently marked Inactive by IT Admin.`,
          `${matchedEmp.displayName} বর্তমানে আইটি অ্যাডমিন কর্তৃক নিষ্ক্রিয় হিসেবে চিহ্নিত।`,
        ),
      });
      setPinInput("");
      return;
    }

    const existing = attendanceLogs.find(
      (l) => l.userId === matchedEmp.uid && l.date === todayKey,
    );
    setKioskBusy(true);
    try {
      const nowTime = getBangladeshTimeString();
      if (existing && !existing.clockOutIso) {
        await onQuickClockAction(matchedEmp, "out");
        setKioskMessage({
          tone: "ok",
          text: tr(
            `${matchedEmp.displayName} Clocked OUT at ${nowTime} BST.`,
            `${matchedEmp.displayName} ${formatNum(nowTime)} BST-তে ক্লক আউট করেছেন।`,
          ),
        });
      } else if (existing?.clockOutIso) {
        setKioskMessage({
          tone: "ok",
          text: tr(
            `${matchedEmp.displayName} already completed today's shift.`,
            `${matchedEmp.displayName} ইতোমধ্যে আজকের শিফট সম্পন্ন করেছেন।`,
          ),
        });
      } else {
        await onQuickClockAction(matchedEmp, "on");
        setKioskMessage({
          tone: "ok",
          text: tr(
            `${matchedEmp.displayName} Clocked ON at ${nowTime} BST.`,
            `${matchedEmp.displayName} ${formatNum(nowTime)} BST-তে ক্লক অন করেছেন।`,
          ),
        });
      }
      setPinInput("");
    } finally {
      setKioskBusy(false);
    }
  };

  const handleStartQrCamera = async () => {
    setScannerStatus(
      tr(
        "Requesting tablet webcam...",
        "ট্যাবলেট ওয়েবক্যাম অনুরোধ করা হচ্ছে...",
      ),
    );
    setScannerOpen(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setScannerStatus(
          tr(
            "Camera API not supported in this browser; use badge buttons at right.",
            "এই ব্রাউজারে ক্যামেরা সমর্থিত নয়; ডানের ব্যাজ বাটন ব্যবহার করুন।",
          ),
        );
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setScannerStatus(
        tr(
          "Scanning for COUNTED QR employee badge...",
          "COUNTED কিউআর কর্মচারী ব্যাজ স্ক্যান করা হচ্ছে...",
        ),
      );

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d", { willReadFrequently: true });

      const scanFrame = () => {
        const video = videoRef.current;
        if (!video || !streamRef.current || !ctx) return;
        if (
          video.readyState === video.HAVE_ENOUGH_DATA &&
          video.videoWidth > 0
        ) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const decoded = jsQR(
            imageData.data,
            imageData.width,
            imageData.height,
          );
          if (decoded?.data) {
            stopQrScanner();
            void handleKioskVerify(decoded.data);
            return;
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };
      rafRef.current = requestAnimationFrame(scanFrame);
    } catch {
      setScannerStatus(
        tr(
          "Camera permission denied or unavailable. Use quick QR badge triggers.",
          "ক্যামেরার অনুমতি নেই বা ক্যামেরা অনুপলব্ধ। ডানের দ্রুত কিউআর ব্যাজ বাটন ব্যবহার করুন।",
        ),
      );
    }
  };

  const handleRunZktecoImport = () => {
    const policy: ShiftPolicy = shift || {
      id: "dhaka_hq_regular",
      name: "Dhaka Corporate Day",
      startTime: "09:00",
      endTime: "18:00",
      graceMinutes: 15,
      breakMinutes: 60,
      overtimeMultiplier: 1.5,
      latePenaltyThreshold: 3,
      workDays: ["Sun", "Mon", "Tue", "Wed", "Thu"],
      officeLat: 23.7937,
      officeLng: 90.4066,
      geofenceRadiusMeters: 500,
    };
    const { parsedLogs, unmatchedRows } = parseZKTecoLogText(
      zkText,
      employees,
      policy,
    );
    if (parsedLogs.length === 0) {
      setZkFeedback(
        tr(
          `No matching employee punches decoded (${unmatchedRows} unmatched row(s)).`,
          `কোনো মিল থাকা কর্মচারীর পাঞ্চ পাওয়া যায়নি (${formatNum(unmatchedRows)}টি সারি অমিল)।`,
        ),
      );
      return;
    }
    onImportBiometricLogs?.(parsedLogs);
    setZkFeedback(
      tr(
        `Imported ${parsedLogs.length} biometric attendance session(s) cleanly (${unmatchedRows} unmatched row(s) skipped).`,
        `${formatNum(parsedLogs.length)}টি বায়োমেট্রিক উপস্থিতি সেশন সফলভাবে ইমপোর্ট হয়েছে (${formatNum(unmatchedRows)}টি অমিল সারি বাদ দেওয়া হয়েছে)।`,
      ),
    );
  };

  const handleUploadZkFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setZkText(text);
    e.target.value = "";
  };

  const defaultCenter =
    mapCenterMode === "dhaka"
      ? { lat: 23.775, lng: 90.409 }
      : { lat: 23.685, lng: 90.85 };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono text-teal-700 dark:text-teal-400">
            <Navigation className="w-3.5 h-3.5 shrink-0" />
            <span>
              {formatNum(activeOffices.length)}{" "}
              {tr(
                "Active Geofences · Google Maps Live Layer · Biometric Bridge",
                "টি সক্রিয় জিওফেন্স · গুগল ম্যাপস লাইভ লেয়ার · বায়োমেট্রিক ব্রিজ",
              )}
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
            {tr(
              "Live Geofence Map, Kiosk & Hardware Sync",
              "লাইভ জিওফেন্স ম্যাপ, কিয়স্ক ও হার্ডওয়্যার সিঙ্ক",
            )}
          </h1>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 self-start">
          <button
            type="button"
            onClick={() => setSubTab("map")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              subTab === "map"
                ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                : "text-zinc-600 dark:text-zinc-400"
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>{tr("Live Google Map", "লাইভ গুগল ম্যাপ")}</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab("kiosk")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              subTab === "kiosk"
                ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                : "text-zinc-600 dark:text-zinc-400"
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>{tr("Lobby QR / PIN Kiosk", "লবি কিউআর / পিন কিয়স্ক")}</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab("biometric")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              subTab === "biometric"
                ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                : "text-zinc-600 dark:text-zinc-400"
            }`}
          >
            <Fingerprint className="w-3.5 h-3.5" />
            <span>{tr("ZKTeco Biometric", "ZKTeco বায়োমেট্রিক")}</span>
          </button>
        </div>
      </div>

      {subTab === "map" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-sm font-semibold text-zinc-950 dark:text-white">
                  {tr(
                    "Live Office Geofences & Field Route Breadcrumbs",
                    "লাইভ অফিস জিওফেন্স ও ফিল্ড রুট ব্রেডক্রাম্ব",
                  )}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {tr("Route span today:", "আজকের রুট দূরত্ব:")}{" "}
                  <span className="font-mono font-semibold">
                    {formatNum(totalRouteKm)} {tr("km", "কি.মি.")}
                  </span>{" "}
                  ·{" "}
                  {tr(
                    "Click markers for punch & selfie proof.",
                    "পাঞ্চ ও সেলফি প্রমাণ দেখতে মার্কারে ক্লিক করুন।",
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowRouteBreadcrumbs((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                    showRouteBreadcrumbs
                      ? "border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300"
                      : "border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300"
                  }`}
                >
                  <Route className="w-3.5 h-3.5" />
                  <span>
                    {showRouteBreadcrumbs
                      ? tr("Route Path ON", "রুট পথ চালু")
                      : tr("Route Path OFF", "রুট পথ বন্ধ")}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMapCenterMode((m) =>
                      m === "dhaka" ? "national" : "dhaka",
                    )
                  }
                  className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap"
                >
                  {mapCenterMode === "dhaka"
                    ? tr("Bangladesh View", "সারা বাংলাদেশ")
                    : tr("Focus Dhaka HQ", "ঢাকা প্রধান অফিস")}
                </button>
              </div>
            </div>

            <div className="w-full h-[400px] rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-950">
              <APIProvider
                apiKey={mapsApiKey}
                language={isBn ? "bn" : "en"}
                region="BD"
              >
                <GoogleMap
                  key={mapCenterMode}
                  mapId="DEMO_MAP_ID"
                  defaultCenter={defaultCenter}
                  defaultZoom={mapCenterMode === "dhaka" ? 12 : 7}
                  gestureHandling="greedy"
                  internalUsageAttributionIds={[
                    "gmp_mcp_codeassist_v1_aistudio",
                  ]}
                  className="w-full h-full"
                >
                  <GeofenceOverlays
                    offices={activeOffices}
                    routePoints={fieldRoutePoints}
                    showRoute={showRouteBreadcrumbs}
                  />

                  {activeOffices.map((office) => (
                    <AdvancedMarker
                      key={office.id}
                      position={{ lat: office.lat, lng: office.lng }}
                      title={`${office.name} (${formatNum(office.radiusMeters)}${tr("m", "মি.")})`}
                      onClick={() =>
                        setSelectedMarker({ kind: "office", office })
                      }
                    >
                      <Pin
                        background="#0f766e"
                        borderColor="#134e4a"
                        glyphColor="#ffffff"
                      />
                    </AdvancedMarker>
                  ))}

                  {todayPunches.map((punch) => (
                    <AdvancedMarker
                      key={punch.id}
                      position={{ lat: punch.lat, lng: punch.lng }}
                      title={`${punch.userName} · ${formatNum(punch.clockInIso.slice(11, 16))} BST`}
                      onClick={() =>
                        setSelectedMarker({ kind: "punch", punch })
                      }
                    >
                      <Pin
                        background={
                          punch.withinGeofence ? "#14b8a6" : "#d97706"
                        }
                        borderColor="#ffffff"
                        glyphColor="#ffffff"
                      />
                    </AdvancedMarker>
                  ))}

                  {selectedMarker?.kind === "office" && (
                    <InfoWindow
                      position={{
                        lat: selectedMarker.office.lat,
                        lng: selectedMarker.office.lng,
                      }}
                      onCloseClick={() => setSelectedMarker(null)}
                    >
                      <div className="text-xs text-zinc-900 space-y-1 max-w-[220px]">
                        <div className="font-semibold">
                          {selectedMarker.office.name}
                        </div>
                        <div className="text-zinc-600">
                          {selectedMarker.office.address}
                        </div>
                        <div className="font-mono text-teal-700">
                          {tr("Geofence Radius:", "জিওফেন্স ব্যাসার্ধ:")}{" "}
                          {formatNum(selectedMarker.office.radiusMeters)}
                          {tr("m", "মি.")}
                        </div>
                      </div>
                    </InfoWindow>
                  )}

                  {selectedMarker?.kind === "punch" && (
                    <InfoWindow
                      position={{
                        lat: selectedMarker.punch.lat,
                        lng: selectedMarker.punch.lng,
                      }}
                      onCloseClick={() => setSelectedMarker(null)}
                    >
                      <div className="text-xs text-zinc-900 space-y-1 max-w-[240px]">
                        <div className="font-semibold">
                          {selectedMarker.punch.userName} (
                          {formatDept(selectedMarker.punch.department)})
                        </div>
                        <div className="text-zinc-600">
                          {selectedMarker.punch.locationLabel}
                        </div>
                        <div className="font-mono">
                          {tr("In:", "প্রবেশ:")}{" "}
                          {formatNum(
                            selectedMarker.punch.clockInIso.slice(11, 16),
                          )}{" "}
                          BST ·{" "}
                          {selectedMarker.punch.withinGeofence
                            ? tr("Within Geofence", "জিওফেন্সের ভেতরে")
                            : `${formatNum(selectedMarker.punch.distanceMeters)}${tr("m from HQ", "মি. অফিস থেকে")}`}
                        </div>
                        {selectedMarker.punch.selfieProofUrl && (
                          <img
                            src={selectedMarker.punch.selfieProofUrl}
                            alt={tr(
                              "Punch selfie verification",
                              "পাঞ্চ সেলফি যাচাই",
                            )}
                            className="mt-1 rounded max-h-24 object-cover border border-zinc-200"
                          />
                        )}
                      </div>
                    </InfoWindow>
                  )}
                </GoogleMap>
              </APIProvider>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <span>
                {tr(
                  "Teal Pins: Active Office Branches · Amber Pins: Remote/Field Check-Ins · Dashed Area: Radius Circle",
                  "টিল পিন: সক্রিয় অফিস শাখা · অ্যাম্বার পিন: ফিল্ড চেক-ইন · বৃত্তাকার এলাকা: জিওফেন্স ব্যাসার্ধ",
                )}
              </span>
              <span className="font-mono">
                {formatNum(todayPunches.length)}{" "}
                {tr("live punch pins", "টি লাইভ পাঞ্চ পিন")}
              </span>
            </div>
          </section>

          <section className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <h3 className="font-display text-sm font-semibold text-zinc-950 dark:text-white">
                  {tr(
                    "Field Visit & Conveyance Validation",
                    "ফিল্ড ভিজিট ও যাতায়াত বিল যাচাই",
                  )}{" "}
                  ({formatNum(fieldClaims.length)})
                </h3>
              </div>
              <span className="font-mono text-[11px] text-zinc-500">
                {tr("Route:", "রুট:")} {formatNum(totalRouteKm)}{" "}
                {tr("km", "কি.মি.")}
              </span>
            </div>

            {fieldClaims.length === 0 ? (
              <div className="py-8 text-center text-xs text-zinc-500">
                {tr(
                  "No field site conveyance claims submitted yet.",
                  "এখনো কোনো ফিল্ড যাতায়াত বিল জমা দেওয়া হয়নি।",
                )}
              </div>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {fieldClaims.map((claim) => {
                  const punchMatch = attendanceLogs.find(
                    (l) => l.id === claim.logId,
                  );
                  const distKm = punchMatch
                    ? formatNum((punchMatch.distanceMeters / 1000).toFixed(1))
                    : "GPS";
                  return (
                    <div key={claim.id} className="py-3 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-zinc-950 dark:text-white">
                          {claim.userName} · {claim.clientName}
                        </span>
                        <span className="font-mono font-bold text-teal-700 dark:text-teal-400 tabular-nums">
                          ৳{formatNum(claim.conveyanceBdt)}
                        </span>
                      </div>
                      <div className="text-zinc-500 dark:text-zinc-400">
                        {claim.siteAddress} · {formatDate(claim.date)} ·{" "}
                        {tr("Est. Distance:", "আনুমানিক দূরত্ব:")}{" "}
                        <span className="font-mono">
                          {distKm} {tr("km", "কি.মি.")}
                        </span>
                      </div>
                      {claim.notes && (
                        <p className="text-zinc-600 dark:text-zinc-300">
                          {claim.notes}
                        </p>
                      )}

                      <div className="flex items-center justify-between pt-1">
                        <span
                          className={`font-semibold ${
                            claim.status === "approved"
                              ? "text-teal-700 dark:text-teal-400"
                              : claim.status === "rejected"
                                ? "text-rose-600"
                                : "text-amber-600 dark:text-amber-400"
                          }`}
                        >
                          {tr("Status:", "অবস্থা:")}{" "}
                          {formatStatus(claim.status)}
                        </span>
                        {isManagerOrAdmin && claim.status === "pending" && (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                onDecideFieldClaim(claim.id, "approved")
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-teal-700 text-white font-medium"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>{tr("Approve", "অনুমোদন")}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onDecideFieldClaim(claim.id, "rejected")
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 text-rose-600 font-medium"
                            >
                              <XCircle className="w-3 h-3" />
                              <span>{tr("Reject", "প্রত্যাখ্যান")}</span>
                            </button>
                          </div>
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

      {subTab === "kiosk" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* 4-Digit Entrance PIN & Camera QR Kiosk */}
          <section className="lg:col-span-6 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                  {tr(
                    "Lobby Entrance PIN & Live QR Scanner",
                    "লবি এন্ট্রান্স পিন ও লাইভ কিউআর স্ক্যানার",
                  )}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {tr(
                    "Scan employee QR badge via tablet webcam or enter a 4-digit PIN.",
                    "ট্যাবলেট ওয়েবক্যামের মাধ্যমে কর্মচারীর কিউআর ব্যাজ স্ক্যান করুন অথবা ৪-সংখ্যার পিন দিন।",
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  scannerOpen ? stopQrScanner() : void handleStartQrCamera()
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 ${
                  scannerOpen
                    ? "border-rose-300 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300"
                    : "border-teal-600 bg-teal-700 text-white"
                }`}
              >
                {scannerOpen ? (
                  <X className="w-3.5 h-3.5" />
                ) : (
                  <Camera className="w-3.5 h-3.5" />
                )}
                <span>
                  {scannerOpen
                    ? tr("Stop QR Camera", "ক্যামেরা বন্ধ করুন")
                    : tr("Open QR Camera", "কিউআর ক্যামেরা খুলুন")}
                </span>
              </button>
            </div>

            {scannerOpen && (
              <div className="rounded-xl overflow-hidden border border-teal-500/40 bg-zinc-950 p-3 space-y-2">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full h-52 object-cover rounded-lg bg-black"
                />
                <div className="text-[11px] font-mono text-teal-300 text-center">
                  {scannerStatus}
                </div>
              </div>
            )}

            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-center space-y-2">
              <div className="font-mono text-3xl font-bold tracking-[0.5em] text-zinc-950 dark:text-white tabular-nums h-10 flex items-center justify-center">
                {pinInput ? pinInput.replace(/./g, "●") : "----"}
              </div>
              <div className="text-xs font-mono text-zinc-500 flex items-center justify-center gap-2">
                <KeyRound className="w-3.5 h-3.5 text-teal-600" />
                <span>
                  BST {formatNum(getBangladeshTimeString())} ·{" "}
                  {formatDate(todayKey)}
                </span>
              </div>
            </div>

            {kioskMessage && (
              <div
                className={`p-3 rounded-lg border text-xs font-medium ${
                  kioskMessage.tone === "ok"
                    ? "border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/30 text-teal-800 dark:text-teal-300"
                    : "border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"
                }`}
              >
                {kioskMessage.text}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "Clear", "0"].map(
                (key) => (
                  <button
                    type="button"
                    key={key}
                    onClick={() =>
                      key === "Clear" ? setPinInput("") : handlePinDigit(key)
                    }
                    className="py-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-mono text-base font-semibold text-zinc-900 dark:text-white transition-colors"
                  >
                    {key === "Clear" ? tr("Clear", "মুছুন") : formatNum(key)}
                  </button>
                ),
              )}
              <button
                type="button"
                onClick={() => setPinInput((p) => p.slice(0, -1))}
                aria-label={tr("Backspace", "একটি সংখ্যা মুছুন")}
                className="py-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-200"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>

            <button
              type="button"
              disabled={kioskBusy}
              onClick={() => void handleKioskVerify()}
              className="w-full py-3 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-sm font-semibold transition-colors disabled:opacity-50"
            >
              {kioskBusy
                ? tr("Processing Punch...", "পাঞ্চ প্রক্রিয়াধীন...")
                : tr("Verify PIN & Punch", "পিন যাচাই ও পাঞ্চ করুন")}
            </button>
          </section>

          {/* QR Staff Badges Quick Scan Directory */}
          <section className="lg:col-span-6 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white pb-3 border-b border-zinc-100 dark:border-zinc-800">
              {tr(
                "Staff QR Badge Directory & Instant Punch",
                "কর্মচারী কিউআর ব্যাজ তালিকা ও তাৎক্ষণিক পাঞ্চ",
              )}
            </h3>
            <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
              {employees.map((emp) => {
                const pin = payrollProfiles[emp.uid]?.kioskPin || "1099";
                const qrPayload = `COUNTED:${emp.employeeCode}:${pin}`;
                const log = attendanceLogs.find(
                  (l) => l.userId === emp.uid && l.date === todayKey,
                );
                const isLive = !!log && !log.clockOutIso;
                return (
                  <div
                    key={emp.uid}
                    className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center shrink-0">
                        <QrCode className="w-5 h-5 text-teal-700 dark:text-teal-400" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-zinc-950 dark:text-white truncate">
                          {emp.displayName}
                        </div>
                        <div className="font-mono text-[11px] text-zinc-500 truncate">
                          QR: {qrPayload}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={emp.status === "inactive"}
                      onClick={() => void handleKioskVerify(qrPayload)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium whitespace-nowrap shrink-0 disabled:opacity-40 ${
                        isLive
                          ? "bg-zinc-900 dark:bg-rose-600 text-white"
                          : "bg-teal-700 dark:bg-teal-600 text-white"
                      }`}
                    >
                      {isLive ? (
                        <LogOut className="w-3.5 h-3.5" />
                      ) : (
                        <LogIn className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isLive
                          ? tr("Scan Out", "স্ক্যান আউট")
                          : tr("Scan In", "স্ক্যান ইন")}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {subTab === "biometric" && (
        <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <Fingerprint className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
              <div>
                <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                  {tr(
                    "ZKTeco & Biometric Hardware Log Importer (.dat / CSV)",
                    "ZKTeco ও বায়োমেট্রিক ডিভাইস লগ ইমপোর্টার (.dat / CSV)",
                  )}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {tr(
                    "Import thumbprint or face-recognition terminal logs (`EmployeeCode, YYYY-MM-DD HH:MM:SS`) into Counted's attendance ledger.",
                    "ফিঙ্গারপ্রিন্ট বা ফেস-রিকগনিশন মেশিনের লগ (`EmployeeCode, YYYY-MM-DD HH:MM:SS`) সরাসরি Counted-এর উপস্থিতি খাতায় যুক্ত করুন।",
                  )}
                </p>
              </div>
            </div>

            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer whitespace-nowrap">
              <Upload className="w-3.5 h-3.5" />
              <span>
                {tr("Upload .dat / CSV File", ".dat / CSV ফাইল আপলোড")}
              </span>
              <input
                type="file"
                accept=".dat,.csv,.txt"
                onChange={(e) => void handleUploadZkFile(e)}
                className="hidden"
              />
            </label>
          </div>

          <textarea
            rows={7}
            value={zkText}
            onChange={(e) => setZkText(e.target.value)}
            className="w-full p-3.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
          />

          {zkFeedback && (
            <div className="p-3 rounded-lg bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 text-xs font-medium text-teal-800 dark:text-teal-300">
              {zkFeedback}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setZkText(SAMPLE_ZKTECO_DAT)}
              className="text-xs font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            >
              {tr("Load Sample ZKTeco Export", "নমুনা ZKTeco লগ লোড করুন")}
            </button>
            <button
              type="button"
              onClick={handleRunZktecoImport}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-xs font-semibold whitespace-nowrap"
            >
              <Fingerprint className="w-3.5 h-3.5" />
              <span>
                {tr(
                  "Parse & Import Biometric Punches",
                  "বায়োমেট্রিক পাঞ্চ বিশ্লেষণ ও ইমপোর্ট",
                )}
              </span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
