import type { Job } from '@workspace/api-client-react';
import { CalendarDays } from 'lucide-react';

const money = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);

// installDate is stored as YYYY-MM-DD; parse at midday so the weekday
// does not shift with the viewer's timezone.
const fmtDate = (d: string) =>
  new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

function ScheduleRow({ job }: { job: Job }) {
  return (
    <li className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-3">
      <span className="font-display font-bold min-w-28">{job.installDate ? fmtDate(job.installDate) : 'No date set'}</span>
      <span className="font-semibold">{job.name}</span>
      <span className="text-sm text-muted-foreground">
        {job.jobType} · {job.windows} windows{job.crew ? ` · ${job.crew}` : ''}
      </span>
      <span className="ml-auto text-sm font-semibold">{money(job.value)}</span>
      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{job.status}</span>
    </li>
  );
}

// Installs in date order, so whoever runs the board can see the next
// few jobs at a glance. Jobs without a date sit at the bottom instead
// of disappearing - they still need scheduling.
export function ScheduleView({ jobs }: { jobs: Job[] }) {
  const dated = jobs.filter((j) => j.installDate).sort((a, b) => a.installDate.localeCompare(b.installDate));
  const undated = jobs.filter((j) => !j.installDate);

  return (
    <section aria-labelledby="schedule-h">
      <h2 id="schedule-h" className="font-display text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2">
        <CalendarDays className="h-7 w-7" /> Schedule
      </h2>
      <p className="text-sm text-muted-foreground mb-4">
        {dated.length} dated installs · {undated.length} still need a date
      </p>
      {jobs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center">
          <CalendarDays className="h-9 w-9 mx-auto text-muted-foreground" />
          <p className="font-display text-xl font-bold mt-2">Nothing on the schedule yet</p>
          <p className="text-sm text-muted-foreground">When a job gets an install date, it shows up here.</p>
        </div>
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {dated.map((j) => (
            <ScheduleRow key={j.id} job={j} />
          ))}
          {undated.map((j) => (
            <ScheduleRow key={j.id} job={j} />
          ))}
        </ul>
      )}
    </section>
  );
}
