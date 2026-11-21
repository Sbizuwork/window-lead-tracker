import { randomUUID } from "node:crypto";
import { Router, type IRouter } from "express";
import { CreateLeadBody, UpdateLeadParams, UpdateLeadBody, UpdateJobParams, UpdateJobBody, type LeadInput } from "@workspace/api-zod";
import { localDay, seedLeads, type StoredLead } from "../lib/window-tracker-seed";
import { loadLeads, saveLeads, trackerView } from "../lib/window-tracker-store";

const router: IRouter = Router();
router.use("/window-tracker", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

function cleanLead<T extends LeadInput>(lead: T): T {
  const { name, phone, email, address, notes, estimatedValue } = lead;
  return {
    ...lead, name: name.trim(), phone: phone.trim(), email: email.trim(),
    address: address.trim(), notes: notes.trim(), estimatedValue: Math.round(estimatedValue * 100) / 100,
  };
}

function leadError({ name, phone, address, email }: LeadInput): string | undefined {
  if (!name || !phone || !address) return "Enter a name, phone number, and address.";
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter a valid email address.";
  return undefined;
}

router.get("/window-tracker", (_req, res) => {
  const today = localDay();
  res.json(trackerView(loadLeads(today), today));
});

router.post("/window-tracker/leads", (req, res) => {
  const input = CreateLeadBody.safeParse(req.body);
  if (!input.success) { res.status(400).json({ error: "Check the lead fields and try again." }); return; }
  const lead = cleanLead(input.data);
  const error = leadError(lead);
  if (error) { res.status(400).json({ error }); return; }
  const today = localDay();
  const records: StoredLead[] = [
    { ...lead, id: randomUUID(), createdAt: today, stage: "New Lead" },
    ...loadLeads(today),
  ];
  saveLeads(records);
  res.json(trackerView(records, today));
});

router.put("/window-tracker/leads/:id", (req, res) => {
  const params = UpdateLeadParams.safeParse(req.params);
  const input = UpdateLeadBody.safeParse(req.body);
  if (!params.success || !input.success) { res.status(400).json({ error: "Check the lead fields and try again." }); return; }
  const lead = cleanLead(input.data);
  const error = leadError(lead);
  if (error) { res.status(400).json({ error }); return; }
  const today = localDay();
  const records = loadLeads(today);
  const index = records.findIndex(({ id }) => id === params.data.id);
  const existing = records[index];
  if (!existing) { res.status(404).json({ error: "Lead not found. Refresh the board and try again." }); return; }
  records[index] = {
    ...lead, id: existing.id, createdAt: existing.createdAt,
    ...(lead.stage === "Won" ? {
      wonOn: existing.wonOn ?? today,
      job: existing.job ?? { status: "Scheduled", crew: "", installDate: "" },
    } : {}),
  };
  saveLeads(records);
  res.json(trackerView(records, today));
});

router.put("/window-tracker/jobs/:id", (req, res) => {
  const params = UpdateJobParams.safeParse(req.params);
  const input = UpdateJobBody.safeParse(req.body);
  if (!params.success || !input.success) { res.status(400).json({ error: "Check the job fields and try again." }); return; }
  const date = input.data.installDate;
  if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)) {
    res.status(400).json({ error: "Enter a valid installation date." }); return;
  }
  const today = localDay();
  const records = loadLeads(today);
  const lead = records.find(({ id, job }) => job && id === params.data.id);
  if (!lead) { res.status(404).json({ error: "Job not found. Refresh the board and try again." }); return; }
  lead.job = input.data;
  saveLeads(records);
  res.json(trackerView(records, today));
});

router.post("/window-tracker/reset", (_req, res) => {
  const today = localDay();
  const records = seedLeads(today);
  saveLeads(records);
  res.json(trackerView(records, today));
});

export default router;
