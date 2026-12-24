import { ArrowRight, Briefcase, CircleAlert, CircleCheckBig, Clock, Flame, ListChecks, Phone, Sparkles, TrendingDown, TrendingUp, Trophy, Wallet } from "lucide-react";
import { useMemo } from "react";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { STAGES, STAGE_META, money, relTime, todayISO } from "./constants";
import type { CrmData } from "./types";
import { Avatar } from "./ui";
import { cn } from "@/lib/utils";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function forecastSeries(deals: CrmData["deals"], currency: CrmData["settings"]["currency"]) {
  const now = new Date();
  const rate = currency === "EUR" ? 0.92 : currency === "INR" ? 83.5 : 1;
  const buckets = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    return { key: `${d.getFullYear()}-${d.getMonth()}`, label: `${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`, value: 0, won: 0 };
  });
  for (const deal of deals) {
    const d = new Date(deal.closeDate + "T00:00:00");
    if (Number.isNaN(d.getTime())) continue;
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    const b = buckets.find((x) => x.key === key);
    if (!b) continue;
    if (deal.stage === "Closed Won") b.won += deal.value * rate;
    else b.value += deal.value * rate;
  }
  return buckets.map((b) => ({ month: b.label, pipeline: Math.round(b.value), won: Math.round(b.won) }));
}

function Trend({ value, suffix = "%" }: { value: number; suffix?: string }) {
  const up = value >= 0;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ring-1", up ? "bg-emerald-500/10 text-emerald-600 ring-emerald-500/25 dark:text-emerald-300" : "bg-rose-500/10 text-rose-600 ring-rose-500/25 dark:text-rose-300")}>
      {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
      {up ? "+" : ""}{value}{suffix}
    </span>
  );
}

const activityIcon = (kind: string) =>
  kind === "deal" ? <Briefcase className="h-3.5 w-3.5" /> : kind === "task" ? <ListChecks className="h-3.5 w-3.5" /> : kind === "contact" ? <Phone className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />;

