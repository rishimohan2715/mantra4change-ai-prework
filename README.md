# Mantra4Change PBL Program Intelligence & Grant Reporting Assistant

A responsive React application for reviewing Project-Based Learning implementation data and assembling grant reporting sections from traceable, computed facts.

## Run locally

```bash
npm install
npm run dev
```

Open the Vite URL shown in the terminal. Create a production build with:

```bash
npm run build
npm run preview
npm test
npm run lint
```

## Deploy to Vercel

This is a static Vite frontend. Import the GitHub repository into Vercel and keep the detected Vite settings (`npm run build` with `dist` as the output directory). These settings are also recorded in `vercel.json`. The app reads its CSV and image assets from `public/`, so no environment variables or backend service are required for the demo.

For a local production preview, run `npm run build` and then `npm run preview`.

## Features

- Reporting-month, district, block, grade, and subject filters
- Participating-school, evidence, enrollment, attendance, and risk KPIs
- Month-over-month participation and attendance movement
- District and block performance rankings
- Deterministic monthly review summary and copy-ready export
- Grant and reporting-month selection
- Finance, outcome, milestone, evidence, and media views
- Report preview generated only from selected structured facts
- Graceful deterministic fallback; no AI is required for dashboard or report facts

## Data model

The PBL CSV exports are normalized into `PblResponse` records in `src/dataLoader.ts`. Fields include month, school, district, block, PBL participation, evidence submission, grade/class, subject, enrollment, attendance, and source risk status.

Grant CSVs are normalized into:

- `GrantFinance`: budget line, monthly utilization, cumulative utilization, and finance note
- `GrantPerformance`: completion, evidence, attendance, status, milestones, and report draft
- `EvidenceRecord`: indexed image/media record, caption, district, and relative path

The browser loads static CSV files from `public/data` and evidence assets from `public/images`.

## KPI calculations

- Participation rate = participating schools / schools in scope × 100
- Evidence rate = schools with evidence / schools in scope × 100
- Attendance rate = summed attendance / summed enrollment × 100
- Month-over-month movement = current percentage minus prior-month percentage

District and block rankings use attendance rate for the active filter selection. Every displayed risk is calculated using the following code thresholds:

- On Track: at least 75%
- Behind: at least 60% and below 75%
- At Risk: at least 35% and below 60%
- Critical: below 35%

## AI and traceability

The app is deterministic by default. Grant narrative text is assembled from structured performance facts and finance/evidence selections. Source facts remain visible beside the narrative. If AI is added later, it should receive only structured facts—not raw CSV rows—and must preserve the deterministic fallback.

## Assumptions

- Grade and subject filters apply to the normalized source fields in each reporting month.
- The source-derived PBL risk labels are not reused for dashboard decisions; attendance is recalculated for the active selection.
- Synthetic grant data is intentionally represented as assessment evidence, not official grant information.
- Static seed data is sufficient for this prework. Supabase/PostgreSQL, authentication, and server-side CSV ingestion are documented production extensions rather than required submission features.

## Production-readiness notes

- Move CSV ingestion to a versioned import pipeline with schema validation.
- Store normalized PBL, geography, finance, milestone, and evidence records in PostgreSQL.
- Add server-side filtering and aggregation for datasets much larger than the synthetic 2,300-row monthly files.
- Add role-based access, audit logs, environment-based configuration, and AI output provenance.
- Add scheduled data freshness checks and automated reconciliation against source totals.

## Source package

All data and evidence assets are synthetic. The original assignment package is available as `assignment.zip`; the extracted CSV and image assets are under `public/data` and `public/images` for browser use.
