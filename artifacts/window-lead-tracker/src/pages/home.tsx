import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  useGetTracker,
  getGetTrackerQueryKey,
  useCreateLead,
  useUpdateLead,
  useUpdateJob,
  useResetTracker,
  type Tracker,
  type Lead,
  type Job,
  type LeadStage,
  type WindowJobType,
  type LeadSource,
  type JobStatus,
  type JobInputCrew,
} from '@workspace/api-client-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { LeadReminder } from '@/components/lead-reminder';
import { ScheduleView } from '@/components/schedule-view';
import {
  AlertTriangle,
  CalendarDays,
  Clock,
  Hammer,
  HardHat,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Users,
  CircleDollarSign,
  Trophy,
  Inbox,
  Check,
} from 'lucide-react';

const STAGES: LeadStage[] = ['New Lead', 'Contacted', 'Estimate Scheduled', 'Estimate Sent', 'Won', 'Lost'];
const JOB_TYPES: WindowJobType[] = ['Full replacement', 'Partial replacement', 'New construction', 'Repair', 'Storm damage'];
const SOURCES: LeadSource[] = ['Google', 'Referral', 'Facebook', 'Door knock', 'Website'];
const STATUSES: JobStatus[] = ['Scheduled', 'In Progress', 'Completed', 'Invoiced', 'Paid'];
const CREWS: JobInputCrew[] = ['', 'Crew A', 'Crew B'];

const STAGE_TINT: Record<LeadStage, string> = {
  'New Lead': 'hsl(205 80% 60%)',
  Contacted: 'hsl(190 60% 52%)',
  'Estimate Scheduled': 'hsl(45 90% 58%)',
  'Estimate Sent': 'hsl(24 95% 55%)',
  Won: 'hsl(152 55% 48%)',
  Lost: 'hsl(215 12% 50%)',
};

const money = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);

function errMsg(e: unknown) {
  if (e && typeof e === 'object') {
    const d = (e as { data?: { error?: string; message?: string } }).data;
    if (d?.error) return d.error;
    if (d?.message) return d.message;
    if ('message' in e && typeof (e as Error).message === 'string') return (e as Error).message;
  }
  return 'Something went wrong. Please try again.';
}

type LeadForm = {
  name: string;
  phone: string;
  email: string;
  address: string;
  jobType: WindowJobType;
  windows: string;
  estimatedValue: string;
  source: LeadSource;
  notes: string;
  stage: LeadStage;
};

const emptyLead: LeadForm = {
  name: '',
  phone: '',
  email: '',
  address: '',
  jobType: 'Full replacement',
  windows: '',
  estimatedValue: '',
  source: 'Google',
  notes: '',
  stage: 'New Lead',
};

const fieldCls =
  'w-full h-12 rounded-lg border border-input bg-background/60 px-3 text-base text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition';

function Field({ label, children, hint, full }: { label: string; children: ReactNode; hint?: string; full?: boolean }) {
  return (
    <label className={`flex flex-col gap-1.5 ${full ? 'sm:col-span-2' : ''}`}>
      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {label} {hint && <span className="normal-case tracking-normal font-normal opacity-70">({hint})</span>}
      </span>
      {children}
    </label>
  );
}

