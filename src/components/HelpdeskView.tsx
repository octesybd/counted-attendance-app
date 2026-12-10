import React, { useMemo, useState } from "react";
import { CheckCircle2, Clock, LifeBuoy, Plus } from "lucide-react";
import { getBangladeshDateKey } from "../data/bangladeshDefaults";
import { useLang } from "../data/i18n";
import type { HrTicket, UserProfile } from "../types";

interface HelpdeskViewProps {
  profile: UserProfile;
  tickets: HrTicket[];
  isManagerOrAdmin: boolean;
  onCreateTicket: (ticket: HrTicket) => void;
  onUpdateTicketStatus: (
    ticketId: string,
    status: HrTicket["status"],
    resolutionNote: string,
  ) => void;
}

export const HelpdeskView: React.FC<HelpdeskViewProps> = ({
  profile,
  tickets,
  isManagerOrAdmin,
  onCreateTicket,
  onUpdateTicketStatus,
}) => {
  const { tr, formatDate, formatStatus, formatDept } = useLang();
  const todayKey = getBangladeshDateKey();
  const [catFilter, setCatFilter] = useState<string>("all");
  const [category, setCategory] =
    useState<HrTicket["category"]>("attendance-dispute");
  const [priority, setPriority] = useState<HrTicket["priority"]>("medium");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const catLabel = (cat: HrTicket["category"]) => {
    switch (cat) {
      case "attendance-dispute":
        return tr("Attendance Dispute", "উপস্থিতি সংশোধন");
      case "payroll-query":
        return tr("Payroll / TDS Query", "বেতন / কর সংক্রান্ত");
      case "it-support":
        return tr("IT Support", "আইটি সাপোর্ট");
      case "asset-repair":
        return tr("Asset Repair", "সরঞ্জাম মেরামত");
      default:
        return cat;
    }
  };

  const priorityLabel = (p: HrTicket["priority"]) => {
    switch (p) {
      case "high":
        return tr("High", "জরুরি");
      case "medium":
        return tr("Medium", "মাঝারি");
      case "low":
        return tr("Low", "সাধারণ");
      default:
        return p;
    }
  };

  const visibleTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (!isManagerOrAdmin && t.requesterId !== profile.uid) return false;
      if (catFilter !== "all" && t.category !== catFilter) return false;
      return true;
    });
  }, [tickets, isManagerOrAdmin, profile.uid, catFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;
    const slaDays = priority === "high" ? 1 : priority === "medium" ? 2 : 4;
    const slaDueDate = new Date(Date.now() + slaDays * 86400000)
      .toISOString()
      .slice(0, 10);
    onCreateTicket({
      id: `tkt_${Date.now()}`,
      requesterId: profile.uid,
      requesterName: profile.displayName,
      department: profile.department,
      category,
      priority,
      subject: subject.trim(),
      description: description.trim(),
      status: "open",
      slaDueDate,
      createdAtIso: `${todayKey}T${new Date().toISOString().slice(11, 19)}+06:00`,
    });
    setSubject("");
    setDescription("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
            {tr("Helpdesk & HR Tickets", "কর্মচারী হেল্পডেস্ক ও এইচআর টিকেট")}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            {tr(
              "Raise attendance punch disputes, payroll/TDS clarifications, IT support tickets, and equipment repairs with SLA tracking.",
              "উপস্থিতি পাঞ্চ সংশোধন, বেতন/আয়কর জিজ্ঞাসা, আইটি সাপোর্ট টিকেট ও সরঞ্জাম মেরামতের অনুরোধ জমা দিন এবং এসএলএ ট্র্যাক করুন।",
            )}
          </p>
        </div>

        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-zinc-900 dark:text-white"
        >
          <option value="all">{tr("All Categories", "সকল বিভাগ")}</option>
          <option value="attendance-dispute">
            {tr("Attendance Disputes", "উপস্থিতি সংশোধন")}
          </option>
          <option value="payroll-query">
            {tr("Payroll / TDS Queries", "বেতন / কর জিজ্ঞাসা")}
          </option>
          <option value="it-support">{tr("IT Support", "আইটি সাপোর্ট")}</option>
          <option value="asset-repair">
            {tr("Asset Repair", "সরঞ্জাম মেরামত")}
          </option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
          <h2 className="font-display text-sm font-semibold text-zinc-950 dark:text-white pb-3 border-b border-zinc-100 dark:border-zinc-800 flex items-center gap-2">
            <LifeBuoy className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <span>
              {tr("Open New Support Ticket", "নতুন সাপোর্ট টিকেট খুলুন")}
            </span>
          </h2>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Category", "ধরন")}
                </label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as HrTicket["category"])
                  }
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                >
                  <option value="attendance-dispute">
                    {tr("Attendance Dispute", "উপস্থিতি সংশোধন")}
                  </option>
                  <option value="payroll-query">
                    {tr("Payroll / Tax Query", "বেতন / কর জিজ্ঞাসা")}
                  </option>
                  <option value="it-support">
                    {tr("IT Support", "আইটি সাপোর্ট")}
                  </option>
                  <option value="asset-repair">
                    {tr("Asset Repair", "সরঞ্জাম মেরামত")}
                  </option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Priority", "অগ্রাধিকার")}
                </label>
                <select
                  value={priority}
                  onChange={(e) =>
                    setPriority(e.target.value as HrTicket["priority"])
                  }
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                >
                  <option value="low">
                    {tr("Low (4d SLA)", "সাধারণ (৪ দিন এসএলএ)")}
                  </option>
                  <option value="medium">
                    {tr("Medium (2d SLA)", "মাঝারি (২ দিন এসএলএ)")}
                  </option>
                  <option value="high">
                    {tr("High (24h SLA)", "জরুরি (২৪ ঘণ্টা এসএলএ)")}
                  </option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                {tr("Subject", "বিষয়")}
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={tr(
                  "e.g., Missed evening biometric punch on ZKTeco gate",
                  "যেমন: বিকালের জেডকেটেকো বায়োমেট্রিক পাঞ্চ বাদ পড়েছে",
                )}
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                {tr("Details", "বিস্তারিত")}
              </label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={tr(
                  "Provide timestamp, branch location, or asset tag...",
                  "সময়, শাখার অবস্থান বা অ্যাসেট ট্যাগ উল্লেখ করুন...",
                )}
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{tr("Submit Ticket", "টিকেট জমা দিন")}</span>
            </button>
          </form>
        </section>

        <section className="lg:col-span-8 space-y-3">
          {visibleTickets.map((tkt) => {
            const draft = noteDrafts[tkt.id] ?? tkt.resolutionNote ?? "";
            return (
              <div
                key={tkt.id}
                className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      <span className="text-zinc-500">{tkt.id}</span>
                      <span
                        className={`font-semibold ${
                          tkt.priority === "high"
                            ? "text-rose-600 dark:text-rose-400"
                            : tkt.priority === "medium"
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-zinc-500"
                        }`}
                      >
                        {priorityLabel(tkt.priority)}{" "}
                        {tr("priority", "অগ্রাধিকার")}
                      </span>
                      <span className="text-zinc-400">·</span>
                      <span className="inline-flex items-center gap-1 text-zinc-500">
                        <Clock className="w-3 h-3" />
                        {tr("SLA Due:", "সমাধানের শেষ সময়:")}{" "}
                        {formatDate(tkt.slaDueDate)}
                      </span>
                    </div>
                    <h3 className="font-display text-sm font-semibold text-zinc-950 dark:text-white mt-0.5">
                      {tkt.subject}
                    </h3>
                    <div className="text-zinc-500">
                      {tkt.requesterName} ({formatDept(tkt.department)}) ·{" "}
                      {catLabel(tkt.category)}
                    </div>
                  </div>

                  <span
                    className={`font-semibold ${
                      tkt.status === "resolved"
                        ? "text-teal-700 dark:text-teal-400"
                        : tkt.status === "in-progress"
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {formatStatus(tkt.status)}
                  </span>
                </div>

                <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {tkt.description}
                </p>

                {tkt.resolutionNote && (
                  <div className="px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300">
                    <strong>{tr("Resolution:", "সমাধান নোট:")}</strong>{" "}
                    {tkt.resolutionNote}
                  </div>
                )}

                {isManagerOrAdmin && tkt.status !== "resolved" && (
                  <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({
                          ...prev,
                          [tkt.id]: e.target.value,
                        }))
                      }
                      placeholder={tr(
                        "Resolution note for staff...",
                        "কর্মচারীর জন্য সমাধান নোট লিখুন...",
                      )}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                    />
                    <div className="flex items-center gap-1.5 shrink-0">
                      {tkt.status === "open" && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateTicketStatus(tkt.id, "in-progress", draft)
                          }
                          className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 font-semibold text-zinc-700 dark:text-zinc-200"
                        >
                          {tr("Mark In Progress", "চলমান চিহ্নিত করুন")}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateTicketStatus(
                            tkt.id,
                            "resolved",
                            draft ||
                              tr(
                                "Resolved by HR / IT Desk.",
                                "এইচআর / আইটি ডেস্ক কর্তৃক সমাধানকৃত।",
                              ),
                          )
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{tr("Resolve", "সমাধান সম্পন্ন")}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
};