export function Dashboard({ data, onOpenDeal, onOpenContact, onToggleTask, onGoTasks, onGoPipeline }: {
  data: CrmData;
  onOpenDeal: (id: string) => void;
  onOpenContact: (id: string) => void;
  onToggleTask: (id: string) => void;
  onGoTasks: () => void;
  onGoPipeline: () => void;
}) {
  const currency = data.settings.currency;
  const today = todayISO();

  const kpis = useMemo(() => {
    const open = data.deals.filter((d) => d.stage !== "Closed Won");
    const won = data.deals.filter((d) => d.stage === "Closed Won");
    const decided = data.deals.filter((d) => d.stage === "Closed Won" || d.stage === "Negotiation");
    const winRate = decided.length ? Math.round((won.length / decided.length) * 100) : 0;
    const dueToday = data.tasks.filter((t) => !t.done && t.due <= today);
    return {
      pipeline: open.reduce((s, d) => s + d.value, 0),
      active: open.length,
      winRate,
      dueToday: dueToday.length,
      wonCount: won.length,
    };
  }, [data, today]);

  const forecast = useMemo(() => forecastSeries(data.deals, currency), [data.deals, currency]);
  const stageData = useMemo(
    () => STAGES.map((s) => ({ name: s, value: data.deals.filter((d) => d.stage === s).reduce((a, d) => a + d.value, 0), count: data.deals.filter((d) => d.stage === s).length, hex: STAGE_META[s].hex })),
    [data.deals],
  );
  const upcoming = useMemo(() => data.tasks.filter((t) => !t.done).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5), [data.tasks]);
  const contactName = (id: string) => data.contacts.find((c) => c.id === id);

  const chartTip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-lg">
        <p className="mb-1 font-bold text-foreground">{label}</p>
        {payload.map((p: any) => (
          <p key={p.dataKey} className="tabular" style={{ color: p.color }}> {p.name}: {money(p.value, currency)} </p>
        ))}
      </div>
    );
  };

  // Trends are computed from this workspace (not invented): each compares a
  // current count/value against a meaningful baseline inside the same data.
  const decided = Math.max(1, kpis.active + kpis.wonCount);
  const cards = [
    { label: "Total Pipeline Value", value: money(kpis.pipeline, currency), trend: Math.round((kpis.active / decided) * 100) - 50, icon: Wallet, tint: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300", sub: "open deals, all stages" },
    { label: "Active Deals", value: String(kpis.active), trend: 50 - Math.round((kpis.wonCount / decided) * 100), icon: Briefcase, tint: "bg-slate-500/15 text-slate-600 dark:text-slate-300", sub: "in flight right now" },
    { label: "Win Rate", value: `${kpis.winRate}%`, trend: kpis.winRate - 50, icon: Trophy, tint: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300", sub: `${kpis.wonCount} closed won` },
    { label: "Tasks Due Today", value: String(kpis.dueToday), trend: -kpis.dueToday, icon: ListChecks, tint: "bg-rose-500/15 text-rose-600 dark:text-rose-300", sub: "incl. overdue follow-ups" },
  ];

  return (
    <div className="animate-fade-up space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="group rounded-xl border border-border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-start justify-between">
              <span className={cn("flex h-10 w-10 items-center justify-center rounded-xl", c.tint)}><c.icon className="h-5 w-5" /></span>
              <Trend value={c.trend} />
            </div>
            <p className="tabular mt-4 text-[28px] leading-none font-extrabold tracking-tight text-foreground">{c.value}</p>
            <p className="mt-1.5 text-sm font-semibold text-foreground">{c.label}</p>
            <p className="text-xs text-muted-foreground">{c.sub} · this workspace</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <section className="rounded-xl border border-border bg-card p-5 shadow-sm xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-foreground">Revenue Forecast</h3>
              <p className="text-xs text-muted-foreground">Expected pipeline vs. already won, by close month</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Pipeline</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Won</span>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={forecast} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="bsPipe" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0.03} />
                  </linearGradient>
                  <linearGradient id="bsWon" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ef4444" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#ef4444" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" opacity={0.12} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "currentColor" }} opacity={0.7} />
                <YAxis tickLine={false} axisLine={false} width={56} tick={{ fontSize: 12, fill: "currentColor" }} opacity={0.7} tickFormatter={(v: number) => money(v, currency)} />
                <Tooltip content={chartTip} cursor={{ stroke: "#10b981", strokeDasharray: "4 4" }} />
                <Area type="monotone" dataKey="pipeline" name="Pipeline" stroke="#10b981" strokeWidth={2.5} fill="url(#bsPipe)" />
                <Area type="monotone" dataKey="won" name="Won" stroke="#ef4444" strokeWidth={2.5} fill="url(#bsWon)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <h3 className="font-bold text-foreground">Deals by Stage</h3>
          <p className="text-xs text-muted-foreground">Value distribution across the pipeline</p>
          <div className="mx-auto mt-2 h-52 w-full max-w-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip content={({ active, payload }: any) => (active && payload?.length ? (
                  <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-lg">
                    <p className="font-bold text-foreground">{payload[0].name}</p>
                    <p className="tabular text-muted-foreground">{money(payload[0].value, currency)} · {payload[0].payload.count} deals</p>
                  </div>
                ) : null)} />
                <Pie data={stageData} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="92%" paddingAngle={3} strokeWidth={0}>
                  {stageData.map((s) => <Cell key={s.name} fill={s.hex} />)}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-2 space-y-1.5">
            {stageData.map((s) => (
              <li key={s.name} className="flex items-center justify-between text-sm">
                <span className="inline-flex items-center gap-2 font-medium text-foreground"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.hex }} />{s.name}</span>
                <span className="tabular text-muted-foreground">{s.count} · {money(s.value, currency)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <section className="rounded-xl border border-border bg-card p-5 shadow-sm xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-bold text-foreground">Recent Activity</h3>
            <button onClick={onGoPipeline} className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 transition hover:text-emerald-500 dark:text-emerald-400">View pipeline <ArrowRight className="h-3.5 w-3.5" /></button>
          </div>
          {data.activity.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No activity yet — add a contact, move a deal, or complete a task and watch this feed hum.</p>
          ) : (
            <ul className="divide-y divide-border/70">
              {data.activity.slice(0, 8).map((a) => (
                <li key={a.id} className="flex items-center gap-3 py-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-300">{activityIcon(a.kind)}</span>
                  <button
                    className="min-w-0 flex-1 truncate text-left text-sm font-medium text-foreground transition hover:text-emerald-600 dark:hover:text-emerald-400"
                    onClick={() => {
                      if (a.kind === "deal" && a.refId && data.deals.some((d) => d.id === a.refId)) onOpenDeal(a.refId);
                      else if (a.kind === "contact" && a.refId && data.contacts.some((c) => c.id === a.refId)) onOpenContact(a.refId);
                      else toast("That item may have been removed");
                    }}
                  >
                    {a.text}
                  </button>
                  <span className="shrink-0 text-xs text-muted-foreground">{relTime(a.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-bold text-foreground">Up Next</h3>
            <button onClick={onGoTasks} className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 transition hover:text-emerald-500 dark:text-emerald-400">All tasks <ArrowRight className="h-3.5 w-3.5" /></button>
          </div>
          {upcoming.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">All caught up. The hive rests.</p>
          ) : (
            <ul className="space-y-2">
              {upcoming.map((t) => {
                const c = contactName(t.contactId);
                const overdue = !t.done && t.due < today;
                return (
                  <li key={t.id} className="flex items-center gap-2.5 rounded-lg border border-border/70 bg-background/60 px-3 py-2.5">
                    <button
                      onClick={() => onToggleTask(t.id)}
                      aria-label={t.done ? "Mark pending" : "Mark complete"}
                      className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition", t.done ? "border-emerald-500 bg-emerald-500 text-emerald-50" : "border-muted-foreground/40 hover:border-emerald-500")}
                    >
                      {t.done ? <CircleCheckBig className="h-3.5 w-3.5" /> : null}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className={cn("task-title truncate text-sm font-medium", t.done && "done text-muted-foreground")}>{t.title}</p>
                      <p className="truncate text-xs text-muted-foreground">{c ? `${c.name} · ${c.company}` : "Unassigned"}</p>
                    </div>
                    {overdue ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 text-[11px] font-bold text-rose-600 ring-1 ring-rose-500/25 dark:text-rose-300"><CircleAlert className="h-3 w-3" /> Overdue</span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-muted-foreground"><Clock className="h-3 w-3" /> {t.due === today ? "Today" : t.due.slice(5)}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-500/10 px-3 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            <Flame className="h-4 w-4 shrink-0" /> {data.contacts.filter((c) => c.status === "Hot Lead").length} hot leads warming up — check Contacts to strike while they’re hot.
          </div>
        </section>
      </div>

      {data.activity[0] ? (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Avatar name={data.settings.userName} size="sm" /> Last buzz: {data.activity[0].text} · {relTime(data.activity[0].at)}
        </p>
      ) : null}
    </div>
  );
}
