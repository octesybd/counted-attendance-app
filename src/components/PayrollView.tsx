import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import {
  Banknote,
  Building,
  Calculator,
  FileSpreadsheet,
  FileText,
  Gift,
  Lock,
  Plus,
  Smartphone,
  Wallet,
} from "lucide-react";
import {
  calculateBangladeshMonthlyTax,
  calculateFullAndFinalSettlementBDT,
  formatMonthLabel,
  getBangladeshDateKey,
} from "../data/bangladeshDefaults";
import { t, useLang } from "../data/i18n";
import { printUnicodePdfReport } from "../utils/bilingualPdf";
import type {
  AttendanceLog,
  EmployeeLoan,
  ExpenseClaim,
  FieldVisitClaim,
  LanguageCode,
  PayrollConfig,
  ShiftPolicy,
  UserProfile,
} from "../types";
import { AdminLockGate } from "./AdminLockGate";
import { ResizableDataTable, type ResizableColumn } from "./ResizableDataTable";

interface PayrollViewProps {
  employees: UserProfile[];
  attendanceLogs: AttendanceLog[];
  fieldClaims: FieldVisitClaim[];
  expenseClaims?: ExpenseClaim[];
  employeeLoans?: EmployeeLoan[];
  payrollProfiles: Record<string, PayrollConfig>;
  shift: ShiftPolicy;
  companyName: string;
  canManagePayroll: boolean;
  requireOtPreApproval?: boolean;
  adminLockEnabled?: boolean;
  adminToken?: string | null;
  lang?: LanguageCode;
  onAdminUnlocked?: (token: string) => void;
  onAdminRelock?: () => void;
  onUpdatePayrollConfig: (uid: string, patch: Partial<PayrollConfig>) => void;
  onAddLoan?: (loan: EmployeeLoan) => void;
  onAuditPayrollExport: (summary: string) => void;
}

