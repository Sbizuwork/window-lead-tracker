import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { GetTrackerResponse, type Tracker } from "@workspace/api-zod";
import { dayNumber, localDay, seedLeads, type StoredLead } from "./window-tracker-seed";

const dataDirectory = resolve(".data");
const dataFile = join(dataDirectory, "window-tracker.json");

export function saveLeads(leads: StoredLead[]): void {
  mkdirSync(dataDirectory, { recursive: true });
  const pending = `${dataFile}.tmp`;
  writeFileSync(pending, JSON.stringify(leads, null, 2), { mode: 0o600 });
  renameSync(pending, dataFile);
}

export function loadLeads(today: string): StoredLead[] {
  try {
    return JSON.parse(readFileSync(dataFile, "utf8")) as StoredLead[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    const leads = seedLeads(today);
    saveLeads(leads);
    return leads;
  }
}

export function trackerView(records: StoredLead[], today = localDay()): Tracker {
  const todayNumber = dayNumber(today);
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  const monday = todayNumber - (weekday + 6) % 7;
  const leads = records.map(({ job: _job, wonOn: _wonOn, ...lead }) => {
    const daysSinceCreated = Math.max(0, todayNumber - dayNumber(lead.createdAt));
    return { ...lead, daysSinceCreated, followUp: lead.stage === "New Lead" && daysSinceCreated > 2 };
  });
  const jobs = records.flatMap(({ job, id, name, address, windows, jobType, estimatedValue }) => job ? [
    { ...job, id, leadId: id, name, address, windows, jobType, value: estimatedValue },
  ] : []);
  const sum = (items: StoredLead[]) =>
    items.reduce((total, lead) => total + Math.round(lead.estimatedValue * 100), 0) / 100;
  return GetTrackerResponse.parse({
    leads,
    jobs,
    stats: {
      newLeadsThisWeek: records.filter((lead) => {
        const created = dayNumber(lead.createdAt);
        return created >= monday && created <= todayNumber;
      }).length,
      estimatesScheduled: leads.filter((lead) => lead.stage === "Estimate Scheduled").length,
      jobsInProgress: jobs.filter((job) => job.status === "In Progress").length,
      pipelineValue: sum(records.filter((lead) => lead.stage !== "Won" && lead.stage !== "Lost")),
      wonThisMonth: sum(records.filter((lead) => lead.stage === "Won" && lead.wonOn?.startsWith(today.slice(0, 7)))),
    },
  });
}
