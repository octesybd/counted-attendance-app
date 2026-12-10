import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { AttendanceLog, LanguageCode, LeaveRequest } from "../types";
import { formatMinutesAsHours } from "../data/bangladeshDefaults";
import {
  formatMinutesLocalized,
  toBnDigits,
  translateStatus,
} from "../data/i18n";
import { printUnicodePdfReport } from "./bilingualPdf";

export function exportAttendanceToExcel(
  logs: AttendanceLog[],
  leaves: LeaveRequest[],
  reportTitle: string,
): void {
  const attendanceRows = logs.map((log) => ({
    Date: log.date,
    Employee: log.userName,
    Department: log.department,
    "Clock In (BST)": log.clockInIso ? log.clockInIso.slice(11, 16) : "--",
    "Clock Out (BST)": log.clockOutIso
      ? log.clockOutIso.slice(11, 16)
      : "Active",
    Source: log.source.toUpperCase(),
    Location: log.locationLabel,
    Geofence: log.withinGeofence
      ? "Verified"
      : `Remote (${log.distanceMeters}m)`,
    "Active Hours": formatMinutesAsHours(log.activeMinutes),
    "Break (m)": log.breakMinutes,
    "Idle (m)": log.idleMinutes,
    "Late (m)": log.lateMinutes,
    "Overtime (m)": log.overtimeMinutes,
    Approval: log.approvalStatus.toUpperCase(),
  }));

  const leaveRows = leaves.map((lv) => ({
    Employee: lv.userName,
    Department: lv.department,
    Type: lv.leaveType.toUpperCase(),
    "Start Date": lv.startDate,
    "End Date": lv.endDate,
    Days: lv.daysCount,
    Status: lv.status.toUpperCase(),
    Reason: lv.reason,
  }));

  const timesheetRows = logs.map((log) => {
    const regularMins = Math.max(0, log.activeMinutes - log.overtimeMinutes);
    const latePenaltyDays =
      log.lateMinutes > 0 ? Number((log.lateMinutes / 480).toFixed(2)) : 0;
    return {
      Employee: log.userName,
      Department: log.department,
      Date: log.date,
      "Regular Hours": formatMinutesAsHours(regularMins),
      "Break Hours": formatMinutesAsHours(log.breakMinutes),
      "Overtime Hours": formatMinutesAsHours(log.overtimeMinutes),
      "Late Deduction (Days)": latePenaltyDays,
      "Net Payable Hours": formatMinutesAsHours(
        log.activeMinutes + log.overtimeMinutes * 1.5,
      ),
      Status: log.approvalStatus.toUpperCase(),
    };
  });

  const wb = XLSX.utils.book_new();
  const wsAttendance = XLSX.utils.json_to_sheet(attendanceRows);
  XLSX.utils.book_append_sheet(wb, wsAttendance, "Whole Team Day Report");

  const wsTimesheets = XLSX.utils.json_to_sheet(timesheetRows);
  XLSX.utils.book_append_sheet(wb, wsTimesheets, "Automatic Timesheets");

  if (leaveRows.length > 0) {
    const wsLeaves = XLSX.utils.json_to_sheet(leaveRows);
    XLSX.utils.book_append_sheet(wb, wsLeaves, "Leave & Approvals");
  }

  const safeSlug = reportTitle.toLowerCase().replace(/[^a-z0-9]+/g, "_");
  XLSX.writeFile(wb, `Counted_${safeSlug}.xlsx`);
}

