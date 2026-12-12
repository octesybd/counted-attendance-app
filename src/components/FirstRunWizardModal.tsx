import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Building2,
  CheckCircle2,
  Clock,
  Compass,
  KeyRound,
  MapPin,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { useLang } from "../data/i18n";
import type { LanguageCode } from "../types";
import { CountedLogo } from "./CountedLogo";
import {
  verifyOfflineLicenseKey,
  type LicenseRecord,
} from "../utils/licenseManager";

export interface CleanCompanySetupPayload {
  companyName: string;
  country: string;
  includeBdHolidays2026: boolean;
  language: LanguageCode;
  branchName: string;
  branchAddress: string;
  branchLat: number;
  branchLng: number;
  branchRadiusMeters: number;
  shiftName: string;
  shiftStart: string;
  shiftEnd: string;
  graceMinutes: number;
  overtimeMultiplier: number;
  adminName: string;
  adminEmail: string;
  adminDesignation: string;
  adminEmployeeCode: string;
  adminKioskPin: string;
  baseSalaryBdt: number;
  licenseRecord: LicenseRecord | null;
}

interface FirstRunWizardModalProps {
  isOpen: boolean;
  canDismiss: boolean;
  onClose?: () => void;
  onSelectDemoMode: () => void;
  onLaunchCleanCompany: (payload: CleanCompanySetupPayload) => void;
  onChangeLanguage?: (lang: LanguageCode) => void;
}

