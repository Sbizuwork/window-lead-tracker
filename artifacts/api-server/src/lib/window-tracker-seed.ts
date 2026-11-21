import type { JobInput, LeadInput, LeadStage } from "@workspace/api-zod";

export type StoredLead = LeadInput & {
  id: string;
  stage: LeadStage;
  createdAt: string;
  wonOn?: string;
  job?: JobInput;
};

const dayMs = 86_400_000;
const twinCitiesDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Chicago",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export const localDay = () => twinCitiesDate.format();
export const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / dayMs;
const offsetDate = (day: string, offset: number) =>
  new Date((dayNumber(day) + offset) * dayMs).toISOString().slice(0, 10);

type SeedRow = [
  name: string, phoneArea: string, address: string, jobType: LeadInput["jobType"],
  windows: number, value: number, source: LeadInput["source"], age: number,
  stage: LeadStage, notes: string, status?: JobInput["status"],
  installOffset?: number, crew?: JobInput["crew"],
];

const rows: SeedRow[] = [
  ["Anna Larson", "612", "4821 Bryant Ave S, Minneapolis", "Full replacement", 14, 22400, "Google", 5, "New Lead", "Drafts upstairs. Call after 4 p.m."],
  ["Marcus Reed", "651", "1718 Laurel Ave, St. Paul", "Repair", 4, 4000, "Facebook", 3, "New Lead", "Fogging between panes in the sunroom."],
  ["Priya Shah", "952", "5812 Halifax Ave S, Edina", "Partial replacement", 6, 9600, "Website", 0, "New Lead", "Interested in black exterior frames."],
  ["Daniel Kim", "952", "8905 Queen Ave S, Bloomington", "Storm damage", 5, 8250, "Referral", 2, "Contacted", "Asked for photos before an in-person visit."],
  ["Megan Olson", "763", "3720 Vicksburg Ln N, Plymouth", "Full replacement", 18, 28600, "Door knock", 7, "Contacted", "Comparing fiberglass and vinyl options."],
  ["Luis Torres", "763", "9568 Fernbrook Ln N, Maple Grove", "New construction", 24, 38000, "Referral", 6, "Estimate Scheduled", "Builder will meet us onsite with the plans."],
  ["Nora Jensen", "651", "4132 Cedar Grove Pkwy, Eagan", "Partial replacement", 9, 14800, "Google", 12, "Estimate Sent", "Sent a line-item quote with two glass packages."],
  ["Caleb Brooks", "651", "7814 Afton Rd, Woodbury", "Full replacement", 13, 23900, "Website", 16, "Won", "Final measurements approved.", "Scheduled", 5, "Crew A"],
  ["Emily Nguyen", "612", "3328 39th Ave S, Minneapolis", "Storm damage", 8, 12750, "Facebook", 20, "Won", "Materials delivered; side entry clear.", "In Progress", -1, "Crew B"],
  ["Isaac Bennett", "651", "963 Scheffer Ave, St. Paul", "Full replacement", 17, 31200, "Referral", 25, "Won", "Final walkthrough complete.", "Completed", -4, "Crew A"],
  ["Sofia Ramirez", "763", "4182 Reservoir Blvd, Columbia Heights", "Partial replacement", 7, 10900, "Google", 28, "Won", "Invoice sent after final inspection.", "Invoiced", -8, "Crew B"],
  ["Wesley Carter", "952", "6632 Xerxes Ave S, Richfield", "Repair", 5, 4800, "Door knock", 18, "Lost", "Chose to postpone the project until spring."],
];

export function seedLeads(today: string): StoredLead[] {
  return rows.map(([name, area, address, jobType, windows, estimatedValue, source, age, stage, notes, status, installOffset, crew], index) => {
    const lead: StoredLead = {
      id: `demo-${index + 1}`,
      name, phone: `(${area}) 555-01${String(24 + index).padStart(2, "0")}`,
      email: `${name.toLowerCase().replace(" ", ".")}@example.com`,
      address, jobType, windows, estimatedValue, source, notes, stage,
      createdAt: offsetDate(today, -age),
    };
    if (status && installOffset !== undefined && crew) {
      lead.wonOn = offsetDate(today, -Math.min(index - 6, Number(today.slice(-2)) - 1));
      lead.job = { status, installDate: offsetDate(today, installOffset), crew };
    }
    return lead;
  });
}