export function exportAttendanceToCSV(
  logs: AttendanceLog[],
  filenameSlug: string,
): void {
  const headers = [
    "Date",
    "Employee",
    "Department",
    "Clock ON",
    "Clock OUT",
    "Source",
    "Location",
    "Geofence Verified",
    "Active Minutes",
    "Idle Minutes",
    "Break Minutes",
    "Late Minutes",
    "Overtime Minutes",
    "Approval Status",
    "Integrity Hash",
  ];

  const rows = logs.map((log) => [
    log.date,
    `"${log.userName.replace(/"/g, '""')}"`,
    `"${log.department.replace(/"/g, '""')}"`,
    log.clockInIso ? log.clockInIso.slice(11, 16) : "",
    log.clockOutIso ? log.clockOutIso.slice(11, 16) : "Active",
    log.source,
    `"${log.locationLabel.replace(/"/g, '""')}"`,
    log.withinGeofence ? "Yes" : "No",
    log.activeMinutes,
    log.idleMinutes,
    log.breakMinutes,
    log.lateMinutes,
    log.overtimeMinutes,
    log.approvalStatus,
    log.integrityHash,
  ]);

  const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join(
    "\n",
  );
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `Counted_${filenameSlug}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportAttendanceToPDF(
  logs: AttendanceLog[],
  reportTitle: string,
  subtitle: string,
  lang: LanguageCode = "en",
): void {
  if (lang === "bn") {
    printUnicodePdfReport({
      title: `Counted — ${reportTitle}`,
      subtitle: `প্রতিজন কর্মী। প্রতিটি ঘণ্টা। | ${subtitle}`,
      lang: "bn",
      columns: [
        "তারিখ",
        "কর্মচারী",
        "বিভাগ",
        "ক্লক অন",
        "ক্লক আউট",
        "জিওফেন্স",
        "কার্যকর ঘণ্টা",
        "বিলম্ব",
        "ওভারটাইম",
        "অনুমোদন",
      ],
      rows: logs.map((log) => [
        toBnDigits(log.date),
        log.userName,
        log.department,
        log.clockInIso ? toBnDigits(log.clockInIso.slice(11, 16)) : "--",
        log.clockOutIso ? toBnDigits(log.clockOutIso.slice(11, 16)) : "সক্রিয়",
        log.withinGeofence
          ? "অফিস যাচাইকৃত"
          : `ফিল্ড (${toBnDigits(log.distanceMeters)} মি.)`,
        formatMinutesLocalized(log.activeMinutes, "bn"),
        `${toBnDigits(log.lateMinutes)} মি.`,
        `${toBnDigits(log.overtimeMinutes)} মি.`,
        translateStatus(log.approvalStatus, "bn"),
      ]),
    });
    return;
  }

  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });

  doc.setFontSize(16);
  doc.setTextColor(9, 9, 11);
  doc.text(`Counted — ${reportTitle}`, 40, 44);

  doc.setFontSize(10);
  doc.setTextColor(113, 113, 122);
  doc.text(`Every One. Every hour. | ${subtitle} | Powered by Octesy`, 40, 62);

  const tableRows = logs.map((log) => [
    log.date,
    log.userName,
    log.department,
    log.clockInIso ? log.clockInIso.slice(11, 16) : "--",
    log.clockOutIso ? log.clockOutIso.slice(11, 16) : "Active",
    log.withinGeofence ? "HQ Verified" : `Remote (${log.distanceMeters}m)`,
    formatMinutesAsHours(log.activeMinutes),
    `${log.lateMinutes}m`,
    `${log.overtimeMinutes}m`,
    log.approvalStatus.toUpperCase(),
  ]);

  autoTable(doc, {
    startY: 80,
    head: [
      [
        "Date",
        "Employee",
        "Dept",
        "Clock ON (BST)",
        "Clock OUT (BST)",
        "Geofence",
        "Active",
        "Late",
        "OT",
        "Approval",
      ],
    ],
    body: tableRows,
    theme: "grid",
    styles: {
      fontSize: 8.5,
      cellPadding: 6,
      textColor: [24, 24, 27],
    },
    headStyles: {
      fillColor: [15, 118, 110],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    alternateRowStyles: {
      fillColor: [250, 250, 250],
    },
  });

  const safeSlug = reportTitle.toLowerCase().replace(/[^a-z0-9]+/g, "_");
  doc.save(`Counted_${safeSlug}.pdf`);
}
