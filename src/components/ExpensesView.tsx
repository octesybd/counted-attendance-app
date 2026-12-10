import React, { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  CheckCircle2,
  FileSpreadsheet,
  Paperclip,
  Plus,
  Receipt,
  XCircle,
} from "lucide-react";
import { getBangladeshDateKey } from "../data/bangladeshDefaults";
import { useLang } from "../data/i18n";
import type { ExpenseClaim, UserProfile } from "../types";
import { ResizableDataTable, type ResizableColumn } from "./ResizableDataTable";

interface ExpensesViewProps {
  profile: UserProfile;
  claims: ExpenseClaim[];
  isManagerOrAdmin: boolean;
  onSubmitExpense: (claim: ExpenseClaim) => void;
  onDecideExpense: (claimId: string, decision: "approved" | "rejected") => void;
}

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  profile,
  claims,
  isManagerOrAdmin,
  onSubmitExpense,
  onDecideExpense,
}) => {
  const { tr, formatNum, formatDate, formatStatus, formatDept } = useLang();
  const todayKey = getBangladeshDateKey();
  const [category, setCategory] = useState<ExpenseClaim["category"]>("travel");
  const [title, setTitle] = useState("");
  const [amountBdt, setAmountBdt] = useState(500);
  const [distanceKm, setDistanceKm] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [receiptName, setReceiptName] = useState("");
  const [receiptDataUrl, setReceiptDataUrl] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "pending" | "approved" | "rejected"
  >("all");

  const categoryLabel = (cat: ExpenseClaim["category"]) => {
    switch (cat) {
      case "travel":
        return tr("Travel / Conveyance", "যাতায়াত / কনভেয়্যান্স");
      case "meal":
        return tr("Client Meal", "ক্লায়েন্ট আপ্যায়ন");
      case "utility":
        return tr("Mobile / Utility", "মোবাইল / ইউটিলিটি");
      case "equipment":
        return tr("Field Supply", "ফিল্ড সরঞ্জাম");
      default:
        return cat;
    }
  };

  const visibleClaims = useMemo(() => {
    return claims.filter((c) => {
      if (!isManagerOrAdmin && c.userId !== profile.uid) return false;
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      return true;
    });
  }, [claims, isManagerOrAdmin, profile.uid, statusFilter]);

  const totals = useMemo(() => {
    const pendingBdt = visibleClaims
      .filter((c) => c.status === "pending")
      .reduce((acc, c) => acc + c.amountBdt, 0);
    const approvedBdt = visibleClaims
      .filter((c) => c.status === "approved")
      .reduce((acc, c) => acc + c.amountBdt, 0);
    return { pendingBdt, approvedBdt, count: visibleClaims.length };
  }, [visibleClaims]);

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReceiptName(file.name);
    if (file.size <= 220000 && file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setReceiptDataUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || amountBdt <= 0) return;
    onSubmitExpense({
      id: `exp_${Date.now()}`,
      userId: profile.uid,
      userName: profile.displayName,
      department: profile.department,
      date: todayKey,
      category,
      title: title.trim(),
      amountBdt: Math.round(amountBdt),
      distanceKm: distanceKm ? Number(distanceKm) : undefined,
      receiptName: receiptName || undefined,
      receiptDataUrl: receiptDataUrl || undefined,
      notes: notes.trim(),
      status: isManagerOrAdmin ? "approved" : "pending",
    });
    setTitle("");
    setAmountBdt(500);
    setDistanceKm("");
    setNotes("");
    setReceiptName("");
    setReceiptDataUrl("");
  };

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(
      visibleClaims.map((c) => ({
        [tr("Date", "তারিখ")]: c.date,
        [tr("Employee", "কর্মচারী")]: c.userName,
        [tr("Department", "বিভাগ")]: formatDept(c.department),
        [tr("Category", "ধরন")]: categoryLabel(c.category),
        [tr("Description", "বিবরণ")]: c.title,
        [tr("Amount (BDT)", "পরিমাণ (টাকা)")]: c.amountBdt,
        [tr("Distance (km)", "দূরত্ব (কি.মি.)")]: c.distanceKm ?? "",
        [tr("Receipt", "রসিদ")]: c.receiptName ?? "",
        [tr("Status", "অবস্থা")]: formatStatus(c.status),
      })),
    );
    XLSX.utils.book_append_sheet(wb, ws, tr("Expense Claims", "খরচ দাবি"));
    XLSX.writeFile(wb, `Counted_Expenses_${todayKey}.xlsx`);
  };

  const columns: ResizableColumn<ExpenseClaim>[] = useMemo(
    () => [
      {
        id: "claimant",
        label: tr("Claimant", "দাবিদার"),
        defaultWidth: 185,
        minWidth: 140,
        renderCell: (row) => (
          <div className="min-w-0">
            <div className="font-semibold text-zinc-950 dark:text-white truncate">
              {row.userName}
            </div>
            <div className="text-[11px] text-zinc-500 truncate">
              {formatDept(row.department)} · {formatDate(row.date)}
            </div>
          </div>
        ),
      },
      {
        id: "detail",
        label: tr("Expense & Receipt", "খরচ ও রসিদ"),
        defaultWidth: 260,
        minWidth: 180,
        renderCell: (row) => (
          <div className="min-w-0">
            <div className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
              [{categoryLabel(row.category)}] {row.title}
            </div>
            <div className="text-[11px] text-zinc-500 truncate">
              {row.distanceKm
                ? `${formatNum(row.distanceKm)} ${tr("km", "কি.মি.")} · `
                : ""}
              {row.receiptName
                ? `${tr("Receipt", "রসিদ")}: ${row.receiptName}`
                : row.notes || tr("No attachment", "কোনো সংযুক্তি নেই")}
            </div>
          </div>
        ),
      },
      {
        id: "amount",
        label: tr("Amount (BDT)", "পরিমাণ (টাকা)"),
        defaultWidth: 130,
        minWidth: 105,
        align: "right",
        renderCell: (row) => (
          <span className="font-mono font-semibold text-zinc-950 dark:text-white tabular-nums">
            ৳{formatNum(row.amountBdt)}
          </span>
        ),
      },
      {
        id: "status",
        label: tr("Status", "অবস্থা"),
        defaultWidth: 110,
        minWidth: 90,
        renderCell: (row) => (
          <span
            className={`text-xs font-semibold ${
              row.status === "approved"
                ? "text-teal-700 dark:text-teal-400"
                : row.status === "rejected"
                  ? "text-rose-600"
                  : "text-amber-600 dark:text-amber-400"
            }`}
          >
            {formatStatus(row.status)}
          </span>
        ),
      },
      {
        id: "actions",
        label: tr("Review", "পর্যালোচনা"),
        defaultWidth: 155,
        minWidth: 130,
        align: "right",
        renderCell: (row) =>
          isManagerOrAdmin && row.status === "pending" ? (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onDecideExpense(row.id, "approved")}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-teal-700 text-white text-xs font-medium"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{tr("Approve", "অনুমোদন")}</span>
              </button>
              <button
                type="button"
                onClick={() => onDecideExpense(row.id, "rejected")}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 text-rose-600 text-xs font-medium"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>{tr("Reject", "প্রত্যাখ্যান")}</span>
              </button>
            </div>
          ) : (
            <span className="text-[11px] text-zinc-400 font-mono">
              {row.status === "approved"
                ? tr("Included in Payroll", "বেতনে যুক্ত হয়েছে")
                : "—"}
            </span>
          ),
      },
    ],
    [
      isManagerOrAdmin,
      onDecideExpense,
      tr,
      formatDept,
      formatDate,
      formatNum,
      formatStatus,
    ],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
            {tr("Expenses & Field Claims", "খরচ ও ফিল্ড যাতায়াত বিল")}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            {tr(
              "Submit travel conveyance, client meal allowances, and utility receipts. Approved claims flow automatically into BDT Payroll net payout.",
              "যাতায়াত কনভেয়্যান্স, ক্লায়েন্ট আপ্যায়ন ভাতা ও ইউটিলিটি রসিদ জমা দিন। অনুমোদিত দাবিগুলো স্বয়ংক্রিয়ভাবে বিডিটি বেতনের নিট পেআউটে যুক্ত হয়।",
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportExcel}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold shrink-0"
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>{tr("Export Claims Excel", "এক্সেল এক্সপোর্ট")}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <div className="text-xs text-zinc-500">
            {tr("Approved (Payroll Synced)", "অনুমোদিত (পেরোলে সমন্বিত)")}
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-teal-700 dark:text-teal-400 tabular-nums">
            ৳{formatNum(totals.approvedBdt)}
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <div className="text-xs text-zinc-500">
            {tr("Pending Manager Review", "ম্যানেজার পর্যালোচনার অপেক্ষায়")}
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
            ৳{formatNum(totals.pendingBdt)}
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <div className="text-xs text-zinc-500">
            {tr("Total Claims in Scope", "মোট দাখিলকৃত বিল")}
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-zinc-950 dark:text-white tabular-nums">
            {formatNum(totals.count)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
          <h2 className="font-display text-sm font-semibold text-zinc-950 dark:text-white pb-3 border-b border-zinc-100 dark:border-zinc-800 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <span>{tr("Submit Expense Claim", "খরচের দাবি জমা দিন")}</span>
          </h2>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Category", "খরচের ধরন")}
                </label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as ExpenseClaim["category"])
                  }
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                >
                  <option value="travel">
                    {tr("Travel / Conveyance", "যাতায়াত / কনভেয়্যান্স")}
                  </option>
                  <option value="meal">
                    {tr("Client Meal", "ক্লায়েন্ট আপ্যায়ন")}
                  </option>
                  <option value="utility">
                    {tr("Mobile / Utility", "মোবাইল / ইউটিলিটি")}
                  </option>
                  <option value="equipment">
                    {tr("Field Supply", "ফিল্ড সরঞ্জাম")}
                  </option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Amount (BDT)", "পরিমাণ (টাকা)")}
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={amountBdt}
                  onChange={(e) => setAmountBdt(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                {tr("Expense Title", "খরচের শিরোনাম")}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={tr(
                  "e.g., Motijheel bank clearing CNG & parking",
                  "যেমন: মতিঝিল ব্যাংক ক্লিয়ারিং সিএনজি ও পার্কিং",
                )}
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Distance (km opt.)", "দূরত্ব (কি.মি. ঐচ্ছিক)")}
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={distanceKm}
                  onChange={(e) => setDistanceKm(e.target.value)}
                  placeholder="14.2"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Receipt Slip", "রসিদ / ভাউচার")}
                </label>
                <label className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer hover:border-teal-600 truncate">
                  <Paperclip className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {receiptName || tr("Attach file", "ফাইল সংযুক্ত করুন")}
                  </span>
                  <input
                    type="file"
                    onChange={handleReceiptUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                {tr("Notes", "বিস্তারিত নোট")}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={tr(
                  "Client name or purpose...",
                  "ক্লায়েন্টের নাম বা উদ্দেশ্য লিখুন...",
                )}
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>
                {tr("Submit Reimbursement Claim", "বিল পরিশোধের আবেদন করুন")}
              </span>
            </button>
          </form>
        </section>

        <section className="lg:col-span-8 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <h2 className="font-display text-sm font-semibold text-zinc-950 dark:text-white">
              {tr("Expense Reimbursement Ledger", "খরচ পরিশোধ লেজার")} (
              {formatNum(visibleClaims.length)})
            </h2>
            <div className="inline-flex items-center gap-1 p-0.5 bg-zinc-100 dark:bg-zinc-950 rounded-lg">
              {(["all", "pending", "approved", "rejected"] as const).map(
                (st) => (
                  <button
                    type="button"
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                      statusFilter === st
                        ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                        : "text-zinc-500"
                    }`}
                  >
                    {st === "all" ? tr("All", "সকল") : formatStatus(st)}
                  </button>
                ),
              )}
            </div>
          </div>

          <ResizableDataTable
            tableId="expense_claims_v1"
            rows={visibleClaims}
            rowKey={(r) => r.id}
            columns={columns}
          />
        </section>
      </div>
    </div>
  );
};
