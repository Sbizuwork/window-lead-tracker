# window-lead-tracker

WindowWorks is a sales and installation tracker for the fictional NorthStar Windows demo company.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- Run the managed `artifacts/window-lead-tracker: web` workflow to open the UI in Preview.
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- Storage: server-side JSON, no database or external service required
- Validation: Zod (`zod/v4`)
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/window-lead-tracker` is the single-page frontend.
- `/api/window-tracker` is served by the shared API. The contract is `lib/api-spec/openapi.yaml`.
- The API writes `artifacts/api-server/.data/window-tracker.json` during Preview; this demo data is not tracked in source control.

## Architecture decisions

- Keep edits in the server-side JSON file so the preview persists across reloads without a paid service.
- Use Twin Cities calendar dates for lead age, Monday-start weeks, and closed-won month totals.

## Product

- Add or edit leads, move them through the sales pipeline, and schedule and update jobs from won leads.
- Reset demo data replaces the shared preview records with fresh seed data.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