export default function Home() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const tracker = useGetTracker();
  const onFresh = (t: Tracker) => qc.setQueryData(getGetTrackerQueryKey(), t);

  const createLead = useCreateLead({ mutation: { onSuccess: onFresh } });
  const updateLead = useUpdateLead({ mutation: { onSuccess: onFresh } });
  const updateJob = useUpdateJob({ mutation: { onSuccess: onFresh } });
  const reset = useResetTracker({ mutation: { onSuccess: onFresh } });

  const [leadDialog, setLeadDialog] = useState<{ mode: 'new' } | { mode: 'edit'; lead: Lead } | null>(null);
  const [form, setForm] = useState<LeadForm>(emptyLead);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmUnwin, setConfirmUnwin] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [jobEdit, setJobEdit] = useState<Job | null>(null);
  const [jobForm, setJobForm] = useState<{ installDate: string; crew: JobInputCrew; status: JobStatus }>({
    installDate: '',
    crew: '',
    status: 'Scheduled',
  });
  const [jobError, setJobError] = useState<string | null>(null);
  const [mobileStage, setMobileStage] = useState<LeadStage>('New Lead');

  const data = tracker.data;
  const byStage = useMemo(() => {
    const m = Object.fromEntries(STAGES.map((s) => [s, [] as Lead[]])) as Record<LeadStage, Lead[]>;
    data?.leads.forEach((l) => m[l.stage]?.push(l));
    return m;
  }, [data]);

  const openNew = () => {
    setForm(emptyLead);
    setFormError(null);
    setLeadDialog({ mode: 'new' });
  };
  const openEdit = (lead: Lead) => {
    setForm({
      name: lead.name,
      phone: lead.phone,
      email: lead.email,
      address: lead.address,
      jobType: lead.jobType,
      windows: String(lead.windows),
      estimatedValue: String(lead.estimatedValue),
      source: lead.source,
      notes: lead.notes,
      stage: lead.stage,
    });
    setFormError(null);
    setLeadDialog({ mode: 'edit', lead });
  };
  const set = <K extends keyof LeadForm>(k: K, v: LeadForm[K]) => setForm((f) => ({ ...f, [k]: v }));

  const saveLead = () => {
    if (!leadDialog) return;
    const windows = Number(form.windows);
    const estimatedValue = Number(form.estimatedValue);
    if (!form.name.trim() || !form.phone.trim() || !form.address.trim()) {
      setFormError('Name, phone and address are required.');
      return;
    }
    if (!Number.isInteger(windows) || windows < 1 || windows > 10000) {
      setFormError('Windows must be a whole number from 1 to 10,000.');
      return;
    }
    if (!Number.isFinite(estimatedValue) || estimatedValue < 0 || form.estimatedValue.trim() === '') {
      setFormError('Enter an estimated value of $0 or more.');
      return;
    }
    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
      jobType: form.jobType,
      windows,
      estimatedValue,
      source: form.source,
      notes: form.notes,
    };
    setFormError(null);
    if (leadDialog.mode === 'new') {
      createLead.mutate(
        { data: payload },
        {
          onSuccess: () => {
            setLeadDialog(null);
            toast({ title: 'Lead added', description: `${payload.name} is in New Lead.` });
          },
          onError: (e) => setFormError(errMsg(e)),
        },
      );
    } else {
      const wasWon = leadDialog.lead.stage === 'Won';
      updateLead.mutate(
        { id: leadDialog.lead.id, data: { ...payload, stage: form.stage } },
        {
          onSuccess: () => {
            setLeadDialog(null);
            setConfirmUnwin(false);
            toast({
              title: 'Lead saved',
              description:
                form.stage === 'Won' && !wasWon
                  ? 'Marked Won — an install job was created below.'
                  : wasWon && form.stage !== 'Won'
                    ? 'Moved out of Won — its install job was removed.'
                    : `${payload.name} updated.`,
            });
          },
          onError: (e) => {
            setConfirmUnwin(false);
            setFormError(errMsg(e));
          },
        },
      );
    }
  };

  const onSubmitLead = (e: FormEvent) => {
    e.preventDefault();
    if (leadDialog?.mode === 'edit' && leadDialog.lead.stage === 'Won' && form.stage !== 'Won') {
      setConfirmUnwin(true);
      return;
    }
    saveLead();
  };

  const openJob = (job: Job) => {
    setJobForm({ installDate: job.installDate, crew: job.crew, status: job.status });
    setJobError(null);
    setJobEdit(job);
  };
  const saveJob = (e: FormEvent) => {
    e.preventDefault();
    if (!jobEdit) return;
    if (jobForm.installDate && !/^\d{4}-\d{2}-\d{2}$/.test(jobForm.installDate)) {
      setJobError('Install date must be YYYY-MM-DD or left blank.');
      return;
    }
    updateJob.mutate(
      { id: jobEdit.id, data: jobForm },
      {
        onSuccess: () => {
          setJobEdit(null);
          toast({ title: 'Job updated', description: `${jobEdit.name} — ${jobForm.status}` });
        },
        onError: (er) => setJobError(errMsg(er)),
      },
    );
  };
  const quickStatus = (job: Job, status: JobStatus) => {
    updateJob.mutate(
      { id: job.id, data: { installDate: job.installDate, crew: job.crew, status } },
      { onError: (e) => toast({ title: 'Could not update job', description: errMsg(e), variant: 'destructive' }) },
    );
  };

  const doReset = () =>
    reset.mutate(undefined, {
      onSuccess: () => {
        setConfirmReset(false);
        toast({ title: 'Demo data restored', description: '12 leads and 4 jobs reloaded.' });
      },
      onError: (e) => {
        setConfirmReset(false);
        toast({ title: 'Reset failed', description: errMsg(e), variant: 'destructive' });
      },
    });

  const leadPending = createLead.isPending || updateLead.isPending;

  return (
    <div className="min-h-[100dvh] pb-24 sm:pb-10">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur">
        <div className="mx-auto max-w-[1500px] px-4 sm:px-6 h-16 flex items-center gap-3">
          <div className="grid grid-cols-2 gap-[3px] h-9 w-9 p-1.5 rounded-lg bg-primary shrink-0" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="rounded-[2px] bg-background/85" />
            ))}
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-bold leading-none tracking-tight">
              WindowWorks <span className="text-muted-foreground font-semibold hidden sm:inline">Lead &amp; Job Tracker</span>
            </h1>
            <p className="text-xs text-muted-foreground truncate">NorthStar Windows (Demo) · Twin Cities</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              data-testid="button-reset"
              onClick={() => setConfirmReset(true)}
              className="h-11 px-3 sm:px-4 rounded-lg border border-border text-sm font-medium text-muted-foreground hover:text-foreground hover:border-input transition flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RotateCcw className="h-4 w-4" />
              <span className="hidden sm:inline">Reset demo data</span>
            </button>
            <button
              data-testid="button-add-lead"
              onClick={openNew}
              className="hidden sm:flex h-11 px-5 rounded-lg bg-primary text-primary-foreground font-semibold items-center gap-2 hover:brightness-110 active:scale-[.98] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <Plus className="h-5 w-5" /> Add Lead
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1500px] px-4 sm:px-6 pt-6 space-y-10">
        {tracker.isLoading ? (
          <LoadingState />
        ) : tracker.isError || !data ? (
          <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-8 text-center max-w-lg mx-auto mt-16">
            <AlertTriangle className="h-10 w-10 text-destructive mx-auto" />
            <h2 className="font-display text-2xl font-bold mt-3">Couldn't load the tracker</h2>
            <p className="text-muted-foreground mt-1">{errMsg(tracker.error)}</p>
            <button
              data-testid="button-retry"
              onClick={() => tracker.refetch()}
              className="mt-5 h-12 px-6 rounded-lg bg-primary text-primary-foreground font-semibold inline-flex items-center gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${tracker.isFetching ? 'animate-spin' : ''}`} /> Try again
            </button>
          </div>
        ) : (
          <>
            <section aria-label="Key numbers" className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <Stat icon={<Inbox />} label="New leads this week" value={String(data.stats.newLeadsThisWeek)} id="new-leads" />
              <Stat icon={<CalendarDays />} label="Estimates scheduled" value={String(data.stats.estimatesScheduled)} id="estimates" />
              <Stat icon={<Hammer />} label="Jobs in progress" value={String(data.stats.jobsInProgress)} id="in-progress" />
              <Stat
                icon={<CircleDollarSign />}
                label="Open pipeline value"
                value={money(data.stats.pipelineValue)}
                id="pipeline"
                hero
              />
              <Stat icon={<Trophy />} label="Won this month" value={money(data.stats.wonThisMonth)} id="won-month" />
            </section>

            <section aria-labelledby="pipeline-h">
              <div className="flex items-end justify-between mb-3">
                <div>
                  <h2 id="pipeline-h" className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                    Sales pipeline
                  </h2>
                  <p className="text-sm text-muted-foreground">{data.leads.length} leads · tap a card to edit or move it</p>
                </div>
              </div>

              <div className="md:hidden -mx-4 px-4 flex gap-2 overflow-x-auto pb-3 board-scroll" role="tablist" aria-label="Pipeline stage">
                {STAGES.map((s) => (
                  <button
                    key={s}
                    role="tab"
                    aria-selected={mobileStage === s}
                    data-testid={`tab-stage-${s}`}
                    onClick={() => setMobileStage(s)}
                    className={`shrink-0 h-10 px-3.5 rounded-full text-sm font-semibold border transition flex items-center gap-2 ${
                      mobileStage === s ? 'bg-foreground text-background border-foreground' : 'border-border text-muted-foreground'
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ background: STAGE_TINT[s] }} />
                    {s}
                    <span className="font-mono text-xs opacity-70">{byStage[s].length}</span>
                  </button>
                ))}
              </div>

              <div className="md:flex gap-4 overflow-x-auto pb-4 board-scroll">
                {STAGES.map((s) => (
                  <div
                    key={s}
                    className={`${mobileStage === s ? 'block' : 'hidden'} md:block md:min-w-[215px] md:basis-0 md:flex-1 rounded-2xl bg-card/50 border border-border/60 p-3`}
                    data-testid={`column-${s}`}
                  >
                    <div className="hidden md:flex items-center gap-2 px-1 pb-3 border-b border-border/60 mb-3" style={{ borderTop: 'none' }}>
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: STAGE_TINT[s] }} />
                      <h3 className="font-display text-lg leading-tight font-bold">{s}</h3>
                      <span className="ml-auto shrink-0 font-mono text-xs text-muted-foreground">
                        {byStage[s].length} · {money(byStage[s].reduce((a, l) => a + l.estimatedValue, 0))}
                      </span>
                    </div>
                    <ul className="space-y-3">
                      {byStage[s].length === 0 && (
                        <li className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                          No leads in {s}
                        </li>
                      )}
                      {byStage[s].map((l, i) => (
                        <li key={l.id} className="rise" style={{ animationDelay: `${i * 40}ms` }}>
                          <LeadCard lead={l} onOpen={() => openEdit(l)} />
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            <section aria-labelledby="jobs-h">
              <h2 id="jobs-h" className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Install jobs
              </h2>
              <p className="text-sm text-muted-foreground mb-4">
                {data.jobs.length} jobs · created automatically when a lead is marked Won
              </p>
              {data.jobs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border p-10 text-center">
                  <HardHat className="h-9 w-9 mx-auto text-muted-foreground" />
                  <p className="font-display text-xl font-bold mt-2">No install jobs yet</p>
                  <p className="text-sm text-muted-foreground">Move a lead to Won and its job lands here.</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {data.jobs.map((j) => (
                    <JobCard
                      key={j.id}
                      job={j}
                      onEdit={() => openJob(j)}
                      onStatus={(s) => quickStatus(j, s)}
                      busy={updateJob.isPending && updateJob.variables?.id === j.id}
                    />
                  ))}
                </div>
              )}
            </section>

            <ScheduleView jobs={data.jobs} />
          </>


        )}
      </main>

      <button
        data-testid="button-add-lead-mobile"
        onClick={openNew}
        aria-label="Add lead"
        className="sm:hidden fixed bottom-5 right-4 left-4 z-30 h-14 rounded-xl bg-primary text-primary-foreground font-bold text-lg flex items-center justify-center gap-2 shadow-[0_10px_30px_-8px_hsl(24_95%_55%/.6)] active:scale-[.98] transition"
      >
        <Plus className="h-6 w-6" /> Add Lead
      </button>

      {/* Lead dialog */}
      <Dialog open={!!leadDialog} onOpenChange={(o) => !o && !leadPending && setLeadDialog(null)}>
        <DialogContent className="max-w-2xl max-h-[92dvh] overflow-y-auto bg-card border-border">
          <form onSubmit={onSubmitLead}>
            <DialogHeader>
              <DialogTitle className="font-display text-2xl">
                {leadDialog?.mode === 'edit' ? `Edit ${leadDialog.lead.name}` : 'Add a new lead'}
              </DialogTitle>
              <DialogDescription>
                {leadDialog?.mode === 'edit'
                  ? `Created ${leadDialog.lead.daysSinceCreated} days ago. Moving to Won creates an install job.`
                  : 'Starts in New Lead. Email and notes are optional.'}
              </DialogDescription>
            </DialogHeader>

            {leadDialog?.mode === 'edit' && (
              <fieldset className="mt-5">
                <legend className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Stage</legend>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2" role="radiogroup">
                  {STAGES.map((s) => (
                    <label
                      key={s}
                      className={`cursor-pointer h-11 rounded-lg border px-3 flex items-center gap-2 text-sm font-semibold transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${
                        form.stage === s ? 'border-primary bg-primary/15 text-foreground' : 'border-border text-muted-foreground hover:border-input'
                      }`}
                    >
                      <input
                        type="radio"
                        name="stage"
                        value={s}
                        checked={form.stage === s}
                        onChange={() => set('stage', s)}
                        className="sr-only"
                        data-testid={`radio-stage-${s}`}
                      />
                      <span className="h-2 w-2 rounded-full shrink-0" style={{ background: STAGE_TINT[s] }} />
                      {s}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            <div className="grid sm:grid-cols-2 gap-4 mt-5">
              <Field label="Name">
                <input data-testid="input-name" className={fieldCls} value={form.name} onChange={(e) => set('name', e.target.value)} maxLength={120} required autoComplete="name" />
              </Field>
              <Field label="Phone">
                <input data-testid="input-phone" className={fieldCls} type="tel" inputMode="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} maxLength={40} required />
              </Field>
              <Field label="Email" hint="optional">
                <input data-testid="input-email" className={fieldCls} type="email" value={form.email} onChange={(e) => set('email', e.target.value)} maxLength={254} />
              </Field>
              <Field label="Address">
                <input data-testid="input-address" className={fieldCls} value={form.address} onChange={(e) => set('address', e.target.value)} maxLength={240} required />
              </Field>
              <Field label="Job type">
                <select data-testid="select-jobtype" className={fieldCls} value={form.jobType} onChange={(e) => set('jobType', e.target.value as WindowJobType)}>
                  {JOB_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="Source">
                <select data-testid="select-source" className={fieldCls} value={form.source} onChange={(e) => set('source', e.target.value as LeadSource)}>
                  {SOURCES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="Windows">
                <input data-testid="input-windows" className={fieldCls} type="number" inputMode="numeric" min={1} max={10000} step={1} value={form.windows} onChange={(e) => set('windows', e.target.value)} required />
              </Field>
              <Field label="Estimated value ($)">
                <input data-testid="input-value" className={fieldCls} type="number" inputMode="decimal" min={0} step="any" value={form.estimatedValue} onChange={(e) => set('estimatedValue', e.target.value)} required />
              </Field>
              <Field label="Notes" hint="optional" full>
                <textarea data-testid="input-notes" className={`${fieldCls} h-24 py-2 resize-y`} value={form.notes} onChange={(e) => set('notes', e.target.value)} maxLength={5000} />
              </Field>
            </div>

            {formError && (
              <p role="alert" className="mt-4 rounded-lg bg-destructive/15 border border-destructive/40 text-sm px-3 py-2 flex gap-2" data-testid="text-form-error">
                <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" /> {formError}
              </p>
            )}

            <DialogFooter className="mt-6 gap-2">
              <button type="button" onClick={() => setLeadDialog(null)} disabled={leadPending} className="h-12 px-5 rounded-lg border border-border font-semibold">
                Cancel
              </button>
              <button type="submit" data-testid="button-save-lead" disabled={leadPending} className="h-12 px-6 rounded-lg bg-primary text-primary-foreground font-bold disabled:opacity-60">
                {leadPending ? 'Saving…' : leadDialog?.mode === 'edit' ? 'Save lead' : 'Add lead'}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmUnwin} onOpenChange={setConfirmUnwin}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-2xl">Move this lead out of Won?</AlertDialogTitle>
            <AlertDialogDescription>
              Its install job — including date, crew and status — will be removed. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Keep as Won</AlertDialogCancel>
            <AlertDialogAction data-testid="button-confirm-unwin" className="h-11 bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={(e) => { e.preventDefault(); saveLead(); }}>
              {updateLead.isPending ? 'Saving…' : `Move to ${form.stage}`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmReset} onOpenChange={(o) => !reset.isPending && setConfirmReset(o)}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-2xl">Reset demo data?</AlertDialogTitle>
            <AlertDialogDescription>
              This replaces every lead and job with the original 12 leads and 4 jobs. Any changes you've made will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction data-testid="button-confirm-reset" className="h-11 bg-primary text-primary-foreground" onClick={(e) => { e.preventDefault(); doReset(); }}>
              {reset.isPending ? 'Resetting…' : 'Reset data'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!jobEdit} onOpenChange={(o) => !o && !updateJob.isPending && setJobEdit(null)}>
        <DialogContent className="max-w-md bg-card border-border">
          <form onSubmit={saveJob}>
            <DialogHeader>
              <DialogTitle className="font-display text-2xl">{jobEdit?.name}</DialogTitle>
              <DialogDescription>{jobEdit?.address}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 mt-5">
              <Field label="Install date" hint="blank = not set">
                <div className="flex gap-2">
                  <input data-testid="input-install-date" type="date" className={fieldCls} value={jobForm.installDate} onChange={(e) => setJobForm((f) => ({ ...f, installDate: e.target.value }))} />
                  {jobForm.installDate && (
                    <button type="button" onClick={() => setJobForm((f) => ({ ...f, installDate: '' }))} className="h-12 px-3 rounded-lg border border-border text-sm">
                      Clear
                    </button>
                  )}
                </div>
              </Field>
              <Field label="Crew">
                <select data-testid="select-crew" className={fieldCls} value={jobForm.crew} onChange={(e) => setJobForm((f) => ({ ...f, crew: e.target.value as JobInputCrew }))}>
                  {CREWS.map((c) => <option key={c} value={c}>{c || 'Not assigned'}</option>)}
                </select>
              </Field>
              <Field label="Status">
                <select data-testid="select-status" className={fieldCls} value={jobForm.status} onChange={(e) => setJobForm((f) => ({ ...f, status: e.target.value as JobStatus }))}>
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </Field>
            </div>
            {jobError && (
              <p role="alert" className="mt-4 rounded-lg bg-destructive/15 border border-destructive/40 text-sm px-3 py-2">{jobError}</p>
            )}
            <DialogFooter className="mt-6 gap-2">
              <button type="button" onClick={() => setJobEdit(null)} className="h-12 px-5 rounded-lg border border-border font-semibold">Cancel</button>
              <button type="submit" data-testid="button-save-job" disabled={updateJob.isPending} className="h-12 px-6 rounded-lg bg-primary text-primary-foreground font-bold disabled:opacity-60">
                {updateJob.isPending ? 'Saving…' : 'Save job'}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Stat({ icon, label, value, id, hero }: { icon: ReactNode; label: string; value: string; id: string; hero?: boolean }) {
  return (
    <div
      className={`rise rounded-2xl border p-4 sm:p-5 ${hero ? 'order-last lg:order-none col-span-2 lg:col-span-1 border-primary/50 bg-primary/10' : 'border-border bg-card'}`}
      data-testid={`stat-${id}`}
    >
      <div className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wider ${hero ? 'text-primary' : 'text-muted-foreground'} [&_svg]:h-4 [&_svg]:w-4`}>
        {icon} {label}
      </div>
      <div className="font-display text-3xl sm:text-4xl font-bold mt-2 tabular-nums">{value}</div>
    </div>
  );
}

function LeadCard({ lead, onOpen }: { lead: Lead; onOpen: () => void }) {
  return (
    <div
      className={`relative w-full text-left rounded-xl bg-card border p-4 transition hover:-translate-y-0.5 hover:border-input ${
        lead.followUp ? 'border-destructive/60' : 'border-border'
      }`}
      style={{ boxShadow: `inset 3px 0 0 ${STAGE_TINT[lead.stage]}` }}
    >
      <button
        type="button"
        onClick={onOpen}
        data-testid={`card-lead-${lead.id}`}
        aria-label={`Edit lead ${lead.name}, ${lead.stage}${lead.followUp ? ', needs follow up' : ''}`}
        className="absolute inset-0 cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div className="flex items-start gap-2">
        <h4 className="font-display text-lg font-bold leading-tight flex-1">{lead.name}</h4>
        {lead.followUp && (
          <span className="shrink-0 rounded-md bg-destructive text-destructive-foreground text-xs font-bold px-2 py-0.5" data-testid={`status-followup-${lead.id}`}>
            Follow up!
          </span>
        )}
      </div>
      <div className="mt-2 space-y-1 text-sm text-muted-foreground">
        <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 shrink-0" /> <span className="text-foreground/90">{lead.phone}</span></p>
        <p className="flex items-start gap-2"><MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5" /> <span>{lead.address}</span></p>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
        <span className="rounded-md bg-secondary px-2 py-1 font-medium">{lead.jobType}</span>
        <span className="rounded-md bg-secondary px-2 py-1 font-medium">{lead.windows} windows</span>
        <span className="rounded-md bg-secondary px-2 py-1 font-medium">{lead.source}</span>
      </div>
      <div className="mt-3 pt-3 border-t border-border/70 flex flex-wrap items-center justify-between gap-2">
        <span className="font-display text-xl font-bold text-primary tabular-nums">{money(lead.estimatedValue)}</span>
        <span className="flex items-center gap-1 font-mono text-xs text-muted-foreground">
          <Clock className="h-3.5 w-3.5" /> {lead.daysSinceCreated}d old
        </span>
        <LeadReminder lead={lead} />
      </div>
    </div>
  );
}

function JobCard({ job, onEdit, onStatus, busy }: { job: Job; onEdit: () => void; onStatus: (s: JobStatus) => void; busy: boolean }) {
  const idx = STATUSES.indexOf(job.status);
  const date = job.installDate
    ? new Date(job.installDate + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
    : null;
  return (
    <article className={`rise rounded-2xl border border-border bg-card p-5 transition ${busy ? 'opacity-60' : ''}`} data-testid={`card-job-${job.id}`}>
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-display text-xl font-bold leading-tight">{job.name}</h3>
          <p className="text-sm text-muted-foreground flex items-start gap-1.5 mt-1"><MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0" />{job.address}</p>
        </div>
        <span className="font-display text-2xl font-bold text-primary tabular-nums">{money(job.value)}</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <div className={`rounded-lg px-3 py-2 ${date ? 'bg-secondary' : 'border border-dashed border-border text-muted-foreground'}`}>
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground flex items-center gap-1"><CalendarDays className="h-3 w-3" />Install</div>
          <div className="font-semibold">{date ?? 'Not scheduled'}</div>
        </div>
        <div className={`rounded-lg px-3 py-2 ${job.crew ? 'bg-secondary' : 'border border-dashed border-border text-muted-foreground'}`}>
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground flex items-center gap-1"><Users className="h-3 w-3" />Crew</div>
          <div className="font-semibold">{job.crew || 'Not assigned'}</div>
        </div>
      </div>
      <p className="text-xs text-muted-foreground mt-2">{job.jobType} · {job.windows} windows</p>

      <ol className="mt-4 grid grid-cols-5 gap-1" aria-label="Job status">
        {STATUSES.map((s, i) => {
          const done = i < idx;
          const cur = i === idx;
          return (
            <li key={s}>
              <button
                type="button"
                disabled={busy || cur}
                onClick={() => onStatus(s)}
                aria-current={cur ? 'step' : undefined}
                aria-label={`Set status to ${s}`}
                data-testid={`button-status-${job.id}-${s}`}
                className="w-full group flex flex-col items-center gap-1.5 py-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className={`h-2 w-full rounded-full transition-colors ${cur ? 'bg-primary' : done ? 'bg-primary/45' : 'bg-secondary group-hover:bg-input'}`} />
                <span className={`text-[11px] leading-tight text-center ${cur ? 'text-foreground font-bold' : 'text-muted-foreground'}`}>
                  {done && <Check className="inline h-3 w-3 mr-0.5" />}{s}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <button
        type="button"
        onClick={onEdit}
        data-testid={`button-edit-job-${job.id}`}
        className="mt-4 w-full h-11 rounded-lg border border-border font-semibold text-sm hover:border-primary hover:text-primary transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Edit date, crew &amp; status
      </button>
    </article>
  );
}

function LoadingState() {
  return (
    <div aria-busy="true" aria-label="Loading tracker" className="space-y-8">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-24 rounded-2xl bg-card animate-pulse" />
        ))}
      </div>
      <div className="flex gap-4 overflow-hidden">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="w-[300px] shrink-0 space-y-3">
            <div className="h-6 w-32 rounded bg-card animate-pulse" />
            <div className="h-44 rounded-xl bg-card animate-pulse" />
            <div className="h-44 rounded-xl bg-card animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}
