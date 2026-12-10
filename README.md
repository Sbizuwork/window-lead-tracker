# WindowWorks — Lead & Job Tracker

WindowWorks is a lightweight lead and job tracking system built for window replacement contractors — follow a homeowner from first inquiry to paid install without a spreadsheet.

## What it does

- **Pipeline board** with six stages: New Lead, Contacted, Estimate Scheduled, Estimate Sent, Won, and Lost.
- **Lead cards** show job type, window count, estimated value, source, and age, so the most important details are visible at a glance.
- **Automatic "Follow up!" flags** on new leads older than 2 days, so no inquiry sits untouched for too long.
- **Text and email follow-up reminders:** use **Remind** on a lead card to open a prefilled text or email in your messaging or mail app. You review and send it yourself; nothing is sent automatically.
- **Add/edit lead form** for capturing a new inquiry or updating an existing lead's details and stage.
- **Won leads become jobs:** moving a lead to Won creates an install job.
- **Jobs** track install date, crew, and status (Scheduled, In Progress, Completed, Invoiced, Paid).
- **Schedule view** lists install jobs in date order, next install first, with undated jobs grouped at the bottom so they still get scheduled.
- **Dashboard totals**, including open pipeline value and won this month.
- **Data persists server-side**, so changes survive a reload.
- **One-click reset of the demo data** from the UI restores the original sample records.

## Demo data

The app ships with fictional sample data (12 Twin Cities leads, 4 jobs) for demonstration. The sample data is resettable from the UI, so you can explore the pipeline and jobs, then restore the original demo records at any time.

## Running it

1. Open this project in Replit.
2. Press **Run**.
3. The app serves the dashboard on the preview port — use the preview pane to open it.

## Roadmap

- Estimate PDF generator
- Crew schedule view
