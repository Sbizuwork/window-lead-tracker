# WindowWorks — Lead & Job Tracker

WindowWorks is a lightweight lead and job tracking system built for window replacement contractors — follow a homeowner from first inquiry to paid install without a spreadsheet.

## Walkthrough: inquiry to install

1. On the pipeline board, look for **Follow up!** on a new lead older than two days. That is the inquiry to handle first.
2. Choose **Remind** to review a draft text or email. In the demo, stop before sending; the records are fictional.
3. Move a sample lead to **Won**, then open **Jobs** to see the install record the app creates. Add a date and find it on **Schedule**.

The prototype ships with 12 fictional leads and 4 jobs. There is no public shared demo; for a hosted version, use isolated demo data rather than sharing one editable database.

## What it does

- **Pipeline board** with six stages: New Lead, Contacted, Estimate Scheduled, Estimate Sent, Won, and Lost.
- **Lead cards** show job type, window count, estimated value, source, and age, so the most important details are visible at a glance.
- **Automatic "Follow up!" flags** on new leads older than 2 days, so no inquiry sits untouched for too long.
- **Text and email follow-up reminders:** use **Remind** on a lead card to open a prefilled text or email in your messaging or mail app. You review and send it yourself; nothing is sent automatically.
- **Add/edit lead form** for capturing a new inquiry or updating an existing lead's details and stage.
- **Won leads become jobs:** moving a lead to Won creates an install job.
- **Jobs** track install date, crew, and status (Scheduled, In Progress, Completed, Invoiced, Paid).
- **Schedule view** lists install jobs in date order, next install first, with undated jobs grouped at the bottom so they still get scheduled.
- **Crew schedule** under the schedule lists each crew's installs in date order, with jobs that have no crew yet grouped under Unassigned so they still get booked.
- **Dashboard totals**, including open pipeline value and won this month.
- **Data persists server-side**, so changes survive a reload.
- **One-click reset of the demo data** from the UI restores the original sample records.

## Demo data

The app ships with fictional sample data (12 Twin Cities leads, 4 jobs) for demonstration. The sample data is resettable from the UI, so you can explore the pipeline and jobs, then restore the original demo records at any time.

## Run in your own Replit workspace

1. Import the [GitHub repository](https://github.com/Sbizuwork/window-lead-tracker) through [Replit Import](https://replit.com/import) into a workspace you control.
2. Press **Run**.
3. The app serves the dashboard on the preview port — use the preview pane to open it.

## Roadmap

- Estimate PDF generator
