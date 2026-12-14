import type { Job } from '@workspace/api-client-react';
import { CalendarDays, HardHat } from 'lucide-react';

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

const byDate = (a: Job, b: Job) => a.installDate.localeCompare(b.installDate);

// The same installs grouped by crew, so each crew can see its own run
// of work in date order. Jobs with no crew yet sit under Unassigned -
// they still need someone booked, so they should not drop off the list.
function CrewSchedule({ jobs }: { jobs: Job[] }) {
  const groups = new Map<string, Job[]>();
  for (const job of jobs) {
    const crew = job.crew ? job.crew : 'Unassigned';
    groups.set(crew, [...(groups.get(crew) ?? []), job]);
  }
  const crews = [...groups.keys()].sort((a, b) =>
    a === 'Unassigned' ? 1 : b === 'Unassigned' ? -1 : a.localeCompare(b),
  );

  return (
    <div className="mt-8">
      <h3 className="font-display text-xl font-bold tracking-tight flex items-center gap-2">
        <HardHat className="h-6 w-6" /> By crew
      </h3>
      <p className="text-sm text-muted-foreground mb-4">Each crew's installs in date order.</p>
      <div className="grid gap-4 md:grid-cols-2">
        {crews.map((crew) => {
          const crewJobs = groups.get(crew) ?? [];
          const dated = crewJobs.filter((j) => j.installDate).sort(byDate);
          const undated = crewJobs.filter((j) => !j.installDate);
          return (
            <div key={crew} className="rounded-2xl border border-border bg-card">
              <p className="px-4 pt-3 pb-1 font-semibold">
                {crew} <span className="text-sm font-normal text-muted-foreground">· {crewJobs.length} job{crewJobs.length === 1 ? '' : 's'}</span>
              </p>
              <ul className="divide-y divide-border">
                {dated.map((j) => (
                  <ScheduleRow key={j.id} job={j} />
                ))}
                {undated.map((j) => (
                  <ScheduleRow key={j.id} job={j} />
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Installs in date order, so whoever runs the board can see the next
// few jobs at a glance. Jobs without a date sit at the bottom instead
// of disappearing - they still need scheduling.
export function ScheduleView({ jobs }: { jobs: Job[] }) {
  const dated = jobs.filter((j) => j.installDate).sort(byDate);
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
        <>
            <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
              {dated.map((j) => (
                <ScheduleRow key={j.id} job={j} />
              ))}
              {undated.map((j) => (
                <ScheduleRow key={j.id} job={j} />
              ))}
            </ul>
            <CrewSchedule jobs={jobs} />
          </>
      )}
    </section>
  );
}