export const FirstRunWizardModal: React.FC<FirstRunWizardModalProps> = ({
  isOpen,
  canDismiss,
  onClose,
  onSelectDemoMode,
  onLaunchCleanCompany,
  onChangeLanguage,
}) => {
  const { lang, tr } = useLang();
  const [selectedPath, setSelectedPath] = useState<"choice" | "clean">(
    "choice",
  );
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [companyName, setCompanyName] = useState("");
  const [country, setCountry] = useState("Bangladesh");
  const [includeBdHolidays, setIncludeBdHolidays] = useState(true);

  const [branchName, setBranchName] = useState("Headquarters (Main Branch)");
  const [branchAddress, setBranchAddress] = useState("Dhaka, Bangladesh");
  const [branchLat, setBranchLat] = useState(23.7925);
  const [branchLng, setBranchLng] = useState(90.4078);
  const [branchRadius, setBranchRadius] = useState(350);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  const [shiftName, setShiftName] = useState("Corporate Day");
  const [shiftStart, setShiftStart] = useState("09:00");
  const [shiftEnd, setShiftEnd] = useState("18:00");
  const [graceMinutes, setGraceMinutes] = useState(15);
  const [overtimeMultiplier, setOvertimeMultiplier] = useState(1.5);

  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminDesignation, setAdminDesignation] = useState(
    "Managing Director / HR Admin",
  );
  const [adminCode, setAdminCode] = useState("ADM-001");
  const [adminPin, setAdminPin] = useState("1001");
  const [baseSalaryBdt, setBaseSalaryBdt] = useState(85000);
  const [licenseInput, setLicenseInput] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus(
        tr(
          "Geolocation unavailable in this browser.",
          "এই ব্রাউজারে জিপিএস সমর্থিত নয়।",
        ),
      );
      return;
    }
    setGpsStatus(
      tr("Detecting coordinates...", "অবস্থান নির্ণয় করা হচ্ছে..."),
    );
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBranchLat(Number(pos.coords.latitude.toFixed(4)));
        setBranchLng(Number(pos.coords.longitude.toFixed(4)));
        setGpsStatus(
          tr("Current office GPS locked.", "বর্তমান অফিসের জিপিএস সেট হয়েছে।"),
        );
      },
      () => {
        setGpsStatus(
          tr(
            "Location access denied — enter coordinates manually.",
            "জিপিএস অনুমতি মেলেনি — ম্যানুয়ালি দিন।",
          ),
        );
      },
      { enableHighAccuracy: true, timeout: 6000 },
    );
  };

  const handleCompleteCleanSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!companyName.trim()) {
      setErrorMsg(
        tr("Company name is required.", "কোম্পানির নাম দেওয়া বাধ্যতামূলক।"),
      );
      setStep(1);
      return;
    }
    if (!adminName.trim() || !adminEmail.trim()) {
      setErrorMsg(
        tr(
          "Admin name and work email are required.",
          "অ্যাডমিনের নাম ও ইমেইল দিন।",
        ),
      );
      setStep(3);
      return;
    }

    let verifiedLicense: LicenseRecord | null = null;
    if (licenseInput.trim()) {
      setSubmitting(true);
      const res = await verifyOfflineLicenseKey(licenseInput.trim(), lang);
      setSubmitting(false);
      if (res.valid === false) {
        setErrorMsg(res.error);
        return;
      }
      verifiedLicense = res.record;
    }

    onLaunchCleanCompany({
      companyName: companyName.trim(),
      country: country.trim() || "Bangladesh",
      includeBdHolidays2026: includeBdHolidays,
      language: lang,
      branchName: branchName.trim() || "Main Office",
      branchAddress: branchAddress.trim() || "Dhaka",
      branchLat: Number(branchLat) || 23.7925,
      branchLng: Number(branchLng) || 90.4078,
      branchRadiusMeters: Math.max(50, Number(branchRadius) || 350),
      shiftName: shiftName.trim() || "Corporate Day",
      shiftStart: shiftStart || "09:00",
      shiftEnd: shiftEnd || "18:00",
      graceMinutes: Math.max(0, Number(graceMinutes) || 0),
      overtimeMultiplier: Math.max(1, Number(overtimeMultiplier) || 1.5),
      adminName: adminName.trim(),
      adminEmail: adminEmail.trim(),
      adminDesignation: adminDesignation.trim() || "System Administrator",
      adminEmployeeCode: adminCode.trim() || "ADM-001",
      adminKioskPin: adminPin.replace(/\D/g, "").slice(0, 6).padStart(4, "0"),
      baseSalaryBdt: Math.max(0, Number(baseSalaryBdt) || 0),
      licenseRecord: verifiedLicense,
    });
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[70] bg-zinc-950/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      >
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.98 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden my-auto"
        >
          {/* Header */}
          <div className="px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
            <CountedLogo
              size={34}
              showWordmark={true}
              subtitle={tr(
                "Workspace Initialization · Powered by Octesy",
                "ওয়ার্কস্পেস সেটআপ · পাওয়ার্ড বাই অক্টেসি",
              )}
            />
            <div className="flex items-center gap-2 shrink-0">
              {onChangeLanguage && (
                <button
                  type="button"
                  onClick={() => onChangeLanguage(lang === "en" ? "bn" : "en")}
                  className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                >
                  {lang === "en" ? "বাংলা" : "EN"}
                </button>
              )}
              {canDismiss && onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close setup wizard"
                  className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {selectedPath === "choice" ? (
            <div className="p-6 sm:p-8 space-y-6">
              <div className="space-y-1.5">
                <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-white">
                  {tr(
                    "Choose How You Want to Start Counted",
                    "কাউন্টেড কীভাবে শুরু করতে চান তা নির্বাচন করুন",
                  )}
                </h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  {tr(
                    "Launch a clean production workspace for your organization with zero sample records, or explore the pre-populated 14-day Bangladesh evaluation workspace.",
                    "কোনো নমুনা ডেটা ছাড়া আপনার প্রতিষ্ঠানের জন্য পরিচ্ছন্ন প্রোডাকশন ওয়ার্কস্পেস শুরু করুন, অথবা ১৪ দিনের ডেমো মূল্যায়ন দেখুন।",
                  )}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Clean Production Company Card */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPath("clean");
                    setStep(1);
                  }}
                  className="text-left p-5 rounded-xl border-2 border-teal-600/80 dark:border-teal-500/70 bg-teal-50/40 dark:bg-teal-950/20 hover:bg-teal-50 dark:hover:bg-teal-950/35 transition-colors space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="p-2.5 rounded-lg bg-teal-700 text-white">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                      {tr("Recommended for Buyers", "ব্যবহার ও ক্রেতাদের জন্য")}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                      {tr("Set Up My Own Company", "নিজের কোম্পানি সেটআপ করুন")}
                    </h3>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                      {tr(
                        "Starts with 0 fake employees or logs. Configure your company name, office GPS geofence, shift timings, and primary Admin account.",
                        "০টি ভুয়া কর্মী বা লগ দিয়ে শুরু হয়। আপনার কোম্পানির নাম, অফিস জিওফেন্স, শিফট সময় ও প্রধান অ্যাডমিন অ্যাকাউন্ট সেট করুন।",
                      )}
                    </p>
                  </div>
                  <div className="pt-1 text-xs font-semibold text-teal-700 dark:text-teal-400">
                    {tr("Start Clean Setup →", "পরিচ্ছন্ন সেটআপ শুরু করুন →")}
                  </div>
                </button>

                {/* Demo Evaluation Card */}
                <button
                  type="button"
                  onClick={onSelectDemoMode}
                  className="text-left p-5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 hover:border-zinc-400 dark:hover:border-zinc-500 transition-colors space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="p-2.5 rounded-lg bg-zinc-900 dark:bg-zinc-800 text-white">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                      {tr("14-Day Evaluation", "১৪-দিনের মূল্যায়ন")}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                      {tr("Explore Demo Workspace", "ডেমো ওয়ার্কস্পেস দেখুন")}
                    </h3>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {tr(
                        "Loads Octesy Bangladesh Ltd. with sample staff, 3-month rosters, BDT payroll slabs, IT custody, and attendance timelines.",
                        "নমুনা কর্মী, ৩-মাসের রোস্টার, বিডিটি পেরোল, আইটি অ্যাসেট এবং উপস্থিতি লগসহ পূর্ণাঙ্গ ডেমো ওয়ার্কস্পেস লোড করে।",
                      )}
                    </p>
                  </div>
                  <div className="pt-1 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    {tr("Launch Demo Mode →", "ডেমো মোড চালু করুন →")}
                  </div>
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => void handleCompleteCleanSetup(e)}
              className="p-6 space-y-5"
            >
              {/* Step Indicator */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center gap-2 text-xs">
                  {[
                    { id: 1 as const, label: tr("1. Company", "১. কোম্পানি") },
                    {
                      id: 2 as const,
                      label: tr("2. Branch & Shift", "২. শাখা ও শিফট"),
                    },
                    {
                      id: 3 as const,
                      label: tr("3. Admin & License", "৩. অ্যাডমিন ও লাইসেন্স"),
                    },
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setStep(s.id)}
                      className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                        step === s.id
                          ? "bg-teal-700 text-white"
                          : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPath("choice")}
                  className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white underline"
                >
                  {tr("Back to Mode Choice", "মোড নির্বাচনে ফিরুন")}
                </button>
              </div>

              {step === 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      {tr(
                        "Company / Organization Name *",
                        "কোম্পানি / প্রতিষ্ঠানের নাম *",
                      )}
                    </label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder={tr(
                        "e.g., Apex Apparel & Tech Ltd.",
                        "যেমন: অ্যাপেক্স টেকনোলজি লিমিটেড",
                      )}
                      className="w-full px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      {tr(
                        "Country / Holiday Region",
                        "দেশ / ছুটির ক্যালেন্ডার",
                      )}
                    </label>
                    <input
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-950 dark:text-white"
                    />
                  </div>
                  <div className="flex items-end">
                    <label className="w-full flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950">
                      <span className="font-medium text-zinc-700 dark:text-zinc-200">
                        {tr(
                          "Include Bangladesh 2026 Govt Holidays",
                          "বাংলাদেশ ২০২৬ সরকারি ছুটি যুক্ত করুন",
                        )}
                      </span>
                      <input
                        type="checkbox"
                        checked={includeBdHolidays}
                        onChange={(e) => setIncludeBdHolidays(e.target.checked)}
                        className="rounded text-teal-600"
                      />
                    </label>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                        <MapPin className="w-3.5 h-3.5 inline mr-1 text-teal-600" />
                        {tr(
                          "Primary Office / Branch Name",
                          "প্রধান অফিস / শাখার নাম",
                        )}
                      </label>
                      <input
                        type="text"
                        value={branchName}
                        onChange={(e) => setBranchName(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                        {tr("Office Street Address", "অফিসের ঠিকানা")}
                      </label>
                      <input
                        type="text"
                        value={branchAddress}
                        onChange={(e) => setBranchAddress(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-950 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
                    <div>
                      <label className="block font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                        {tr("Latitude", "অক্ষাংশ")}
                      </label>
                      <input
                        type="number"
                        step="0.0001"
                        value={branchLat}
                        onChange={(e) => setBranchLat(Number(e.target.value))}
                        className="w-full px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                        {tr("Longitude", "দ্রাঘিমাংশ")}
                      </label>
                      <input
                        type="number"
                        step="0.0001"
                        value={branchLng}
                        onChange={(e) => setBranchLng(Number(e.target.value))}
                        className="w-full px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                        {tr("Geofence (m)", "জিওফেন্স (মি.)")}
                      </label>
                      <input
                        type="number"
                        min={50}
                        max={20000}
                        value={branchRadius}
                        onChange={(e) =>
                          setBranchRadius(Number(e.target.value))
                        }
                        className="w-full px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-950 dark:text-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleUseCurrentGps}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-teal-600 text-teal-700 dark:text-teal-400 font-semibold hover:bg-teal-50 dark:hover:bg-teal-950/30"
                    >
                      <Compass className="w-3.5 h-3.5" />
                      <span>{tr("Use GPS", "বর্তমান GPS")}</span>
                    </button>
                  </div>
                  {gpsStatus && (
                    <p className="text-[11px] text-teal-700 dark:text-teal-400">
                      {gpsStatus}
                    </p>
                  )}

                  <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                        <Clock className="w-3 h-3 inline mr-1" />
                        {tr("Shift Name", "শিফটের নাম")}
                      </label>
                      <input
                        type="text"
                        value={shiftName}
                        onChange={(e) => setShiftName(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                        {tr("Start", "শুরু")}
                      </label>
                      <input
                        type="time"
                        value={shiftStart}
                        onChange={(e) => setShiftStart(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                        {tr("End", "শেষ")}
                      </label>
                      <input
                        type="time"
                        value={shiftEnd}
                        onChange={(e) => setShiftEnd(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                        {tr("Grace (m)", "ছাড় (মি.)")}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={120}
                        value={graceMinutes}
                        onChange={(e) =>
                          setGraceMinutes(Number(e.target.value))
                        }
                        className="w-full px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                        {tr("OT Mult", "ওটি গুণক")}
                      </label>
                      <input
                        type="number"
                        step="0.25"
                        min={1}
                        max={4}
                        value={overtimeMultiplier}
                        onChange={(e) =>
                          setOvertimeMultiplier(Number(e.target.value))
                        }
                        className="w-full px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-950 dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      <UserCheck className="w-3.5 h-3.5 inline mr-1 text-teal-600" />
                      {tr("Primary Admin Name *", "প্রধান অ্যাডমিনের নাম *")}
                    </label>
                    <input
                      type="text"
                      required
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      placeholder={tr(
                        "e.g., Rafiqul Islam",
                        "যেমন: রফিকুল ইসলাম",
                      )}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      {tr("Admin Work Email *", "অ্যাডমিন ইমেইল *")}
                    </label>
                    <input
                      type="email"
                      required
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="hr@yourcompany.com"
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                      {tr("Designation", "পদবি")}
                    </label>
                    <input
                      type="text"
                      value={adminDesignation}
                      onChange={(e) => setAdminDesignation(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-950 dark:text-white"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                        {tr("Code", "কোড")}
                      </label>
                      <input
                        type="text"
                        value={adminCode}
                        onChange={(e) => setAdminCode(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                        {tr("Kiosk PIN", "কিয়স্ক পিন")}
                      </label>
                      <input
                        type="text"
                        value={adminPin}
                        onChange={(e) =>
                          setAdminPin(
                            e.target.value.replace(/\D/g, "").slice(0, 6),
                          )
                        }
                        className="w-full px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                        {tr("Salary (BDT)", "বেতন (BDT)")}
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={baseSalaryBdt}
                        onChange={(e) =>
                          setBaseSalaryBdt(Number(e.target.value))
                        }
                        className="w-full px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-950 dark:text-white"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                    <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      <KeyRound className="w-3.5 h-3.5 inline mr-1 text-teal-600" />
                      {tr(
                        "Commercial License Key (Optional — leave blank for 14-day evaluation)",
                        "কমার্শিয়াল লাইসেন্স কী (ঐচ্ছিক — ১৪ দিনের মূল্যায়নের জন্য খালি রাখুন)",
                      )}
                    </label>
                    <input
                      type="text"
                      value={licenseInput}
                      onChange={(e) => setLicenseInput(e.target.value)}
                      placeholder="OCT-PRO-20271231-APEX-... or CTD1...."
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-950 dark:text-white"
                    />
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  {errorMsg}
                </div>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-zinc-200 dark:border-zinc-800">
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {tr(
                    "All existing demo records will stay cleared.",
                    "কোনো ভুয়া ডেমো রেকর্ড থাকবে না।",
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {step < 3 ? (
                    <button
                      type="button"
                      onClick={() => setStep((prev) => (prev === 1 ? 2 : 3))}
                      className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
                    >
                      {tr("Continue →", "পরবর্তী →")}
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {submitting
                          ? tr("Verifying...", "যাচাই চলছে...")
                          : tr(
                              "Launch Clean Workspace",
                              "পরিচ্ছন্ন ওয়ার্কস্পেস চালু করুন",
                            )}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </form>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
