import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Cpu,
  Laptop,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Smartphone,
} from "lucide-react";
import { getBangladeshDateKey } from "../data/bangladeshDefaults";
import { useLang } from "../data/i18n";
import type { ITAsset, UserProfile } from "../types";
import { ResizableDataTable, type ResizableColumn } from "./ResizableDataTable";

interface ITAssetsViewProps {
  employees: UserProfile[];
  assets: ITAsset[];
  canManageAssets: boolean;
  onAddAsset: (asset: ITAsset) => void;
  onToggleAssetReturn: (assetId: string) => void;
}

export const ITAssetsView: React.FC<ITAssetsViewProps> = ({
  employees,
  assets,
  canManageAssets,
  onAddAsset,
  onToggleAssetReturn,
}) => {
  const { tr, formatNum, formatDate, formatDept } = useLang();
  const todayKey = getBangladeshDateKey();
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  const [assigneeId, setAssigneeId] = useState(employees[0]?.uid || "");
  const [assetType, setAssetType] = useState<ITAsset["assetType"]>("laptop");
  const [modelName, setModelName] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [condition, setCondition] =
    useState<NonNullable<ITAsset["condition"]>>("Good");

  const assetTypeLabel = (type: ITAsset["assetType"]) => {
    switch (type) {
      case "laptop":
        return tr("Laptop", "ল্যাপটপ");
      case "monitor":
        return tr("Monitor", "মনিটর");
      case "sim":
        return tr("Company SIM", "কোম্পানি সিম");
      case "rfid":
        return tr("RFID Badge", "আরএফআইডি কার্ড");
      case "license":
        return tr("Software License", "সফটওয়্যার লাইসেন্স");
      case "other":
        return tr("Other", "অন্যান্য");
      default:
        return type;
    }
  };

  const assignedCount = useMemo(
    () => assets.filter((a) => a.status === "assigned").length,
    [assets],
  );
  const returnedCount = useMemo(
    () => assets.filter((a) => a.status === "returned").length,
    [assets],
  );
  const hardwareCount = useMemo(
    () =>
      assets.filter(
        (a) =>
          a.status === "assigned" &&
          (a.assetType === "laptop" || a.assetType === "monitor"),
      ).length,
    [assets],
  );
  const accessBadgeCount = useMemo(
    () =>
      assets.filter(
        (a) =>
          a.status === "assigned" &&
          (a.assetType === "rfid" ||
            a.assetType === "sim" ||
            a.assetType === "license"),
      ).length,
    [assets],
  );

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assets.filter((a) => {
      if (typeFilter !== "all" && a.assetType !== typeFilter) return false;
      if (!q) return true;
      const emp = employees.find((e) => e.uid === a.userId);
      return (
        a.modelName.toLowerCase().includes(q) ||
        a.serialNumber.toLowerCase().includes(q) ||
        (emp?.displayName.toLowerCase().includes(q) ?? false) ||
        (a.userName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [assets, employees, searchQuery, typeFilter]);

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modelName.trim() || !serialNumber.trim() || !assigneeId) return;
    const emp = employees.find((u) => u.uid === assigneeId);
    onAddAsset({
      id: `asset_${Date.now()}`,
      userId: assigneeId,
      userName: emp?.displayName,
      assetType,
      serialNumber: serialNumber.trim().toUpperCase(),
      modelName: modelName.trim(),
      assignedDate: todayKey,
      condition,
      status: "assigned",
    });
    setModelName("");
    setSerialNumber("");
  };

  const columns: ResizableColumn<ITAsset>[] = useMemo(
    () => [
      {
        id: "custodian",
        label: tr("Custodian", "দায়িত্বপ্রাপ্ত কর্মী"),
        defaultWidth: 200,
        minWidth: 150,
        renderCell: (row) => {
          const emp = employees.find((e) => e.uid === row.userId);
          return (
            <div className="min-w-0">
              <div className="font-semibold text-zinc-950 dark:text-white truncate">
                {emp?.displayName || row.userName || row.userId}
              </div>
              <div className="text-[11px] text-zinc-500 truncate">
                {emp?.department
                  ? formatDept(emp.department)
                  : tr("Staff", "কর্মী")}{" "}
                · {emp?.employeeCode || ""}
              </div>
            </div>
          );
        },
      },
      {
        id: "type",
        label: tr("Category", "ধরন"),
        defaultWidth: 115,
        minWidth: 95,
        renderCell: (row) => (
          <span className="font-mono text-xs text-zinc-700 dark:text-zinc-300">
            {assetTypeLabel(row.assetType)}
          </span>
        ),
      },
      {
        id: "model",
        label: tr("Hardware / License", "হার্ডওয়্যার / লাইসেন্স"),
        defaultWidth: 220,
        minWidth: 160,
        renderCell: (row) => (
          <div className="min-w-0">
            <div className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
              {row.modelName}
            </div>
            <div className="font-mono text-[11px] text-zinc-500 truncate">
              {row.serialNumber}
            </div>
          </div>
        ),
      },
      {
        id: "assignedDate",
        label: tr("Issued Date", "ইস্যুর তারিখ"),
        defaultWidth: 120,
        minWidth: 100,
        renderCell: (row) => (
          <span className="font-mono text-xs text-zinc-600 dark:text-zinc-300 tabular-nums">
            {formatDate(row.assignedDate)}
          </span>
        ),
      },
      {
        id: "status",
        label: tr("Custody Status", "কাস্টডি অবস্থা"),
        defaultWidth: 130,
        minWidth: 110,
        renderCell: (row) => (
          <span
            className={`text-xs font-semibold ${
              row.status === "assigned"
                ? "text-amber-600 dark:text-amber-400"
                : "text-teal-700 dark:text-teal-400"
            }`}
          >
            {row.status === "assigned"
              ? tr("In Custody", "হেফাজতে রয়েছে")
              : tr("Cleared / Returned", "ফেরত / ছাড়পত্র সম্পন্ন")}
          </span>
        ),
      },
      {
        id: "actions",
        label: tr("IT Clearance", "আইটি ক্লিয়ারেন্স"),
        defaultWidth: 150,
        minWidth: 120,
        align: "right",
        renderCell: (row) =>
          canManageAssets ? (
            <button
              type="button"
              onClick={() => onToggleAssetReturn(row.id)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap ${
                row.status === "assigned"
                  ? "bg-teal-700 hover:bg-teal-800 text-white"
                  : "border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              {row.status === "assigned" ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{tr("Mark Returned", "ফেরত চিহ্নিত করুন")}</span>
                </>
              ) : (
                <>
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{tr("Re-Assign", "পুনরায় বরাদ্দ")}</span>
                </>
              )}
            </button>
          ) : (
            <span className="text-xs text-zinc-400">
              {tr("IT Admin Only", "শুধু আইটি অ্যাডমিন")}
            </span>
          ),
      },
    ],
    [
      employees,
      canManageAssets,
      onToggleAssetReturn,
      tr,
      formatDept,
      formatDate,
    ],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
            {tr(
              "IT Assets & Equipment Custody",
              "আইটি সরঞ্জাম ও কাস্টডি রেজিস্টার",
            )}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            {tr(
              "Assign laptops, monitors, company SIMs, RFID badges, and licenses. Accounts with unreturned custody items are locked from offboarding deactivation.",
              "ল্যাপটপ, মনিটর, কোম্পানি সিম, আরএফআইডি কার্ড ও সফটওয়্যার লাইসেন্স বরাদ্দ করুন। অ-ফেরতকৃত সরঞ্জাম থাকা অবস্থায় কর্মীর অ্যাকাউন্ট নিষ্ক্রিয় করা যাবে না।",
            )}
          </p>
        </div>
      </div>

      {/* Custody KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: tr("Active In Custody", "সক্রিয় হেফাজতে"),
            val: assignedCount,
            tone: "text-amber-600 dark:text-amber-400",
            icon: ShieldAlert,
          },
          {
            label: tr("Laptops & Monitors", "ল্যাপটপ ও মনিটর"),
            val: hardwareCount,
            tone: "text-zinc-950 dark:text-white",
            icon: Laptop,
          },
          {
            label: tr("RFID / SIMs / Licenses", "আরএফআইডি / সিম / লাইসেন্স"),
            val: accessBadgeCount,
            tone: "text-teal-700 dark:text-teal-400",
            icon: Smartphone,
          },
          {
            label: tr("Returned & Cleared", "ফেরত ও ছাড়পত্রপ্রাপ্ত"),
            val: returnedCount,
            tone: "text-teal-700 dark:text-teal-400",
            icon: Cpu,
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4"
            >
              <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                <span>{kpi.label}</span>
                <Icon className="w-4 h-4 text-zinc-400" />
              </div>
              <div
                className={`mt-2 font-mono text-2xl font-bold tabular-nums ${kpi.tone}`}
              >
                {formatNum(kpi.val)}
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {canManageAssets && (
          <section className="lg:col-span-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
            <h2 className="font-display text-sm font-semibold text-zinc-950 dark:text-white pb-3 border-b border-zinc-100 dark:border-zinc-800">
              {tr(
                "Issue New Asset / Access Hardware",
                "নতুন সরঞ্জাম / অ্যাক্সেস হার্ডওয়্যার ইস্যু",
              )}
            </h2>

            <form onSubmit={handleAssignSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Assign To Employee", "কর্মচারী নির্বাচন করুন")}
                </label>
                <select
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                >
                  {employees.map((e) => (
                    <option key={e.uid} value={e.uid}>
                      {e.displayName} ({e.employeeCode})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Asset Type", "সরঞ্জামের ধরন")}
                  </label>
                  <select
                    value={assetType}
                    onChange={(e) =>
                      setAssetType(e.target.value as ITAsset["assetType"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                  >
                    <option value="laptop">{tr("Laptop", "ল্যাপটপ")}</option>
                    <option value="monitor">{tr("Monitor", "মনিটর")}</option>
                    <option value="sim">
                      {tr("Company SIM", "কোম্পানি সিম")}
                    </option>
                    <option value="rfid">
                      {tr("RFID Badge", "আরএফআইডি কার্ড")}
                    </option>
                    <option value="license">
                      {tr("Software License", "সফটওয়্যার লাইসেন্স")}
                    </option>
                    <option value="other">{tr("Other", "অন্যান্য")}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Condition", "অবস্থা")}
                  </label>
                  <select
                    value={condition}
                    onChange={(e) =>
                      setCondition(
                        e.target.value as NonNullable<ITAsset["condition"]>,
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                  >
                    <option value="Good">{tr("Good", "ভালো")}</option>
                    <option value="Fair">{tr("Fair", "মোটামুটি")}</option>
                    <option value="Needs Service">
                      {tr("Needs Service", "মেরামত প্রয়োজন")}
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Device / Item Name", "ডিভাইস / সরঞ্জামের নাম")}
                </label>
                <input
                  type="text"
                  required
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  placeholder={tr(
                    "e.g., ThinkPad X1 Carbon Gen 11",
                    "যেমন: থিংকপ্যাড X1 কার্বন জেন ১১",
                  )}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Serial / Asset Tag", "সিরিয়াল / অ্যাসেট ট্যাগ")}
                </label>
                <input
                  type="text"
                  required
                  value={serialNumber}
                  onChange={(e) => setSerialNumber(e.target.value)}
                  placeholder="OCT-IT-2026-441"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white uppercase"
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{tr("Assign Equipment", "সরঞ্জাম বরাদ্দ করুন")}</span>
              </button>
            </form>
          </section>
        )}

        <section
          className={`${canManageAssets ? "lg:col-span-8" : "lg:col-span-12"} bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tr(
                  "Search custodian, model, or serial...",
                  "কর্মী, মডেল বা সিরিয়াল খুঁজুন...",
                )}
                className="w-full pl-8 pr-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
            >
              <option value="all">
                {tr("All Asset Types", "সকল ধরনের সরঞ্জাম")}
              </option>
              <option value="laptop">{tr("Laptops", "ল্যাপটপ")}</option>
              <option value="monitor">{tr("Monitors", "মনিটর")}</option>
              <option value="sim">{tr("Company SIMs", "কোম্পানি সিম")}</option>
              <option value="rfid">
                {tr("RFID Badges", "আরএফআইডি কার্ড")}
              </option>
              <option value="license">{tr("Licenses", "লাইসেন্স")}</option>
            </select>
          </div>

          <ResizableDataTable
            tableId="it_assets_v1"
            rows={filteredAssets}
            rowKey={(r) => r.id}
            columns={columns}
          />
        </section>
      </div>
    </div>
  );
};
