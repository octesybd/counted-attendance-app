import React, { createContext, useContext } from "react";
import type { LanguageCode, WeekdayKey } from "../types";

export const TRANSLATIONS: Record<LanguageCode, Record<string, string>> = {
  en: {
    app_name: "Counted",
    app_tagline: "Every One. Every hour.",
    tagline: "Every One. Every hour.",
    powered_by: "Powered by Octesy",
    poweredBy: "Powered by Octesy",
    search_placeholder: "Global search...",
    globalSearch: "Global search...",
    nav_group_ops: "Operations",
    nav_group_finance: "Finance & Field",
    nav_group_people: "People & Talent",
    nav_group_workplace: "Workplace & IT",
    nav_group_admin: "Monitoring & Admin",
    nav_dashboard: "Dashboard",
    nav_clock: "Time Terminal",
    nav_terminal: "Time Terminal",
    nav_roster: "Shift Roster",
    nav_payroll: "Payroll (BDT)",
    nav_expenses: "Expenses & Claims",
    nav_projects: "Projects & Tasks",
    nav_kiosk: "Map & Kiosk",
    nav_employees: "Employees & Depts",
    nav_leaves: "Leaves & Holidays",
    nav_performance: "Probation & KPI",
    nav_recruitment: "Recruitment",
    nav_assets: "IT Assets & Custody",
    nav_announcements: "Announcements",
    nav_helpdesk: "Helpdesk & Tickets",
    nav_timeline: "Activity & Timelines",
    nav_alerts: "Access & Settings",
    header_dashboard: "Live Operations Dashboard",
    header_clock: "Workstation & Attendance Terminal",
    header_roster: "Monthly & 3-Month Rolling Roster",
    header_payroll: "Monthly BDT Payroll & Payslips",
    header_expenses: "Expenses & Field Conveyance Claims",
    header_projects: "Projects, Tasks & Billable Hours",
    header_kiosk: "Live Geofence Map & Entrance Kiosk",
    header_employees: "Departments, Org Chart & Document Vault",
    header_leaves: "Leave Approvals, Comp-Off & Holidays",
    header_performance: "Probation Reviews & KPI Evaluations",
    header_recruitment: "Talent Pipeline & Candidate Onboarding",
    header_assets: "IT Assets & Equipment Custody Register",
    header_announcements: "Company Announcements & Policy Read-Receipts",
    header_helpdesk: "Employee Helpdesk & HR Tickets",
    header_timeline: "Workstation Activity, Rules & Timelines",
    header_alerts: "Access Control, Settings & Notifications",
    clockOn: "Clock ON",
    clockOut: "Clock OUT",
    startBreak: "Start Meal Break",
    resumeWork: "Resume Work",
    exportExcel: "Export Excel",
    exportPdf: "Export PDF",
    dashboardOverview: "Operations & Attendance Overview",
    kioskTitle: "Office Entrance Tablet Kiosk (4-Digit PIN & QR)",
    kioskSubtitle:
      "Scan QR staff badge or enter 4-digit PIN to Clock ON / Clock OUT.",
    kioskPunchBtn: "Verify PIN & Punch Attendance",
    payrollTitle: "Monthly Payroll, NBR Tax & PDF Payslips",
    payslipNetLabel: "Net Payable Salary",
    payslipDeductionTax: "NBR Income Tax (TDS)",
    payslipDeductionPf: "Employee Provident Fund",
    payslipDeductionLoan: "Loan / Advance Installment",
    payslipEmployerPf: "Employer PF Contribution",
    payslipGratuity: "Monthly Gratuity Accrual",
    employeeDirTitle: "Employees & Shift Directory",
    addEmployee: "Add Employee",
  },
  bn: {
    app_name: "Counted",
    app_tagline: "প্রতিজন কর্মী। প্রতিটি ঘণ্টা।",
    tagline: "প্রতিজন কর্মী। প্রতিটি ঘণ্টা।",
    powered_by: "পাওয়ার্ড বাই অক্টেসি (Octesy)",
    poweredBy: "পাওয়ার্ড বাই অক্টেসি (Octesy)",
    search_placeholder: "গ্লোবাল সার্চ...",
    globalSearch: "গ্লোবাল সার্চ...",
    nav_group_ops: "অপারেশনস",
    nav_group_finance: "ফাইন্যান্স ও ফিল্ড",
    nav_group_people: "মানবসম্পদ ও ট্যালেন্ট",
    nav_group_workplace: "কর্মক্ষেত্র ও আইটি",
    nav_group_admin: "মনিটরিং ও অ্যাডমিন",
    nav_dashboard: "ড্যাশবোর্ড",
    nav_clock: "টাইম টার্মিনাল",
    nav_terminal: "টাইম টার্মিনাল",
    nav_roster: "শিফট রোস্টার",
    nav_payroll: "বেতন ও পেরোল (BDT)",
    nav_expenses: "খরচ ও ফিল্ড দাবি",
    nav_projects: "প্রজেক্ট ও টাস্ক",
    nav_kiosk: "ম্যাপ ও কিয়স্ক",
    nav_employees: "কর্মচারী ও বিভাগ",
    nav_leaves: "ছুটি ও সরকারি দিবস",
    nav_performance: "প্রবেশন ও কেপিআই",
    nav_recruitment: "নিয়োগ ও অনবোর্ডিং",
    nav_assets: "আইটি অ্যাসেট ও কাস্টডি",
    nav_announcements: "ঘোষণা ও নীতিমালা",
    nav_helpdesk: "হেল্পডেস্ক ও টিকেট",
    nav_timeline: "অ্যাক্টিভিটি ও টাইমলাইন",
    nav_alerts: "অ্যাক্সেস ও সেটিংস",
    header_dashboard: "লাইভ অপারেশনস ড্যাশবোর্ড",
    header_clock: "ওয়ার্কস্টেশন ও উপস্থিতি টার্মিনাল",
    header_roster: "মাসিক ও ৩-মাসের রোলিং রোস্টার",
    header_payroll: "মাসিক বিডিটি বেতন ও পে-স্লিপ",
    header_expenses: "খরচ ও ফিল্ড যাতায়াত বিল",
    header_projects: "প্রজেক্ট, টাস্ক ও বিলযোগ্য ঘণ্টা",
    header_kiosk: "লাইভ জিওফেন্স ম্যাপ ও এন্ট্রান্স কিয়স্ক",
    header_employees: "বিভাগ, অর্গ চার্ট ও ডকুমেন্ট ভল্ট",
    header_leaves: "ছুটি অনুমোদন, কম্প-অফ ও সরকারি ছুটি",
    header_performance: "প্রবেশন ও কেপিআই মূল্যায়ন",
    header_recruitment: "নিয়োগ পাইপলাইন ও অনবোর্ডিং",
    header_assets: "আইটি সরঞ্জাম ও কাস্টডি রেজিস্টার",
    header_announcements: "অফিসিয়াল ঘোষণা ও নীতিমালা",
    header_helpdesk: "কর্মচারী হেল্পডেস্ক ও এইচআর টিকেট",
    header_timeline: "ওয়ার্কস্টেশন অ্যাক্টিভিটি ও টাইমলাইন",
    header_alerts: "অ্যাক্সেস কন্ট্রোল, সেটিংস ও সতর্কতা",
    clockOn: "ক্লক অন",
    clockOut: "ক্লক আউট",
    startBreak: "বিরতি শুরু করুন",
    resumeWork: "কাজ পুনরায় শুরু",
    exportExcel: "এক্সেল এক্সপোর্ট",
    exportPdf: "পিডিএফ এক্সপোর্ট",
    dashboardOverview: "অপারেশনস ও উপস্থিতি সারসংক্ষেপ",
    kioskTitle: "অফিস এন্ট্রান্স ট্যাবলেট কিয়স্ক (পিন ও কিউআর)",
    kioskSubtitle:
      "উপস্থিতি নথিভুক্ত করতে কর্মচারী কিউআর ব্যাজ স্ক্যান করুন অথবা ৪-সংখ্যার পিন দিন।",
    kioskPunchBtn: "পিন যাচাই ও উপস্থিতি দিন",
    payrollTitle: "মাসিক বেতন, এনবিআর কর ও পিডিএফ পে-স্লিপ",
    payslipNetLabel: "নিট প্রদেয় বেতন",
    payslipDeductionTax: "এনবিআর আয়কর (TDS)",
    payslipDeductionPf: "কর্মচারী প্রভিডেন্ট ফান্ড",
    payslipDeductionLoan: "ঋণ / অগ্রিম কিস্তি",
    payslipEmployerPf: "নিয়োগকর্তা পিএফ অবদান",
    payslipGratuity: "মাসিক গ্র্যাচুইটি সঞ্চয়",
    employeeDirTitle: "কর্মচারী ও শিফট ডিরেক্টরি",
    addEmployee: "নতুন কর্মী যোগ",
  },
};

