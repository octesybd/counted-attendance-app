import React, { useMemo, useState } from "react";
import { CheckCircle2, Megaphone, Plus } from "lucide-react";
import { getBangladeshDateKey } from "../data/bangladeshDefaults";
import { useLang } from "../data/i18n";
import type { CompanyAnnouncement, UserProfile } from "../types";

interface AnnouncementsViewProps {
  profile: UserProfile;
  employees: UserProfile[];
  announcements: CompanyAnnouncement[];
  isManagerOrAdmin: boolean;
  onPublishAnnouncement: (ann: CompanyAnnouncement) => void;
  onAcknowledgeAnnouncement: (annId: string) => void;
}

export const AnnouncementsView: React.FC<AnnouncementsViewProps> = ({
  profile,
  employees,
  announcements,
  isManagerOrAdmin,
  onPublishAnnouncement,
  onAcknowledgeAnnouncement,
}) => {
  const { tr, formatNum, formatDate } = useLang();
  const todayKey = getBangladeshDateKey();
  const [catFilter, setCatFilter] = useState<
    "all" | CompanyAnnouncement["category"]
  >("all");

  const [title, setTitle] = useState("");
  const [category, setCategory] =
    useState<CompanyAnnouncement["category"]>("hr-circular");
  const [body, setBody] = useState("");
  const [requireAck, setRequireAck] = useState(true);

  const catLabel = (cat: "all" | CompanyAnnouncement["category"]) => {
    switch (cat) {
      case "all":
        return tr("All", "সকল");
      case "policy":
        return tr("Policy", "নীতিমালা");
      case "hr-circular":
        return tr("HR Circular", "এইচআর সার্কুলার");
      case "holiday":
        return tr("Holiday", "সরকারি ছুটি");
      case "it-notice":
        return tr("IT Notice", "আইটি বিজ্ঞপ্তি");
      default:
        return cat;
    }
  };

  const activeStaffCount = useMemo(
    () => Math.max(1, employees.filter((e) => e.status === "active").length),
    [employees],
  );

  const visibleAnnouncements = useMemo(
    () =>
      announcements.filter(
        (a) => catFilter === "all" || a.category === catFilter,
      ),
    [announcements, catFilter],
  );

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    onPublishAnnouncement({
      id: `ann_${Date.now()}`,
      title: title.trim(),
      category,
      body: body.trim(),
      publishedBy: `${profile.displayName} (${profile.designation})`,
      publishedDate: todayKey,
      requireAck,
      acknowledgedBy: [profile.uid],
    });
    setTitle("");
    setBody("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
            {tr("Announcements & Policies", "ঘোষণা ও নীতিমালা")}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            {tr(
              "Official HR circulars, overtime policies, and IT maintenance notices with mandatory employee read-receipt tracking.",
              "অফিসিয়াল এইচআর সার্কুলার, ওভারটাইম নীতিমালা ও আইটি বিজ্ঞপ্তি এবং বাধ্যতামূলক কর্মচারী পাঠ-স্বীকৃতি ট্র্যাকিং।",
            )}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800">
          {(
            ["all", "policy", "hr-circular", "holiday", "it-notice"] as const
          ).map((cat) => (
            <button
              type="button"
              key={cat}
              onClick={() => setCatFilter(cat)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                catFilter === cat
                  ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                  : "text-zinc-500"
              }`}
            >
              {catLabel(cat)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {isManagerOrAdmin && (
          <section className="lg:col-span-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
            <h2 className="font-display text-sm font-semibold text-zinc-950 dark:text-white pb-3 border-b border-zinc-100 dark:border-zinc-800 flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>
                {tr(
                  "Publish Policy / Notice",
                  "নীতিমালা / বিজ্ঞপ্তি প্রকাশ করুন",
                )}
              </span>
            </h2>

            <form onSubmit={handlePublish} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Title", "শিরোনাম")}
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={tr(
                    "e.g., Eid-ul-Fitr Office Closure & Roster Notice",
                    "যেমন: ঈদুল ফিতর অফিস ছুটি ও রোস্টার বিজ্ঞপ্তি",
                  )}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Category", "ধরন")}
                </label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(
                      e.target.value as CompanyAnnouncement["category"],
                    )
                  }
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                >
                  <option value="policy">
                    {tr("Company Policy", "প্রতিষ্ঠানের নীতিমালা")}
                  </option>
                  <option value="hr-circular">
                    {tr("HR Circular", "এইচআর সার্কুলার")}
                  </option>
                  <option value="holiday">
                    {tr("Holiday Gazette", "সরকারি ছুটি বিজ্ঞপ্তি")}
                  </option>
                  <option value="it-notice">
                    {tr("IT & Security Notice", "আইটি ও নিরাপত্তা বিজ্ঞপ্তি")}
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  {tr("Circular Body", "বিস্তারিত বিবরণ")}
                </label>
                <textarea
                  rows={4}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={tr(
                    "Write policy directives or shift instructions...",
                    "নীতিমালার নির্দেশনা বা শিফট সংক্রান্ত তথ্য লিখুন...",
                  )}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-white"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
                <input
                  type="checkbox"
                  checked={requireAck}
                  onChange={(e) => setRequireAck(e.target.checked)}
                />
                <span>
                  {tr(
                    "Require employee read-receipt acknowledgment",
                    "কর্মচারীর পঠন-স্বীকৃতি বাধ্যতামূলক করুন",
                  )}
                </span>
              </label>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{tr("Broadcast Notice", "বিজ্ঞপ্তি প্রকাশ করুন")}</span>
              </button>
            </form>
          </section>
        )}

        <section
          className={`${isManagerOrAdmin ? "lg:col-span-8" : "lg:col-span-12"} space-y-4`}
        >
          {visibleAnnouncements.map((ann) => {
            const hasAck = ann.acknowledgedBy.includes(profile.uid);
            return (
              <article
                key={ann.id}
                className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono text-teal-700 dark:text-teal-400">
                      {catLabel(ann.category)} · {formatDate(ann.publishedDate)}
                    </div>
                    <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white mt-0.5">
                      {ann.title}
                    </h3>
                    <div className="text-xs text-zinc-500">
                      {tr("Published by", "প্রকাশক:")} {ann.publishedBy}
                    </div>
                  </div>
                  <div className="text-xs font-mono text-zinc-500 tabular-nums">
                    {tr("Read by", "পড়েছেন:")}{" "}
                    {formatNum(ann.acknowledgedBy.length)} /{" "}
                    {formatNum(activeStaffCount)} {tr("staff", "জন কর্মী")}
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {ann.body}
                </p>

                {ann.requireAck && (
                  <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                    <span className="text-[11px] text-zinc-500">
                      {hasAck
                        ? tr(
                            "Your policy acknowledgment is recorded.",
                            "আপনার পাঠ-স্বীকৃতি নথিভুক্ত হয়েছে।",
                          )
                        : tr(
                            "Mandatory acknowledgment required.",
                            "বাধ্যতামূলক পাঠ-স্বীকৃতি প্রয়োজন।",
                          )}
                    </span>
                    {hasAck ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{tr("Read & Agreed", "পঠিত ও সম্মত")}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onAcknowledgeAnnouncement(ann.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          {tr(
                            "Mark Read & Agreed",
                            "পঠিত ও সম্মত চিহ্নিত করুন",
                          )}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </section>
      </div>
    </div>
  );
};