export const PayrollView: React.FC<PayrollViewProps> = ({
  employees,
  attendanceLogs,
  fieldClaims,
  expenseClaims = [],
  employeeLoans = [],
  payrollProfiles,
  shift,
  companyName,
  canManagePayroll,
  requireOtPreApproval = false,
  adminLockEnabled = false,
  adminToken = null,
  lang: propLang,
  onAdminUnlocked = () => {},
  onAdminRelock = () => {},
  onUpdatePayrollConfig,
  onAddLoan,
  onAuditPayrollExport,
}) => {
  const ctx = useLang();
  const activeLang = ctx.lang || propLang || "en";
  const { isBn, tr, formatNum, formatMonth, formatStatus, formatDept } = ctx;

  const formatBDT = (amount: number): string =>
    `৳${formatNum(Math.round(amount))}`;

  const todayKey = getBangladeshDateKey();
  const [subTab, setSubTab] = useState<"register" | "loans" | "settlement">(
    "register",
  );
  const [selectedMonth, setSelectedMonth] = useState(todayKey.slice(0, 7));
  const [festivalMode, setFestivalMode] = useState<
    "none" | "eid-fitr" | "eid-adha"
  >("none");

  // New loan state
  const [loanUid, setLoanUid] = useState(employees[0]?.uid || "");
  const [loanTitle, setLoanTitle] = useState("");
  const [loanTotal, setLoanTotal] = useState(25000);
  const [loanInstallment, setLoanInstallment] = useState(5000);

  // Final Settlement calculator state
  const [exitUid, setExitUid] = useState(employees[0]?.uid || "");
  const [workedDays, setWorkedDays] = useState(18);
  const [yearsService, setYearsService] = useState(2);
  const [unusedElDays, setUnusedElDays] = useState(14);
  const [pfEmpAccum, setPfEmpAccum] = useState(84000);
  const [pfVestingPct, setPfVestingPct] = useState(100);

  const payrollRows = useMemo(() => {
    return employees.map((emp) => {
      const existingCfg = payrollProfiles[emp.uid];
      const cfg: PayrollConfig = {
        baseSalaryBdt: existingCfg?.baseSalaryBdt ?? 50000,
        festivalBonusPct: existingCfg?.festivalBonusPct ?? 50,
        conveyanceAllowanceBdt: existingCfg?.conveyanceAllowanceBdt ?? 3000,
        kioskPin: existingCfg?.kioskPin ?? "1099",
        bankName: existingCfg?.bankName ?? "BRAC Bank PLC",
        bankAccountNumber: existingCfg?.bankAccountNumber ?? "205190001122",
        mfsProvider: existingCfg?.mfsProvider ?? "bKash",
        mfsNumber: existingCfg?.mfsNumber ?? "01700000000",
        pfEmployeePct: existingCfg?.pfEmployeePct ?? 8,
        pfEmployerPct: existingCfg?.pfEmployerPct ?? 8,
        tinNumber: existingCfg?.tinNumber ?? "TIN-UNASSIGNED",
        investmentRebateBdt: existingCfg?.investmentRebateBdt ?? 0,
      };

      const monthLogs = attendanceLogs.filter(
        (l) => l.userId === emp.uid && l.date.startsWith(selectedMonth),
      );
      const presentDays = monthLogs.length;
      const lateCount = monthLogs.filter((l) => l.isLate).length;
      const otMinutes = monthLogs.reduce((acc, l) => {
        if (requireOtPreApproval && l.overtimeApproved === false) return acc;
        return acc + l.overtimeMinutes;
      }, 0);
      const activeMinutes = monthLogs.reduce(
        (acc, l) => acc + l.activeMinutes,
        0,
      );

      const dailyRate = cfg.baseSalaryBdt / 26;
      const hourlyRate = dailyRate / 8;
      const overtimePay = Math.round(
        (otMinutes / 60) * hourlyRate * shift.overtimeMultiplier,
      );

      const penaltyBlocks = Math.floor(
        lateCount / Math.max(1, shift.latePenaltyThreshold),
      );
      const lateDeduction = Math.round(penaltyBlocks * 0.5 * dailyRate);

      const approvedFieldClaims = fieldClaims
        .filter(
          (c) =>
            c.userId === emp.uid &&
            c.status === "approved" &&
            c.date.startsWith(selectedMonth),
        )
        .reduce((acc, c) => acc + c.conveyanceBdt, 0);

      const approvedExpenses = expenseClaims
        .filter(
          (ex) =>
            ex.userId === emp.uid &&
            ex.status === "approved" &&
            ex.date.startsWith(selectedMonth),
        )
        .reduce((acc, ex) => acc + ex.amountBdt, 0);

      const bonusPay =
        festivalMode !== "none"
          ? Math.round((cfg.baseSalaryBdt * cfg.festivalBonusPct) / 100)
          : 0;

      const grossEarnings =
        cfg.baseSalaryBdt + cfg.conveyanceAllowanceBdt + overtimePay + bonusPay;

      const taxSummary = calculateBangladeshMonthlyTax(
        grossEarnings,
        cfg.investmentRebateBdt ?? 0,
      );
      const pfEmployeeBdt = Math.round(
        (cfg.baseSalaryBdt * (cfg.pfEmployeePct ?? 0)) / 100,
      );
      const pfEmployerBdt = Math.round(
        (cfg.baseSalaryBdt * (cfg.pfEmployerPct ?? 0)) / 100,
      );
      const gratuityAccrualBdt = Math.round(cfg.baseSalaryBdt * 0.0833);

      const loanDeductionBdt = employeeLoans
        .filter(
          (ln) =>
            ln.userId === emp.uid &&
            ln.status === "active" &&
            ln.remainingBdt > 0,
        )
        .reduce(
          (acc, ln) =>
            acc + Math.min(ln.remainingBdt, ln.monthlyInstallmentBdt),
          0,
        );

      const totalAllowance =
        cfg.conveyanceAllowanceBdt + approvedFieldClaims + approvedExpenses;
      const totalDeductions =
        lateDeduction +
        taxSummary.monthlyTdsBdt +
        pfEmployeeBdt +
        loanDeductionBdt;

      const netPay = Math.max(
        0,
        cfg.baseSalaryBdt +
          totalAllowance +
          overtimePay +
          bonusPay -
          totalDeductions,
      );

      return {
        id: emp.uid,
        emp,
        cfg,
        presentDays,
        lateCount,
        otMinutes,
        activeMinutes,
        overtimePay,
        lateDeduction,
        approvedClaims: approvedFieldClaims + approvedExpenses,
        totalAllowance,
        bonusPay,
        tdsTaxBdt: taxSummary.monthlyTdsBdt,
        pfEmployeeBdt,
        pfEmployerBdt,
        gratuityAccrualBdt,
        loanDeductionBdt,
        netPay,
      };
    });
  }, [
    employees,
    payrollProfiles,
    attendanceLogs,
    fieldClaims,
    expenseClaims,
    employeeLoans,
    selectedMonth,
    shift,
    festivalMode,
    requireOtPreApproval,
  ]);

  type PayrollRow = (typeof payrollRows)[number];

  const totals = useMemo(() => {
    return payrollRows.reduce(
      (acc, r) => ({
        base: acc.base + r.cfg.baseSalaryBdt,
        overtime: acc.overtime + r.overtimePay,
        taxesAndPf:
          acc.taxesAndPf + r.tdsTaxBdt + r.pfEmployeeBdt + r.loanDeductionBdt,
        net: acc.net + r.netPay,
      }),
      { base: 0, overtime: 0, taxesAndPf: 0, net: 0 },
    );
  }, [payrollRows]);

  const handleDownloadPayslipPDF = (row: PayrollRow) => {
    if (isBn) {
      const festivalLabel =
        festivalMode === "eid-adha"
          ? "ঈদুল আজহা বোনাস"
          : festivalMode === "eid-fitr"
            ? "ঈদুল ফিতর বোনাস"
            : "উৎসব বোনাস";
      printUnicodePdfReport({
        lang: "bn",
        title: `${companyName} — মাসিক বেতন পে-স্লিপ`,
        subtitle: `কর্মচারী: ${row.emp.displayName} (${row.emp.employeeCode}) · ${formatDept(row.emp.department)} · মাস: ${formatMonth(selectedMonth)}`,
        columns: ["আয় ও ভাতা (BDT)", "পরিমাণ", "কর্তনসমূহ (BDT)", "পরিমাণ"],
        rows: [
          [
            "মূল মাসিক বেতন",
            formatBDT(row.cfg.baseSalaryBdt),
            t("bn", "payslipDeductionTax"),
            formatBDT(row.tdsTaxBdt),
          ],
          [
            "যাতায়াত ভাতা",
            formatBDT(row.cfg.conveyanceAllowanceBdt),
            `${t("bn", "payslipDeductionPf")} (${formatNum(row.cfg.pfEmployeePct ?? 0)}%)`,
            formatBDT(row.pfEmployeeBdt),
          ],
          [
            `ওভারটাইম (${formatNum(row.otMinutes)} মি. @ ${formatNum(shift.overtimeMultiplier)}x)`,
            formatBDT(row.overtimePay),
            t("bn", "payslipDeductionLoan"),
            formatBDT(row.loanDeductionBdt),
          ],
          [
            "অনুমোদিত দাবি ও খরচ",
            formatBDT(row.approvedClaims),
            `বিলম্বে উপস্থিতি জরিমানা (${formatNum(row.lateCount)}x)`,
            formatBDT(row.lateDeduction),
          ],
          [festivalLabel, formatBDT(row.bonusPay), "", ""],
        ],
        summaryLines: [
          `ব্যাংক হিসাব: ${row.cfg.bankName} · ${row.cfg.bankAccountNumber} | ই-টিআইএন (NBR): ${row.cfg.tinNumber || "প্রযোজ্য নয়"} | উপস্থিত দিন: ${formatNum(row.presentDays)} দিন (${formatNum(row.lateCount)} বিলম্ব)`,
          `${t("bn", "payslipEmployerPf")}: ${formatBDT(row.pfEmployerBdt)} | ${t("bn", "payslipGratuity")}: ${formatBDT(row.gratuityAccrualBdt)}`,
          `${t("bn", "payslipNetLabel")}: ${formatBDT(row.netPay)}`,
        ],
      });
      onAuditPayrollExport(
        tr(
          `Issued NBR/PF PDF Payslip for ${row.emp.displayName} (${selectedMonth})`,
          `${row.emp.displayName}-এর পিডিএফ পে-স্লিপ ইস্যু (${selectedMonth})`,
        ),
      );
      return;
    }

    const doc = new jsPDF({
      orientation: "portrait",
      unit: "pt",
      format: "a4",
    });
    doc.setFontSize(18);
    doc.setTextColor(15, 118, 110);
    doc.text(companyName, 40, 48);

    doc.setFontSize(10);
    doc.setTextColor(82, 82, 91);
    doc.text(
      `Counted Monthly Salary Payslip (${activeLang.toUpperCase()}) · ${formatMonthLabel(selectedMonth)} | Powered by Octesy`,
      40,
      66,
    );

    autoTable(doc, {
      startY: 84,
      theme: "plain",
      styles: { fontSize: 9.5, cellPadding: 3.5 },
      body: [
        [
          "Employee:",
          row.emp.displayName,
          "Employee Code:",
          row.emp.employeeCode,
        ],
        [
          "Department:",
          row.emp.department,
          "e-TIN (NBR):",
          row.cfg.tinNumber || "N/A",
        ],
        [
          "Bank Account:",
          `${row.cfg.bankName} · ${row.cfg.bankAccountNumber}`,
          "Days Logged:",
          `${row.presentDays}d (${row.lateCount} late)`,
        ],
      ],
    });

    autoTable(doc, {
      startY: 162,
      head: [
        ["Earnings & Allowances (BDT)", "Amount", "Deductions (BDT)", "Amount"],
      ],
      body: [
        [
          "Basic Monthly Salary",
          `BDT ${row.cfg.baseSalaryBdt.toLocaleString("en-US")}`,
          t(activeLang, "payslipDeductionTax"),
          `BDT ${row.tdsTaxBdt.toLocaleString("en-US")}`,
        ],
        [
          "Conveyance Allowance",
          `BDT ${row.cfg.conveyanceAllowanceBdt.toLocaleString("en-US")}`,
          `${t(activeLang, "payslipDeductionPf")} (${row.cfg.pfEmployeePct}%)`,
          `BDT ${row.pfEmployeeBdt.toLocaleString("en-US")}`,
        ],
        [
          `Overtime (${row.otMinutes}m @ ${shift.overtimeMultiplier}x)`,
          `BDT ${row.overtimePay.toLocaleString("en-US")}`,
          t(activeLang, "payslipDeductionLoan"),
          `BDT ${row.loanDeductionBdt.toLocaleString("en-US")}`,
        ],
        [
          "Approved Claims & Expenses",
          `BDT ${row.approvedClaims.toLocaleString("en-US")}`,
          `Late Arrival Penalty (${row.lateCount}x)`,
          `BDT ${row.lateDeduction.toLocaleString("en-US")}`,
        ],
        [
          festivalMode === "eid-adha"
            ? "Eid-ul-Azha Bonus"
            : festivalMode === "eid-fitr"
              ? "Eid-ul-Fitr Bonus"
              : "Festival Bonus",
          `BDT ${row.bonusPay.toLocaleString("en-US")}`,
          "",
          "",
        ],
      ],
      headStyles: { fillColor: [15, 118, 110], textColor: [255, 255, 255] },
      theme: "grid",
    });

    const afterTableY =
      (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
        ?.finalY || 340;
    doc.setFontSize(10);
    doc.setTextColor(63, 63, 70);
    doc.text(
      `${t(activeLang, "payslipEmployerPf")}: BDT ${row.pfEmployerBdt.toLocaleString("en-US")}   |   ${t(activeLang, "payslipGratuity")}: BDT ${row.gratuityAccrualBdt.toLocaleString("en-US")}`,
      40,
      afterTableY + 24,
    );

    doc.setFontSize(13);
    doc.setTextColor(9, 9, 11);
    doc.text(
      `${t(activeLang, "payslipNetLabel")}: BDT ${row.netPay.toLocaleString("en-US")}`,
      40,
      afterTableY + 48,
    );

    doc.save(`Payslip_${row.emp.employeeCode}_${selectedMonth}.pdf`);
    onAuditPayrollExport(
      `Issued NBR/PF PDF Payslip for ${row.emp.displayName} (${selectedMonth})`,
    );
  };

  const handleExportBeftnAdvice = () => {
    const headers = [
      "Beneficiary Name",
      "Employee Code",
      "Receiving Bank",
      "Account Number",
      "Payment Channel",
      "Amount (BDT)",
      "Narration",
    ];
    const csvLines = [
      headers.join(","),
      ...payrollRows.map((r) =>
        [
          `"${r.emp.displayName}"`,
          r.emp.employeeCode,
          `"${r.cfg.bankName}"`,
          `"${r.cfg.bankAccountNumber}"`,
          "BEFTN-EFT",
          r.netPay,
          `"${companyName} Salary ${selectedMonth}"`,
        ].join(","),
      ),
    ];
    const blob = new Blob([csvLines.join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `BEFTN_Salary_Advice_${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onAuditPayrollExport(
      tr(
        `Exported BEFTN Bank Salary Advice CSV (${selectedMonth})`,
        `BEFTN ব্যাংক বেতন ফাইল এক্সপোর্ট (${selectedMonth})`,
      ),
    );
  };

  const handleExportMfsBulkCsv = () => {
    const headers = [
      "Employee Code",
      "Staff Name",
      "MFS Wallet",
      "Wallet Number",
      "Net Payout (BDT)",
    ];
    const lines = [
      headers.join(","),
      ...payrollRows
        .filter((r) => r.cfg.mfsProvider && r.cfg.mfsProvider !== "None")
        .map((r) =>
          [
            r.emp.employeeCode,
            `"${r.emp.displayName}"`,
            r.cfg.mfsProvider,
            r.cfg.mfsNumber,
            r.netPay,
          ].join(","),
        ),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `MFS_bKash_Nagad_Bulk_${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onAuditPayrollExport(
      tr(
        `Exported bKash/Nagad MFS Bulk Payout CSV (${selectedMonth})`,
        `বিকাশ/নগদ বাল্ক পেমেন্ট CSV এক্সপোর্ট (${selectedMonth})`,
      ),
    );
  };

  const handleExportPayrollExcel = () => {
    const sheetRows = payrollRows.map((r) => ({
      [tr("Employee Code", "কর্মী কোড")]: r.emp.employeeCode,
      [tr("Name", "নাম")]: r.emp.displayName,
      [tr("Department", "বিভাগ")]: formatDept(r.emp.department),
      "e-TIN": r.cfg.tinNumber,
      [tr("Month", "মাস")]: formatMonth(selectedMonth),
      [tr("Days Logged", "উপস্থিত দিন")]: r.presentDays,
      [tr("Base Salary (BDT)", "মূল বেতন (BDT)")]: r.cfg.baseSalaryBdt,
      [tr("OT Pay (BDT)", "ওভারটাইম ভাতা (BDT)")]: r.overtimePay,
      [tr("Allowances + Claims (BDT)", "ভাতা ও দাবি (BDT)")]: r.totalAllowance,
      [tr("Festival Bonus (BDT)", "উৎসব বোনাস (BDT)")]: r.bonusPay,
      [tr("NBR Tax TDS (BDT)", "এনবিআর কর TDS (BDT)")]: r.tdsTaxBdt,
      [tr("Employee PF (BDT)", "কর্মী পিএফ (BDT)")]: r.pfEmployeeBdt,
      [tr("Employer PF (BDT)", "নিয়োগকর্তা পিএফ (BDT)")]: r.pfEmployerBdt,
      [tr("Gratuity Accrual (BDT)", "গ্র্যাচুইটি (BDT)")]: r.gratuityAccrualBdt,
      [tr("Loan Installment (BDT)", "ঋণের কিস্তি (BDT)")]: r.loanDeductionBdt,
      [tr("Late Penalty (BDT)", "বিলম্ব জরিমানা (BDT)")]: r.lateDeduction,
      [tr("Net Payable (BDT)", "নিট প্রদেয় (BDT)")]: r.netPay,
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(sheetRows);
    XLSX.utils.book_append_sheet(wb, ws, "BDT Payroll");
    XLSX.writeFile(wb, `Counted_Payroll_${selectedMonth}.xlsx`);
    onAuditPayrollExport(
      tr(
        `Exported Full BDT Payroll Excel (${selectedMonth})`,
        `সম্পূর্ণ BDT পেরোল এক্সেল এক্সপোর্ট (${selectedMonth})`,
      ),
    );
  };

  const handleCreateLoanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loanTitle.trim() || !onAddLoan) return;
    const emp = employees.find((x) => x.uid === loanUid) || employees[0];
    if (!emp) return;
    onAddLoan({
      id: `loan_${Date.now()}`,
      userId: emp.uid,
      userName: emp.displayName,
      title: loanTitle.trim(),
      totalAmountBdt: Math.max(500, loanTotal),
      monthlyInstallmentBdt: Math.max(500, loanInstallment),
      remainingBdt: Math.max(500, loanTotal),
      status: "active",
      createdDate: todayKey,
    });
    setLoanTitle("");
  };

  const exitEmployee = employees.find((e) => e.uid === exitUid) || employees[0];
  const exitPayrollCfg = exitEmployee
    ? payrollProfiles[exitEmployee.uid]
    : undefined;
  const exitLoansBdt = employeeLoans
    .filter((ln) => ln.userId === exitUid && ln.status === "active")
    .reduce((acc, ln) => acc + ln.remainingBdt, 0);

  const settlementResult = calculateFullAndFinalSettlementBDT({
    baseSalaryBdt: exitPayrollCfg?.baseSalaryBdt ?? 50000,
    workedDaysInFinalMonth: workedDays,
    yearsOfService: yearsService,
    unusedEarnedLeaveDays: unusedElDays,
    pfAccumulatedEmployeeBdt: pfEmpAccum,
    pfEmployerVestingPct: pfVestingPct,
    outstandingLoanBdt: exitLoansBdt,
  });

  const handleDownloadSettlementPdf = () => {
    if (!exitEmployee) return;
    if (isBn) {
      printUnicodePdfReport({
        lang: "bn",
        title: `${companyName} — চূড়ান্ত নিষ্পত্তি (Full & Final) সনদ`,
        subtitle: `কর্মচারী: ${exitEmployee.displayName} (${exitEmployee.employeeCode}) · ${formatDept(exitEmployee.department)}`,
        columns: ["নিষ্পত্তি উপাদান", "হিসাবের ভিত্তি", "পরিমাণ (BDT)"],
        rows: [
          [
            "চূড়ান্ত মাসের আনুপাতিক বেতন",
            `${formatNum(workedDays)} কর্মদিবস`,
            formatBDT(settlementResult.proratedSalaryBdt),
          ],
          [
            "অব্যবহৃত অর্জিত ছুটি নগদায়ন",
            `${formatNum(unusedElDays)} দিন অবশিষ্ট ছুটি`,
            formatBDT(settlementResult.leaveEncashmentBdt),
          ],
          [
            "বিধিবদ্ধ গ্র্যাচুইটি (বাংলাদেশ শ্রম আইন)",
            `${formatNum(yearsService)} বছর চাকরি`,
            formatBDT(settlementResult.gratuityPayableBdt),
          ],
          [
            "প্রভিডেন্ট ফান্ড নিষ্পত্তি",
            `কর্মী + ${formatNum(pfVestingPct)}% নিয়োগকর্তা ভেস্টিং`,
            formatBDT(settlementResult.pfPayoutBdt),
          ],
          [
            "বকেয়া ঋণ / অগ্রিম সমন্বয়",
            "অবশিষ্ট ঋণ কর্তন",
            `-${formatBDT(settlementResult.loanRecoveryBdt)}`,
          ],
        ],
        summaryLines: [
          `নিট প্রদেয় চূড়ান্ত নিষ্পত্তি: ${formatBDT(settlementResult.netSettlementBdt)}`,
        ],
      });
      onAuditPayrollExport(
        `Issued Final Settlement Certificate for ${exitEmployee.displayName}`,
      );
      return;
    }

    const doc = new jsPDF({
      orientation: "portrait",
      unit: "pt",
      format: "a4",
    });
    doc.setFontSize(17);
    doc.setTextColor(15, 118, 110);
    doc.text(`${companyName} — Full & Final Exit Settlement`, 40, 48);
    doc.setFontSize(10);
    doc.setTextColor(82, 82, 91);
    doc.text(
      `Employee: ${exitEmployee.displayName} (${exitEmployee.employeeCode}) · ${exitEmployee.department}`,
      40,
      68,
    );
    autoTable(doc, {
      startY: 92,
      head: [["Settlement Component", "Calculation Basis", "Amount (BDT)"]],
      body: [
        [
          "Final Month Prorated Salary",
          `${workedDays} worked days`,
          `BDT ${settlementResult.proratedSalaryBdt.toLocaleString("en-US")}`,
        ],
        [
          "Earned Leave Encashment",
          `${unusedElDays} unused EL days`,
          `BDT ${settlementResult.leaveEncashmentBdt.toLocaleString("en-US")}`,
        ],
        [
          "Statutory Gratuity (BD Labor Act)",
          `${yearsService} yr(s) service`,
          `BDT ${settlementResult.gratuityPayableBdt.toLocaleString("en-US")}`,
        ],
        [
          "Provident Fund Settlement",
          `Emp + ${pfVestingPct}% Employer vesting`,
          `BDT ${settlementResult.pfPayoutBdt.toLocaleString("en-US")}`,
        ],
        [
          "Outstanding Loan / Advance Recovery",
          "Less balance owed",
          `-BDT ${settlementResult.loanRecoveryBdt.toLocaleString("en-US")}`,
        ],
      ],
      headStyles: { fillColor: [15, 118, 110], textColor: [255, 255, 255] },
    });
    const fy =
      (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
        ?.finalY || 280;
    doc.setFontSize(13);
    doc.setTextColor(9, 9, 11);
    doc.text(
      `Net Final Settlement Payable: BDT ${settlementResult.netSettlementBdt.toLocaleString("en-US")}`,
      40,
      fy + 34,
    );
    doc.save(`Final_Settlement_${exitEmployee.employeeCode}.pdf`);
    onAuditPayrollExport(
      `Issued Final Settlement Certificate for ${exitEmployee.displayName}`,
    );
  };

  const columns: ResizableColumn<PayrollRow>[] = [
    {
      id: "employee",
      label: tr("Employee", "কর্মচারী"),
      defaultWidth: 205,
      minWidth: 150,
      renderCell: (row) => (
        <div className="min-w-0">
          <div className="font-medium text-zinc-950 dark:text-white truncate">
            {row.emp.displayName}
          </div>
          <div className="text-[11px] text-zinc-500 font-mono truncate">
            {row.emp.employeeCode} · {row.cfg.tinNumber}
          </div>
        </div>
      ),
    },
    {
      id: "base",
      label: tr("Base (BDT)", "মূল বেতন (BDT)"),
      defaultWidth: 120,
      minWidth: 100,
      align: "right",
      renderCell: (row) =>
        canManagePayroll ? (
          <input
            type="number"
            min={5000}
            step={1000}
            aria-label={`${tr("Base salary for", "মূল বেতন:")} ${row.emp.displayName}`}
            value={row.cfg.baseSalaryBdt}
            onChange={(e) =>
              onUpdatePayrollConfig(row.emp.uid, {
                baseSalaryBdt: Math.max(0, Number(e.target.value)),
              })
            }
            className="w-24 px-2 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-right font-mono text-xs text-zinc-900 dark:text-white"
          />
        ) : (
          <span className="font-mono text-xs tabular-nums">
            {formatBDT(row.cfg.baseSalaryBdt)}
          </span>
        ),
    },
    {
      id: "ot",
      label: tr("OT & Claims", "ওভারটাইম ও দাবি"),
      defaultWidth: 125,
      minWidth: 100,
      align: "right",
      renderCell: (row) => (
        <div className="font-mono text-xs tabular-nums">
          <div className="text-teal-700 dark:text-teal-400 font-medium">
            +{formatBDT(row.overtimePay + row.totalAllowance)}
          </div>
          <div className="text-[10px] text-zinc-400">
            {formatNum(row.otMinutes)}
            {tr("m OT", " মি. ওটি")} · {formatBDT(row.bonusPay)}{" "}
            {tr("Eid", "ঈদ")}
          </div>
        </div>
      ),
    },
    {
      id: "taxPf",
      label: tr("NBR Tax & PF", "এনবিআর কর ও পিএফ"),
      defaultWidth: 125,
      minWidth: 105,
      align: "right",
      renderCell: (row) => (
        <div className="font-mono text-xs tabular-nums">
          <div className="text-rose-600 dark:text-rose-400">
            -{formatBDT(row.tdsTaxBdt)} {tr("TDS", "কর")}
          </div>
          <div className="text-[10px] text-zinc-500">
            -{formatBDT(row.pfEmployeeBdt)} {tr("PF", "পিএফ")}
          </div>
        </div>
      ),
    },
    {
      id: "loanPenalty",
      label: tr("Loans & Late", "ঋণ ও বিলম্ব"),
      defaultWidth: 115,
      minWidth: 95,
      align: "right",
      renderCell: (row) => (
        <div className="font-mono text-xs tabular-nums">
          <div className="text-amber-600 dark:text-amber-400">
            -{formatBDT(row.loanDeductionBdt)} {tr("Loan", "ঋণ")}
          </div>
          <div className="text-[10px] text-zinc-500">
            -{formatBDT(row.lateDeduction)} {tr("Late", "বিলম্ব")}
          </div>
        </div>
      ),
    },
    {
      id: "net",
      label: tr("Net Payable", "নিট প্রদেয়"),
      defaultWidth: 125,
      minWidth: 105,
      align: "right",
      renderCell: (row) => (
        <span className="font-mono text-sm font-semibold text-zinc-950 dark:text-white tabular-nums">
          {formatBDT(row.netPay)}
        </span>
      ),
    },
    {
      id: "payslip",
      label: tr("Payslip", "পে-স্লিপ"),
      defaultWidth: 125,
      minWidth: 105,
      align: "right",
      draggable: false,
      renderCell: (row) => (
        <button
          type="button"
          onClick={() => handleDownloadPayslipPDF(row)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-zinc-900 dark:bg-zinc-800 hover:bg-zinc-800 text-white text-xs font-medium whitespace-nowrap"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>{tr("PDF Payslip", "পিডিএফ পে-স্লিপ")}</span>
        </button>
      ),
    },
  ];

  return (
    <AdminLockGate
      title={tr(
        "Admin 2FA Verification Required for BDT Payroll",
        "বিডিটি পেরোল দেখার জন্য অ্যাডমিন পিন যাচাই প্রয়োজন",
      )}
      description={tr(
        "Unlock with your security PIN before inspecting NBR tax deductions, salaries, or exporting BEFTN bank advice files.",
        "এনবিআর কর, বেতন তালিকা বা BEFTN ব্যাংক ফাইল এক্সপোর্ট করার আগে আপনার নিরাপত্তা পিন দিয়ে আনলক করুন।",
      )}
      lockEnabled={adminLockEnabled && canManagePayroll}
      adminToken={adminToken}
      onUnlocked={onAdminUnlocked}
    >
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono text-teal-700 dark:text-teal-400">
              <Banknote className="w-3.5 h-3.5 shrink-0" />
              <span>
                {tr(
                  "NBR TDS · Provident Fund · Gratuity · BEFTN / MFS Bulk Advice",
                  "এনবিআর আয়কর · প্রভিডেন্ট ফান্ড · গ্র্যাচুইটি · BEFTN / MFS বাল্ক পেমেন্ট",
                )}
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
              {t(activeLang, "payrollTitle")}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {adminLockEnabled && canManagePayroll && adminToken && (
              <button
                type="button"
                onClick={onAdminRelock}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{tr("Lock Sheet", "শিট লক করুন")}</span>
              </button>
            )}
            <input
              type="month"
              aria-label={tr("Payroll month", "বেতনের মাস")}
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-xs text-zinc-900 dark:text-white"
            />
            <select
              aria-label={tr("Festival Bonus Cycle", "উৎসব বোনাস চক্র")}
              value={festivalMode}
              onChange={(e) =>
                setFestivalMode(
                  e.target.value as "none" | "eid-fitr" | "eid-adha",
                )
              }
              className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-zinc-800 dark:text-zinc-100"
            >
              <option value="none">
                {tr("No Festival Bonus", "উৎসব বোনাস নেই")}
              </option>
              <option value="eid-fitr">
                {tr("Include Eid-ul-Fitr Bonus", "ঈদুল ফিতর বোনাস যুক্ত")}
              </option>
              <option value="eid-adha">
                {tr("Include Eid-ul-Adha Bonus", "ঈদুল আজহা বোনাস যুক্ত")}
              </option>
            </select>
            <button
              type="button"
              onClick={handleExportBeftnAdvice}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-zinc-800 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap"
            >
              <Building className="w-3.5 h-3.5 text-teal-600" />
              <span>{tr("BEFTN CSV", "BEFTN সিএসভি")}</span>
            </button>
            <button
              type="button"
              onClick={handleExportMfsBulkCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-zinc-800 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap"
            >
              <Smartphone className="w-3.5 h-3.5 text-amber-600" />
              <span>{tr("bKash/Nagad CSV", "বিকাশ/নগদ সিএসভি")}</span>
            </button>
            <button
              type="button"
              onClick={handleExportPayrollExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-xs font-semibold whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{tr("Payroll Excel", "পেরোল এক্সেল")}</span>
            </button>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800">
          {[
            {
              id: "register",
              label: tr(
                "Salary Register & Advice",
                "বেতন রেজিস্টার ও অ্যাডভাইস",
              ),
              icon: Banknote,
            },
            {
              id: "loans",
              label: `${tr("Loans & Advances", "ঋণ ও অগ্রিম")} (${formatNum(employeeLoans.length)})`,
              icon: Wallet,
            },
            {
              id: "settlement",
              label: tr("Full & Final Settlement", "চূড়ান্ত নিষ্পত্তি (F&F)"),
              icon: Calculator,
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

        {subTab === "register" && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  label: tr("Total Base Payroll", "মোট মূল বেতন"),
                  val: formatBDT(totals.base),
                  tone: "text-zinc-950 dark:text-white",
                },
                {
                  label: `${tr("Overtime Pay", "ওভারটাইম ভাতা")} (${formatNum(shift.overtimeMultiplier)}x)`,
                  val: `+${formatBDT(totals.overtime)}`,
                  tone: "text-teal-700 dark:text-teal-400",
                },
                {
                  label: tr(
                    "NBR Tax, PF & Loan Deductions",
                    "এনবিআর কর, পিএফ ও ঋণ কর্তন",
                  ),
                  val: `-${formatBDT(totals.taxesAndPf)}`,
                  tone: "text-rose-600 dark:text-rose-400",
                },
                {
                  label: tr(
                    "Total Net Disbursement (BDT)",
                    "মোট নিট পরিশোধযোগ্য (BDT)",
                  ),
                  val: formatBDT(totals.net),
                  tone: "text-teal-700 dark:text-teal-400",
                },
              ].map((item, idx) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, delay: idx * 0.04 }}
                  className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4"
                >
                  <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {item.label}
                  </div>
                  <div
                    className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${item.tone}`}
                  >
                    {item.val}
                  </div>
                </motion.div>
              ))}
            </div>

            <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <Gift className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                  <h2 className="font-display text-sm font-semibold text-zinc-950 dark:text-white">
                    {formatMonth(selectedMonth)}{" "}
                    {tr(
                      "BDT Salary Register & Tax Engine",
                      "বিডিটি বেতন রেজিস্টার ও কর ইঞ্জিন",
                    )}
                  </h2>
                </div>
                <span className="text-xs font-mono text-zinc-500">
                  {formatNum(payrollRows.length)}{" "}
                  {tr(
                    "staff · Approved expenses & loan installments auto-synced",
                    "জন কর্মী · অনুমোদিত খরচ ও ঋণের কিস্তি স্বয়ংক্রিয়ভাবে সমন্বিত",
                  )}
                </span>
              </div>

              <ResizableDataTable
                tableId="payroll_register_v2"
                rows={payrollRows}
                rowKey={(r) => r.emp.uid}
                columns={columns}
              />
            </section>
          </>
        )}

        {subTab === "loans" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-white pb-3 border-b border-zinc-100 dark:border-zinc-800">
                {tr(
                  "Issue Staff Salary Advance / Loan",
                  "কর্মীর অগ্রিম বেতন বা ঋণ প্রদান",
                )}
              </h2>
              <form onSubmit={handleCreateLoanSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Employee", "কর্মচারী")}
                  </label>
                  <select
                    value={loanUid}
                    onChange={(e) => setLoanUid(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                  >
                    {employees.map((e) => (
                      <option key={e.uid} value={e.uid}>
                        {e.displayName} ({e.employeeCode})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Advance Purpose", "ঋণ / অগ্রিমের উদ্দেশ্য")}
                  </label>
                  <input
                    type="text"
                    required
                    value={loanTitle}
                    onChange={(e) => setLoanTitle(e.target.value)}
                    placeholder={tr(
                      "e.g., Medical Advance / Laptop Loan",
                      "যেমন: চিকিৎসা অগ্রিম / ল্যাপটপ ঋণ",
                    )}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      {tr("Total Amount (BDT)", "মোট পরিমাণ (BDT)")}
                    </label>
                    <input
                      type="number"
                      min={1000}
                      value={loanTotal}
                      onChange={(e) => setLoanTotal(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      {tr("Monthly Deduction (BDT)", "মাসিক কিস্তি (BDT)")}
                    </label>
                    <input
                      type="number"
                      min={500}
                      value={loanInstallment}
                      onChange={(e) =>
                        setLoanInstallment(Number(e.target.value))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={!canManagePayroll}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-xs font-semibold disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {tr(
                      "Record Loan & Auto-Deduct",
                      "ঋণ সংরক্ষণ ও স্বয়ংক্রিয় কর্তন চালু",
                    )}
                  </span>
                </button>
              </form>
            </section>

            <section className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
              <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white pb-3 border-b border-zinc-100 dark:border-zinc-800">
                {tr("Active Loan & Advance Ledger", "সক্রিয় ঋণ ও অগ্রিম খাতা")}{" "}
                ({formatNum(employeeLoans.length)})
              </h3>
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {employeeLoans.map((ln) => (
                  <div
                    key={ln.id}
                    className="py-3 flex items-center justify-between gap-4 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-zinc-950 dark:text-white">
                        {ln.userName} · {ln.title}
                      </div>
                      <div className="font-mono text-[11px] text-zinc-500">
                        {tr("Total", "মোট")} {formatBDT(ln.totalAmountBdt)} ·{" "}
                        {tr("Monthly Installment", "মাসিক কিস্তি")}{" "}
                        {formatBDT(ln.monthlyInstallmentBdt)}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className="font-bold text-amber-600 dark:text-amber-400">
                        {formatBDT(ln.remainingBdt)} {tr("rem", "বাকি")}
                      </div>
                      <div className="text-[11px] text-zinc-500">
                        {formatStatus(ln.status)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {subTab === "settlement" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-6 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-white pb-3 border-b border-zinc-100 dark:border-zinc-800">
                {tr(
                  "Bangladesh Labor Act Full & Final Exit Calculator",
                  "বাংলাদেশ শ্রম আইন চূড়ান্ত নিষ্পত্তি ক্যালকুলেটর",
                )}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div className="sm:col-span-2">
                  <label className="block font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Exiting Employee", "বিদায় নেওয়া কর্মী")}
                  </label>
                  <select
                    value={exitUid}
                    onChange={(e) => setExitUid(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white"
                  >
                    {employees.map((e) => (
                      <option key={e.uid} value={e.uid}>
                        {e.displayName} ({e.employeeCode}) —{" "}
                        {tr("Base", "মূল বেতন")}{" "}
                        {formatBDT(
                          payrollProfiles[e.uid]?.baseSalaryBdt ?? 50000,
                        )}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Worked Days (Final Month)", "শেষ মাসের কর্মদিবস")}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={31}
                    value={workedDays}
                    onChange={(e) => setWorkedDays(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr(
                      "Completed Years of Service",
                      "সম্পূর্ণ চাকরিকাল (বছর)",
                    )}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={yearsService}
                    onChange={(e) => setYearsService(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr(
                      "Unused Earned Leave (Days)",
                      "অব্যবহৃত অর্জিত ছুটি (দিন)",
                    )}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={unusedElDays}
                    onChange={(e) => setUnusedElDays(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Accumulated Emp PF (BDT)", "জমাকৃত কর্মী পিএফ (BDT)")}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={pfEmpAccum}
                    onChange={(e) => setPfEmpAccum(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-900 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr(
                      "Employer PF Vesting (%)",
                      "নিয়োগকর্তার পিএফ ভেস্টিং (%)",
                    )}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={pfVestingPct}
                    onChange={(e) => setPfVestingPct(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-900 dark:text-white"
                  />
                </div>
              </div>
            </section>

            <section className="lg:col-span-6 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
                <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                  {tr("Settlement Breakdown", "নিষ্পত্তির বিস্তারিত হিসাব")}
                </h3>
                <button
                  type="button"
                  onClick={handleDownloadSettlementPdf}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{tr("PDF Certificate", "পিডিএফ সনদ")}</span>
                </button>
              </div>
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
                {[
                  {
                    label: tr(
                      "Prorated Final Month Salary",
                      "চূড়ান্ত মাসের আনুপাতিক বেতন",
                    ),
                    val: settlementResult.proratedSalaryBdt,
                  },
                  {
                    label: tr(
                      "Unused Earned Leave Encashment",
                      "অব্যবহৃত অর্জিত ছুটি নগদায়ন",
                    ),
                    val: settlementResult.leaveEncashmentBdt,
                  },
                  {
                    label: tr(
                      "Statutory Gratuity Payable",
                      "বিধিবদ্ধ গ্র্যাচুইটি প্রদেয়",
                    ),
                    val: settlementResult.gratuityPayableBdt,
                  },
                  {
                    label: tr(
                      "Provident Fund Settlement (Emp + Vested)",
                      "প্রভিডেন্ট ফান্ড নিষ্পত্তি (কর্মী + ভেস্টেড)",
                    ),
                    val: settlementResult.pfPayoutBdt,
                  },
                  {
                    label: tr(
                      "Less: Active Loan Recovery",
                      "বাদ: চলমান ঋণ সমন্বয়",
                    ),
                    val: -settlementResult.loanRecoveryBdt,
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="py-2.5 flex items-center justify-between"
                  >
                    <span className="text-zinc-600 dark:text-zinc-300">
                      {row.label}
                    </span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        row.val < 0
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-zinc-950 dark:text-white"
                      }`}
                    >
                      {row.val < 0
                        ? `-${formatBDT(Math.abs(row.val))}`
                        : formatBDT(row.val)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="p-4 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-900 flex items-center justify-between">
                <span className="text-xs font-semibold text-teal-900 dark:text-teal-200">
                  {tr(
                    "Net Final Exit Settlement Payable",
                    "নিট প্রদেয় চূড়ান্ত নিষ্পত্তি",
                  )}
                </span>
                <span className="font-mono text-2xl font-bold text-teal-700 dark:text-teal-400 tabular-nums">
                  {formatBDT(settlementResult.netSettlementBdt)}
                </span>
              </div>
            </section>
          </div>
        )}
      </div>
    </AdminLockGate>
  );
};