export function t(lang: LanguageCode, key: string): string {
  return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key;
}

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toBnDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatNum(val: number | string, lang: LanguageCode): string {
  const formatted =
    typeof val === "number" ? val.toLocaleString("en-US") : String(val);
  return lang === "bn" ? toBnDigits(formatted) : formatted;
}

const BN_MONTHS = [
  "জানুয়ারি",
  "ফেব্রুয়ারি",
  "মার্চ",
  "এপ্রিল",
  "মে",
  "জুন",
  "জুলাই",
  "আগস্ট",
  "সেপ্টেম্বর",
  "অক্টোবর",
  "নভেম্বর",
  "ডিসেম্বর",
];

const EN_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function formatMonthLocalized(ym: string, lang: LanguageCode): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m || m < 1 || m > 12) return ym;
  if (lang === "bn") {
    return `${BN_MONTHS[m - 1]} ${toBnDigits(y)}`;
  }
  return `${EN_MONTHS[m - 1]} ${y}`;
}

export function formatDateLocalized(
  dateKey: string,
  lang: LanguageCode,
): string {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey;
  if (lang === "en") return dateKey;
  const [y, m, d] = dateKey.split("-").map(Number);
  return `${toBnDigits(d)} ${BN_MONTHS[m - 1]} ${toBnDigits(y)}`;
}

