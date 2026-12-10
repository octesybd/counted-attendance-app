import React, { useMemo, useState } from "react";
import { Briefcase, CheckCircle2, Clock, Plus } from "lucide-react";
import {
  DEPARTMENTS_LIST,
  getBangladeshDateKey,
} from "../data/bangladeshDefaults";
import { useLang } from "../data/i18n";
import type {
  ActivityLog,
  ProjectTask,
  UserProfile,
  WorkProject,
} from "../types";

interface ProjectsTasksViewProps {
  employees: UserProfile[];
  projects: WorkProject[];
  tasks: ProjectTask[];
  activities: ActivityLog[];
  isManagerOrAdmin: boolean;
  onAddProject: (project: WorkProject) => void;
  onAddTask: (task: ProjectTask) => void;
  onUpdateTaskStatus: (taskId: string, status: ProjectTask["status"]) => void;
}

export const ProjectsTasksView: React.FC<ProjectsTasksViewProps> = ({
  employees,
  projects,
  tasks,
  activities,
  isManagerOrAdmin,
  onAddProject,
  onAddTask,
  onUpdateTaskStatus,
}) => {
  const { tr, formatNum, formatDate, formatMinutes, formatDept } = useLang();
  const todayKey = getBangladeshDateKey();
  const [selectedProjectId, setSelectedProjectId] = useState<string>("all");

  // New project form
  const [projCode, setProjCode] = useState("");
  const [projName, setProjName] = useState("");
  const [clientName, setClientName] = useState("");
  const [projDept, setProjDept] = useState<string>(DEPARTMENTS_LIST[1]);
  const [budgetBdt, setBudgetBdt] = useState(500000);
  const [hourlyRateBdt, setHourlyRateBdt] = useState(2400);
  const [allocatedHours, setAllocatedHours] = useState(200);

  // New task form
  const [taskTitle, setTaskTitle] = useState("");
  const [taskProjId, setTaskProjId] = useState(projects[0]?.id || "");
  const [taskAssigneeId, setTaskAssigneeId] = useState(employees[0]?.uid || "");
  const [taskDueDate, setTaskDueDate] = useState(todayKey);

  const projectMetrics = useMemo(() => {
    return projects.map((p) => {
      const pTasks = tasks.filter((t) => t.projectId === p.id);
      const taskMins = pTasks.reduce((acc, t) => acc + t.loggedMinutes, 0);
      const activityMins = activities
        .filter((a) => a.projectId === p.id)
        .reduce((acc, a) => acc + a.durationMinutes, 0);
      const totalMins = taskMins + activityMins;
      const loggedHours = totalMins / 60;
      const billableBdt = Math.round(loggedHours * p.hourlyRateBdt);
      const burnPct =
        p.budgetBdt > 0
          ? Math.min(100, Math.round((billableBdt / p.budgetBdt) * 100))
          : 0;
      return {
        project: p,
        totalMins,
        billableBdt,
        burnPct,
        taskCount: pTasks.length,
      };
    });
  }, [projects, tasks, activities]);

  const visibleTasks = useMemo(
    () =>
      tasks.filter(
        (t) => selectedProjectId === "all" || t.projectId === selectedProjectId,
      ),
    [tasks, selectedProjectId],
  );

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) return;
    const id = `proj_${Date.now()}`;
    onAddProject({
      id,
      code:
        projCode.trim().toUpperCase() ||
        `PRJ-${String(projects.length + 1).padStart(2, "0")}`,
      name: projName.trim(),
      clientName:
        clientName.trim() ||
        tr("Internal Cost Center", "অভ্যন্তরীণ কস্ট সেন্টার"),
      department: projDept,
      budgetBdt,
      hourlyRateBdt,
      allocatedHours,
      status: "active",
    });
    setProjCode("");
    setProjName("");
    setClientName("");
    setTaskProjId(id);
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || !taskProjId) return;
    const assignee =
      employees.find((u) => u.uid === taskAssigneeId) || employees[0];
    onAddTask({
      id: `task_${Date.now()}`,
      projectId: taskProjId,
      title: taskTitle.trim(),
      assigneeId: assignee?.uid || "",
      assigneeName: assignee?.displayName || tr("Unassigned", "অনির্ধারিত"),
      dueDate: taskDueDate,
      loggedMinutes: 0,
      status: "todo",
    });
    setTaskTitle("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
          {tr(
            "Projects, Tasks & Timesheet Billing",
            "প্রজেক্ট, টাস্ক ও টাইমশিট বিলিং",
          )}
        </h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
          {tr(
            "Allocate work blocks and tasks to client projects and cost centers with live BDT billable burn tracking.",
            "ক্লায়েন্ট প্রজেক্ট ও কস্ট সেন্টারে কাজের সময় ও টাস্ক বরাদ্দ করুন এবং তাৎক্ষণিক বিডিটি বিলযোগ্য খরচ ট্র্যাক করুন।",
          )}
        </p>
      </div>

      {/* Project Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {projectMetrics.map(
          ({ project, totalMins, billableBdt, burnPct, taskCount }) => (
            <button
              type="button"
              key={project.id}
              onClick={() =>
                setSelectedProjectId((prev) =>
                  prev === project.id ? "all" : project.id,
                )
              }
              className={`text-left bg-white dark:bg-zinc-900 border rounded-xl p-5 space-y-3 transition-colors ${
                selectedProjectId === project.id
                  ? "border-teal-600 dark:border-teal-500 ring-1 ring-teal-600/30"
                  : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-mono text-[11px] text-teal-700 dark:text-teal-400">
                    {project.code} · {formatDept(project.department)}
                  </div>
                  <div className="font-display text-sm font-semibold text-zinc-950 dark:text-white truncate mt-0.5">
                    {project.name}
                  </div>
                  <div className="text-xs text-zinc-500 truncate">
                    {project.clientName}
                  </div>
                </div>
                <Briefcase className="w-4 h-4 text-zinc-400 shrink-0" />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <div>
                  <div className="text-[10px] text-zinc-500 font-sans">
                    {tr("Logged", "নথিভুক্ত সময়")}
                  </div>
                  <div className="font-semibold text-zinc-950 dark:text-white">
                    {formatMinutes(totalMins)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-zinc-500 font-sans">
                    {tr("Billable BDT", "বিলযোগ্য (টাকা)")}
                  </div>
                  <div className="font-semibold text-teal-700 dark:text-teal-400">
                    ৳{formatNum(billableBdt)}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-zinc-500 font-mono">
                  <span>
                    {formatNum(taskCount)} {tr("task(s)", "টি টাস্ক")}
                  </span>
                  <span>
                    {formatNum(burnPct)}% {tr("of", "এর")} ৳
                    {formatNum(project.budgetBdt)}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-teal-600 dark:bg-teal-500 rounded-full"
                    style={{ width: `${burnPct}%` }}
                  />
                </div>
              </div>
            </button>
          ),
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-5">
          {/* Add Task Form */}
          <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3.5">
            <h2 className="font-display text-sm font-semibold text-zinc-950 dark:text-white pb-2.5 border-b border-zinc-100 dark:border-zinc-800">
              {tr("Add Deliverable / Task", "নতুন টাস্ক / কাজ যোগ করুন")}
            </h2>
            <form onSubmit={handleCreateTask} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Project", "প্রজেক্ট")}
                </label>
                <select
                  value={taskProjId}
                  onChange={(e) => setTaskProjId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Task Title", "টাস্কের শিরোনাম")}
                </label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder={tr(
                    "e.g., Deploy Motijheel router failover",
                    "যেমন: মতিঝিল রাউটার ফেইলওভার ডিপ্লয় করুন",
                  )}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Assignee", "দায়িত্বপ্রাপ্ত কর্মী")}
                  </label>
                  <select
                    value={taskAssigneeId}
                    onChange={(e) => setTaskAssigneeId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                  >
                    {employees.map((e) => (
                      <option key={e.uid} value={e.uid}>
                        {e.displayName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    {tr("Due Date", "শেষ তারিখ")}
                  </label>
                  <input
                    type="date"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{tr("Create Task", "টাস্ক তৈরি করুন")}</span>
              </button>
            </form>
          </section>

          {isManagerOrAdmin && (
            <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3.5">
              <h2 className="font-display text-sm font-semibold text-zinc-950 dark:text-white pb-2.5 border-b border-zinc-100 dark:border-zinc-800">
                {tr(
                  "New Cost Center / Client Project",
                  "নতুন কস্ট সেন্টার / ক্লায়েন্ট প্রজেক্ট",
                )}
              </h2>
              <form onSubmit={handleCreateProject} className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={projCode}
                    onChange={(e) => setProjCode(e.target.value)}
                    placeholder={tr("CODE", "কোড")}
                    className="px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs uppercase text-zinc-900 dark:text-white"
                  />
                  <input
                    type="text"
                    required
                    value={projName}
                    onChange={(e) => setProjName(e.target.value)}
                    placeholder={tr("Project name", "প্রজেক্টের নাম")}
                    className="col-span-2 px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder={tr("Client name", "ক্লায়েন্টের নাম")}
                    className="px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                  />
                  <select
                    value={projDept}
                    onChange={(e) => setProjDept(e.target.value)}
                    className="px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                  >
                    {DEPARTMENTS_LIST.map((d) => (
                      <option key={d} value={d}>
                        {formatDept(d)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <div>
                    <label className="block text-zinc-500 mb-1">
                      {tr("Budget (BDT)", "বাজেট (টাকা)")}
                    </label>
                    <input
                      type="number"
                      value={budgetBdt}
                      onChange={(e) => setBudgetBdt(Number(e.target.value))}
                      className="w-full px-2 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-zinc-500 mb-1">
                      {tr("Rate/Hr", "ঘণ্টা হার")}
                    </label>
                    <input
                      type="number"
                      value={hourlyRateBdt}
                      onChange={(e) => setHourlyRateBdt(Number(e.target.value))}
                      className="w-full px-2 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-zinc-500 mb-1">
                      {tr("Hours Cap", "ঘণ্টা সীমা")}
                    </label>
                    <input
                      type="number"
                      value={allocatedHours}
                      onChange={(e) =>
                        setAllocatedHours(Number(e.target.value))
                      }
                      className="w-full px-2 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-zinc-900 dark:text-white"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2 px-4 rounded-lg bg-zinc-900 dark:bg-zinc-800 text-white text-xs font-semibold"
                >
                  {tr("Create Project", "প্রজেক্ট তৈরি করুন")}
                </button>
              </form>
            </section>
          )}
        </div>

        <section className="lg:col-span-8 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <h2 className="font-display text-sm font-semibold text-zinc-950 dark:text-white">
              {tr("Tasks & Logged Hours", "টাস্ক ও নথিভুক্ত ঘণ্টা")} (
              {formatNum(visibleTasks.length)})
            </h2>
            {selectedProjectId !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedProjectId("all")}
                className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
              >
                {tr("Show All Projects", "সকল প্রজেক্ট দেখান")}
              </button>
            )}
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {visibleTasks.map((task) => {
              const proj = projects.find((p) => p.id === task.projectId);
              return (
                <div
                  key={task.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-semibold text-zinc-950 dark:text-white">
                      {task.title}
                    </div>
                    <div className="text-zinc-500 flex flex-wrap items-center gap-2">
                      <span className="font-mono text-teal-700 dark:text-teal-400">
                        {proj?.code || task.projectId}
                      </span>
                      <span>· {task.assigneeName}</span>
                      <span className="font-mono">
                        {tr("Due", "সময়সীমা")} {formatDate(task.dueDate)}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Clock className="w-3 h-3" />
                        {formatMinutes(task.loggedMinutes)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label={`${tr("Status for", "অবস্থা:")} ${task.title}`}
                      value={task.status}
                      onChange={(e) =>
                        onUpdateTaskStatus(
                          task.id,
                          e.target.value as ProjectTask["status"],
                        )
                      }
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${
                        task.status === "done"
                          ? "border-teal-300 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/30 text-teal-700 dark:text-teal-400"
                          : task.status === "in-progress"
                            ? "border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300"
                            : "border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-200"
                      }`}
                    >
                      <option value="todo">{tr("To Do", "বাকি")}</option>
                      <option value="in-progress">
                        {tr("In Progress", "চলমান")}
                      </option>
                      <option value="done">{tr("Completed", "সম্পন্ন")}</option>
                    </select>
                    {task.status === "done" && (
                      <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
