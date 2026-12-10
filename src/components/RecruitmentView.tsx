import React, { useMemo, useState } from "react";
import {
  Briefcase,
  CheckCircle2,
  Plus,
  UserCheck,
  UserPlus,
} from "lucide-react";
import {
  DEPARTMENTS_LIST,
  getBangladeshDateKey,
} from "../data/bangladeshDefaults";
import { useLang } from "../data/i18n";
import type { JobCandidate, JobPosting, OfficeBranch } from "../types";

interface RecruitmentViewProps {
  offices: OfficeBranch[];
  postings: JobPosting[];
  candidates: JobCandidate[];
  canManageRecruitment: boolean;
  onAddPosting: (job: JobPosting) => void;
  onAddCandidate: (cand: JobCandidate) => void;
  onUpdateCandidateStage: (
    candId: string,
    stage: JobCandidate["stage"],
  ) => void;
  onHireCandidateToEmployee: (cand: JobCandidate) => void;
}

export const RecruitmentView: React.FC<RecruitmentViewProps> = ({
  offices,
  postings,
  candidates,
  canManageRecruitment,
  onAddPosting,
  onAddCandidate,
  onUpdateCandidateStage,
  onHireCandidateToEmployee,
}) => {
  const { tr, formatNum, formatStatus, formatDept } = useLang();
  const todayKey = getBangladeshDateKey();
  const [stageFilter, setStageFilter] = useState<"all" | JobCandidate["stage"]>(
    "all",
  );

  // Job form
  const [jobTitle, setJobTitle] = useState("");
  const [jobDept, setJobDept] = useState<string>(DEPARTMENTS_LIST[1]);
  const [jobOffice, setJobOffice] = useState<string>(
    offices[0]?.name || "Dhaka Gulshan-2 HQ",
  );
  const [salaryRange, setSalaryRange] = useState("BDT 65,000 – 90,000");

  // Candidate form
  const [candName, setCandName] = useState("");
  const [candEmail, setCandEmail] = useState("");
  const [candPhone, setCandPhone] = useState("+880 17");
  const [candJobId, setCandJobId] = useState(postings[0]?.id || "");
  const [candExpected, setCandExpected] = useState(75000);
  const [candNotes, setCandNotes] = useState("");

  const visibleCandidates = useMemo(
    () =>
      candidates.filter(
        (c) => stageFilter === "all" || c.stage === stageFilter,
      ),
    [candidates, stageFilter],
  );

  const handleCreateJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobTitle.trim()) return;
    const id = `job_${Date.now()}`;
    onAddPosting({
      id,
      title: jobTitle.trim(),
      department: jobDept,
      officeLocation: jobOffice,
      salaryRangeBdt: salaryRange,
      openings: 1,
      status: "open",
    });
    setJobTitle("");
    setCandJobId(id);
  };

  const handleAddCand = (e: React.FormEvent) => {
    e.preventDefault();
    const job = postings.find((j) => j.id === candJobId) || postings[0];
    if (!candName.trim() || !candEmail.trim() || !job) return;
    onAddCandidate({
      id: `cand_${Date.now()}`,
      jobId: job.id,
      jobTitle: job.title,
      fullName: candName.trim(),
      email: candEmail.trim(),
      phone: candPhone.trim(),
      expectedSalaryBdt: candExpected,
      stage: "applied",
      interviewDate: todayKey,
      notes: candNotes.trim(),
    });
    setCandName("");
    setCandEmail("");
    setCandNotes("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
          {tr(
            "Recruitment & Candidate Onboarding",
            "নিয়োগ পাইপলাইন ও প্রার্থী অনবোর্ডিং",
          )}
        </h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
          {tr(
            "Manage open Bangladesh requisitions, interview stages, and 1-click conversion from Offer to an active Employee + HR/IT onboarding checklist.",
            "খোলা চাকরির পদ, সাক্ষাৎকারের ধাপ পরিচালনা করুন এবং ১-ক্লিকে নির্বাচিত প্রার্থীকে সক্রিয় কর্মচারী ও অনবোর্ডিং তালিকায় রূপান্তর করুন।",
          )}
        </p>
      </div>

      {/* Open Requisitions Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {postings.map((job) => (
          <div
            key={job.id}
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 space-y-1.5"
          >
            <div className="flex items-center justify-between text-[11px] font-mono text-teal-700 dark:text-teal-400">
              <span>{formatDept(job.department)}</span>
              <span>
                {formatNum(job.openings)} {tr("opening(s)", "টি শূন্যপদ")}
              </span>
            </div>
            <div className="font-display text-sm font-semibold text-zinc-950 dark:text-white">
              {job.title}
            </div>
            <div className="text-xs text-zinc-500">{job.officeLocation}</div>
            <div className="font-mono text-xs text-zinc-700 dark:text-zinc-300 pt-1">
              {job.salaryRangeBdt}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {canManageRecruitment && (
          <div className="lg:col-span-4 space-y-5">
            <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3">
              <h2 className="font-display text-sm font-semibold text-zinc-950 dark:text-white pb-2 border-b border-zinc-100 dark:border-zinc-800 flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>{tr("Add Candidate", "নতুন প্রার্থী যোগ করুন")}</span>
              </h2>
              <form onSubmit={handleAddCand} className="space-y-2.5">
                <select
                  value={candJobId}
                  onChange={(e) => setCandJobId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                >
                  {postings.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title} ({formatDept(j.department)})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={candName}
                  onChange={(e) => setCandName(e.target.value)}
                  placeholder={tr("Candidate full name", "প্রার্থীর পূর্ণ নাম")}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="email"
                    required
                    value={candEmail}
                    onChange={(e) => setCandEmail(e.target.value)}
                    placeholder={tr("Email", "ইমেইল")}
                    className="px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                  />
                  <input
                    type="number"
                    value={candExpected}
                    onChange={(e) => setCandExpected(Number(e.target.value))}
                    placeholder={tr("Expected BDT", "প্রত্যাশিত বেতন (টাকা)")}
                    className="px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                  />
                </div>
                <input
                  type="text"
                  value={candPhone}
                  onChange={(e) => setCandPhone(e.target.value)}
                  placeholder="+880 17..."
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                />
                <input
                  type="text"
                  value={candNotes}
                  onChange={(e) => setCandNotes(e.target.value)}
                  placeholder={tr(
                    "Interview / technical notes",
                    "সাক্ষাৎকার / কারিগরি নোট",
                  )}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="w-full py-2 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
                >
                  {tr("Add to Pipeline", "পাইপলাইনে যোগ করুন")}
                </button>
              </form>
            </section>

            <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3">
              <h2 className="font-display text-sm font-semibold text-zinc-950 dark:text-white pb-2 border-b border-zinc-100 dark:border-zinc-800 flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-zinc-500" />
                <span>{tr("Open New Position", "নতুন চাকরির পদ খুলুন")}</span>
              </h2>
              <form onSubmit={handleCreateJob} className="space-y-2.5">
                <input
                  type="text"
                  required
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder={tr("Role title", "পদের নাম")}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={jobDept}
                    onChange={(e) => setJobDept(e.target.value)}
                    className="px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                  >
                    {DEPARTMENTS_LIST.map((d) => (
                      <option key={d} value={d}>
                        {formatDept(d)}
                      </option>
                    ))}
                  </select>
                  <select
                    value={jobOffice}
                    onChange={(e) => setJobOffice(e.target.value)}
                    className="px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                  >
                    {offices.map((o) => (
                      <option key={o.id} value={o.name}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  value={salaryRange}
                  onChange={(e) => setSalaryRange(e.target.value)}
                  placeholder={tr("Salary band (BDT)", "বেতন সীমা (বিডিটি)")}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1 py-2 px-4 rounded-lg bg-zinc-900 dark:bg-zinc-800 text-white text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {tr("Publish Job Opening", "নিয়োগ বিজ্ঞপ্তি প্রকাশ করুন")}
                  </span>
                </button>
              </form>
            </section>
          </div>
        )}

        <section
          className={`${canManageRecruitment ? "lg:col-span-8" : "lg:col-span-12"} bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <h2 className="font-display text-sm font-semibold text-zinc-950 dark:text-white">
              {tr("Candidate Pipeline", "প্রার্থী তালিকা")} (
              {formatNum(visibleCandidates.length)})
            </h2>
            <div className="inline-flex items-center gap-1 p-0.5 bg-zinc-100 dark:bg-zinc-950 rounded-lg">
              {(
                [
                  "all",
                  "applied",
                  "interview",
                  "offer",
                  "hired",
                  "rejected",
                ] as const
              ).map((st) => (
                <button
                  type="button"
                  key={st}
                  onClick={() => setStageFilter(st)}
                  className={`px-2 py-1 rounded-md text-xs font-medium ${
                    stageFilter === st
                      ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                      : "text-zinc-500"
                  }`}
                >
                  {st === "all" ? tr("All", "সকল") : formatStatus(st)}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {visibleCandidates.map((cand) => (
              <div
                key={cand.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="font-semibold text-zinc-950 dark:text-white">
                    {cand.fullName}{" "}
                    <span className="font-normal text-zinc-500">
                      · {cand.jobTitle}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-zinc-500">
                    {cand.email} · {cand.phone} · {tr("Expected", "প্রত্যাশিত")}{" "}
                    ৳{formatNum(cand.expectedSalaryBdt)}
                  </div>
                  {cand.notes && (
                    <div className="text-zinc-600 dark:text-zinc-300">
                      {cand.notes}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {canManageRecruitment && (
                    <select
                      aria-label={`${tr("Stage for", "ধাপ:")} ${cand.fullName}`}
                      value={cand.stage}
                      onChange={(e) =>
                        onUpdateCandidateStage(
                          cand.id,
                          e.target.value as JobCandidate["stage"],
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs font-medium text-zinc-900 dark:text-white"
                    >
                      <option value="applied">{formatStatus("applied")}</option>
                      <option value="interview">
                        {formatStatus("interview")}
                      </option>
                      <option value="offer">{formatStatus("offer")}</option>
                      <option value="hired">{formatStatus("hired")}</option>
                      <option value="rejected">
                        {formatStatus("rejected")}
                      </option>
                    </select>
                  )}

                  {canManageRecruitment &&
                  cand.stage !== "hired" &&
                  cand.stage !== "rejected" ? (
                    <button
                      type="button"
                      onClick={() => onHireCandidateToEmployee(cand)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{tr("Hire & Onboard", "নিয়োগ ও অনবোর্ড")}</span>
                    </button>
                  ) : cand.stage === "hired" ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{tr("Onboarded", "অনবোর্ডেড")}</span>
                    </span>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