export function formatMinutesLocalized(
  mins: number,
  lang: LanguageCode,
): string {
  const h = Math.floor(Math.max(0, mins) / 60);
  const m = Math.round(Math.max(0, mins) % 60);
  if (lang === "bn") {
    return `${toBnDigits(h)} ঘণ্টা ${toBnDigits(String(m).padStart(2, "0"))} মি.`;
  }
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

const WEEKDAY_BN: Record<WeekdayKey, string> = {
  Sun: "রবি",
  Mon: "সোম",
  Tue: "মঙ্গল",
  Wed: "বুধ",
  Thu: "বৃহঃ",
  Fri: "শুক্র",
  Sat: "শনি",
};

const WEEKDAY_EN: Record<WeekdayKey, string> = {
  Sun: "Sun",
  Mon: "Mon",
  Tue: "Tue",
  Wed: "Wed",
  Thu: "Thu",
  Fri: "Fri",
  Sat: "Sat",
};

export function formatWeekdayLocalized(
  day: WeekdayKey,
  lang: LanguageCode,
): string {
  return lang === "bn" ? WEEKDAY_BN[day] || day : WEEKDAY_EN[day] || day;
}

const STATUS_BN: Record<string, string> = {
  active: "সক্রিয়",
  inactive: "নিষ্ক্রিয়",
  on_break: "বিরতিতে",
  "on-break": "বিরতিতে",
  completed: "সম্পন্ন",
  pending: "অপেক্ষমাণ",
  "pending-approval": "অনুমোদনের অপেক্ষায়",
  approved: "অনুমোদিত",
  rejected: "প্রত্যাখ্যাত",
  open: "খোলা",
  "in-progress": "চলমান",
  resolved: "সমাধানকৃত",
  assigned: "বরাদ্দকৃত",
  returned: "ফেরতপ্রাপ্ত",
  todo: "বাকি",
  done: "সম্পন্ন",
  unread: "অপঠিত",
  acknowledged: "স্বীকৃত",
  dismissed: "বাতিলকৃত",
  applied: "আবেদনকৃত",
  screening: "বাছাই",
  interview: "সাক্ষাৎকার",
  offer: "অফার",
  hired: "নিয়োগপ্রাপ্ত",
  draft: "খসড়া",
  published: "প্রকাশিত",
  healthy: "স্বাভাবিক",
  warning: "সতর্কতা",
  exceeded: "সীমা অতিক্রম",
};

export function translateStatus(status: string, lang: LanguageCode): string {
  if (lang === "en") return status;
  return STATUS_BN[status.toLowerCase()] || status;
}

const ROLE_BN: Record<string, string> = {
  admin: "অ্যাডমিন",
  manager: "ম্যানেজার",
  employee: "কর্মচারী",
};

export function translateRole(role: string, lang: LanguageCode): string {
  if (lang === "en") return role;
  return ROLE_BN[role.toLowerCase()] || role;
}

const DEPT_BN: Record<string, string> = {
  Engineering: "ইঞ্জিনিয়ারিং",
  IT: "আইটি",
  "IT & Infrastructure": "আইটি ও অবকাঠামো",
  HR: "মানবসম্পদ (HR)",
  "People & HR": "মানবসম্পদ ও এইচআর",
  Finance: "ফাইন্যান্স",
  "Finance & Accounts": "ফাইন্যান্স ও হিসাব",
  Operations: "অপারেশনস",
  "Product & Design": "প্রোডাক্ট ও ডিজাইন",
  "Sales & Growth": "সেলস ও প্রবৃদ্ধি",
  "Executive & Admin": "নির্বাহী ও প্রশাসন",
  Admin: "প্রশাসন",
  Sales: "সেলস",
  Marketing: "মার্কেটিং",
  Support: "সাপোর্ট",
  All: "সকল বিভাগ",
};

export function translateDepartment(dept: string, lang: LanguageCode): string {
  if (lang === "en") return dept;
  return DEPT_BN[dept] || dept;
}

export function tr(lang: LanguageCode, en: string, bn: string): string {
  return lang === "bn" ? bn : en;
}

export interface LanguageContextValue {
  lang: LanguageCode;
  isBn: boolean;
  tr: (en: string, bn: string) => string;
  formatNum: (val: number | string) => string;
  formatMonth: (ym: string) => string;
  formatDate: (dateKey: string) => string;
  formatMinutes: (mins: number) => string;
  formatWeekday: (day: WeekdayKey) => string;
  formatStatus: (status: string) => string;
  formatRole: (role: string) => string;
  formatDept: (dept: string) => string;
}

const defaultCtx: LanguageContextValue = {
  lang: "en",
  isBn: false,
  tr: (en) => en,
  formatNum: (v) =>
    typeof v === "number" ? v.toLocaleString("en-US") : String(v),
  formatMonth: (ym) => formatMonthLocalized(ym, "en"),
  formatDate: (d) => d,
  formatMinutes: (m) => formatMinutesLocalized(m, "en"),
  formatWeekday: (d) => formatWeekdayLocalized(d, "en"),
  formatStatus: (s) => s,
  formatRole: (r) => r,
  formatDept: (d) => d,
};

export const LanguageContext = createContext<LanguageContextValue>(defaultCtx);

export const LanguageProvider: React.FC<{
  lang: LanguageCode;
  children: React.ReactNode;
}> = ({ lang, children }) => {
  const value: LanguageContextValue = {
    lang,
    isBn: lang === "bn",
    tr: (en, bn) => (lang === "bn" ? bn : en),
    formatNum: (val) => formatNum(val, lang),
    formatMonth: (ym) => formatMonthLocalized(ym, lang),
    formatDate: (dateKey) => formatDateLocalized(dateKey, lang),
    formatMinutes: (mins) => formatMinutesLocalized(mins, lang),
    formatWeekday: (day) => formatWeekdayLocalized(day, lang),
    formatStatus: (status) => translateStatus(status, lang),
    formatRole: (role) => translateRole(role, lang),
    formatDept: (dept) => translateDepartment(dept, lang),
  };
  return React.createElement(LanguageContext.Provider, { value }, children);
};

export function useLang(): LanguageContextValue {
  return useContext(LanguageContext);
}
