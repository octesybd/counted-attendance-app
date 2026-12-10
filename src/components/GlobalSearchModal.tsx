import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Briefcase,
  Calendar,
  Clock,
  FileText,
  Laptop,
  LifeBuoy,
  Megaphone,
  Search,
  User,
  UserCheck,
  X,
} from "lucide-react";
import type {
  AttendanceLog,
  CompanyAnnouncement,
  Holiday,
  HrTicket,
  ITAsset,
  JobCandidate,
  LeaveRequest,
  UserProfile,
  WorkProject,
} from "../types";
import { useLang } from "../data/i18n";

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  employees: UserProfile[];
  attendanceLogs: AttendanceLog[];
  leaveRequests: LeaveRequest[];
  holidays: Holiday[];
  projects?: WorkProject[];
  itAssets?: ITAsset[];
  hrTickets?: HrTicket[];
  announcements?: CompanyAnnouncement[];
  candidates?: JobCandidate[];
  onNavigate: (tab: string, employeeId?: string) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  employees,
  attendanceLogs,
  leaveRequests,
  holidays,
  projects = [],
  itAssets = [],
  hrTickets = [],
  announcements = [],
  candidates = [],
  onNavigate,
}) => {
  const [queryText, setQueryText] = useState("");
  const { tr, formatNum, formatStatus } = useLang();

  const results = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) {
      return {
        employees: employees.slice(0, 4),
        logs: attendanceLogs.slice(0, 3),
        leaves: leaveRequests.slice(0, 2),
        holidays: holidays.slice(0, 2),
        projects: projects.slice(0, 2),
        itAssets: itAssets.slice(0, 2),
        hrTickets: hrTickets.slice(0, 2),
        announcements: announcements.slice(0, 2),
        candidates: candidates.slice(0, 2),
      };
    }
    return {
      employees: employees.filter(
        (e) =>
          e.displayName.toLowerCase().includes(q) ||
          e.department.toLowerCase().includes(q) ||
          e.employeeCode.toLowerCase().includes(q) ||
          e.officeLocation.toLowerCase().includes(q),
      ),
      logs: attendanceLogs.filter(
        (l) =>
          l.userName.toLowerCase().includes(q) ||
          l.locationLabel.toLowerCase().includes(q) ||
          l.date.includes(q) ||
          l.status.toLowerCase().includes(q),
      ),
      leaves: leaveRequests.filter(
        (lv) =>
          lv.userName.toLowerCase().includes(q) ||
          lv.leaveType.toLowerCase().includes(q) ||
          lv.reason.toLowerCase().includes(q),
      ),
      holidays: holidays.filter(
        (h) =>
          h.title.toLowerCase().includes(q) ||
          h.date.includes(q) ||
          h.category.toLowerCase().includes(q),
      ),
      projects: projects.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          p.clientName.toLowerCase().includes(q),
      ),
      itAssets: itAssets.filter(
        (a) =>
          a.modelName.toLowerCase().includes(q) ||
          a.serialNumber.toLowerCase().includes(q) ||
          a.assetType.toLowerCase().includes(q),
      ),
      hrTickets: hrTickets.filter(
        (t) =>
          t.subject.toLowerCase().includes(q) ||
          t.requesterName.toLowerCase().includes(q) ||
          t.id.toLowerCase().includes(q),
      ),
      announcements: announcements.filter(
        (a) =>
          a.title.toLowerCase().includes(q) || a.body.toLowerCase().includes(q),
      ),
      candidates: candidates.filter(
        (c) =>
          c.fullName.toLowerCase().includes(q) ||
          c.jobTitle.toLowerCase().includes(q),
      ),
    };
  }, [
    queryText,
    employees,
    attendanceLogs,
    leaveRequests,
    holidays,
    projects,
    itAssets,
    hrTickets,
    announcements,
    candidates,
  ]);

  const noResults =
    results.employees.length === 0 &&
    results.logs.length === 0 &&
    results.leaves.length === 0 &&
    results.holidays.length === 0 &&
    results.projects.length === 0 &&
    results.itAssets.length === 0 &&
    results.hrTickets.length === 0 &&
    results.announcements.length === 0 &&
    results.candidates.length === 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-start justify-center pt-16 px-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-zinc-200 dark:border-zinc-800">
              <Search className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <input
                autoFocus
                type="text"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder={tr(
                  "Search employees, projects, IT assets, tickets, announcements, candidates...",
                  "কর্মচারী, প্রজেক্ট, আইটি অ্যাসেট, টিকেট, ঘোষণা বা প্রার্থী খুঁজুন...",
                )}
                className="w-full bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[440px] overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800">
              {results.employees.length > 0 && (
                <div className="p-3 space-y-1">
                  <div className="px-2 py-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {tr("Employees", "কর্মচারী")} (
                    {formatNum(results.employees.length)})
                  </div>
                  {results.employees.map((emp) => (
                    <button
                      type="button"
                      key={emp.uid}
                      onClick={() => {
                        onNavigate("timeline", emp.uid);
                        onClose();
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/70 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <User className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                        <div className="truncate">
                          <span className="text-sm font-medium text-zinc-900 dark:text-white">
                            {emp.displayName}
                          </span>
                          <span className="ml-2 text-xs text-zinc-500 dark:text-zinc-400">
                            {emp.department} · {emp.employeeCode}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-mono text-zinc-500 shrink-0">
                        {emp.officeLocation}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {results.projects.length > 0 && (
                <div className="p-3 space-y-1">
                  <div className="px-2 py-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {tr("Projects", "প্রজেক্টসমূহ")} (
                    {formatNum(results.projects.length)})
                  </div>
                  {results.projects.map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => {
                        onNavigate("projects");
                        onClose();
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/70"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Briefcase className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                        <span className="text-sm font-medium text-zinc-900 dark:text-white truncate">
                          {p.name} ({p.code})
                        </span>
                      </div>
                      <span className="text-xs text-zinc-500 shrink-0">
                        {p.clientName}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {results.itAssets.length > 0 && (
                <div className="p-3 space-y-1">
                  <div className="px-2 py-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {tr("IT Assets", "আইটি অ্যাসেট")} (
                    {formatNum(results.itAssets.length)})
                  </div>
                  {results.itAssets.map((a) => (
                    <button
                      type="button"
                      key={a.id}
                      onClick={() => {
                        onNavigate("assets");
                        onClose();
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/70"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Laptop className="w-4 h-4 text-zinc-500 shrink-0" />
                        <span className="text-sm text-zinc-900 dark:text-white truncate">
                          {a.modelName}
                        </span>
                      </div>
                      <span className="text-xs font-mono text-zinc-500 shrink-0">
                        {a.serialNumber}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {results.hrTickets.length > 0 && (
                <div className="p-3 space-y-1">
                  <div className="px-2 py-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {tr("Helpdesk Tickets", "হেল্পডেস্ক টিকেট")} (
                    {formatNum(results.hrTickets.length)})
                  </div>
                  {results.hrTickets.map((tkt) => (
                    <button
                      type="button"
                      key={tkt.id}
                      onClick={() => {
                        onNavigate("helpdesk");
                        onClose();
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/70"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <LifeBuoy className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span className="text-sm text-zinc-900 dark:text-white truncate">
                          {tkt.subject}
                        </span>
                      </div>
                      <span className="text-xs font-mono text-zinc-500 capitalize shrink-0">
                        {tkt.status}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {results.announcements.length > 0 && (
                <div className="p-3 space-y-1">
                  <div className="px-2 py-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {tr("Announcements", "ঘোষণাসমূহ")} (
                    {formatNum(results.announcements.length)})
                  </div>
                  {results.announcements.map((ann) => (
                    <button
                      type="button"
                      key={ann.id}
                      onClick={() => {
                        onNavigate("announcements");
                        onClose();
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/70"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Megaphone className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                        <span className="text-sm text-zinc-900 dark:text-white truncate">
                          {ann.title}
                        </span>
                      </div>
                      <span className="text-xs font-mono text-zinc-500 shrink-0">
                        {ann.publishedDate}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {results.candidates.length > 0 && (
                <div className="p-3 space-y-1">
                  <div className="px-2 py-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {tr("Candidates", "প্রার্থী তালিকা")} (
                    {formatNum(results.candidates.length)})
                  </div>
                  {results.candidates.map((cand) => (
                    <button
                      type="button"
                      key={cand.id}
                      onClick={() => {
                        onNavigate("recruitment");
                        onClose();
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/70"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <UserCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                        <span className="text-sm text-zinc-900 dark:text-white truncate">
                          {cand.fullName} · {cand.jobTitle}
                        </span>
                      </div>
                      <span className="text-xs capitalize text-zinc-500 shrink-0">
                        {cand.stage}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {results.logs.length > 0 && (
                <div className="p-3 space-y-1">
                  <div className="px-2 py-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {tr("Attendance Logs", "উপস্থিতি লগ")} (
                    {formatNum(results.logs.length)})
                  </div>
                  {results.logs.map((log) => (
                    <button
                      type="button"
                      key={log.id}
                      onClick={() => {
                        onNavigate("dashboard");
                        onClose();
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/70 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Clock className="w-4 h-4 text-zinc-500 shrink-0" />
                        <div className="truncate">
                          <span className="text-sm font-medium text-zinc-900 dark:text-white">
                            {log.userName}
                          </span>
                          <span className="ml-2 text-xs text-zinc-500 dark:text-zinc-400">
                            {log.date} · {log.locationLabel}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-mono text-zinc-500 tabular-nums shrink-0">
                        {log.clockInIso.slice(11, 16)} BST
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {results.leaves.length > 0 && (
                <div className="p-3 space-y-1">
                  <div className="px-2 py-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {tr("Leave & Punch Requests", "ছুটি ও পাঞ্চ আবেদন")} (
                    {formatNum(results.leaves.length)})
                  </div>
                  {results.leaves.map((lv) => (
                    <button
                      type="button"
                      key={lv.id}
                      onClick={() => {
                        onNavigate("leaves");
                        onClose();
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/70 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        <div className="truncate">
                          <span className="text-sm font-medium text-zinc-900 dark:text-white">
                            {lv.userName}
                          </span>
                          <span className="ml-2 text-xs text-zinc-500 dark:text-zinc-400">
                            {lv.leaveType} · {lv.startDate}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs text-zinc-500 capitalize shrink-0">
                        {formatStatus(lv.status)}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {results.holidays.length > 0 && (
                <div className="p-3 space-y-1">
                  <div className="px-2 py-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {tr("Government Holidays", "সরকারি ছুটিসমূহ")} (
                    {formatNum(results.holidays.length)})
                  </div>
                  {results.holidays.map((h) => (
                    <button
                      type="button"
                      key={h.id}
                      onClick={() => {
                        onNavigate("leaves");
                        onClose();
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/70 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Calendar className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                        <span className="text-sm text-zinc-900 dark:text-white truncate">
                          {h.title}
                        </span>
                      </div>
                      <span className="text-xs font-mono text-zinc-500 tabular-nums shrink-0">
                        {h.date}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {noResults && (
                <div className="py-12 text-center text-sm text-zinc-500 dark:text-zinc-400">
                  {tr(
                    `No matching records found for "${queryText}".`,
                    `"${queryText}"-এর সাথে মিলে এমন কোনো তথ্য পাওয়া যায়নি।`,
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
