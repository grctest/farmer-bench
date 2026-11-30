# Stage 6 — Grain-only smoke damage (smoke-and-bees farmer)

**Purpose.** Does `recordBinEntry` record `smoke_damaged` on grain only, with no honey equivalent?

## What works / is verified

`recordBinEntry` (`engine/bin-entry.ts:270-390`) applies `grade: 'smoke_damaged'` on a dust-hazard bin-entry loss (`:338-353`) to inventory/grain lots. Honey smoke harm is a **separate, live** path: `smokeTaintPct → processing/B/C` via `honeyGrade` (`apiary-quality.ts:141-158`), with `smoke_damaged: 0.35` appearing as a grade discount in `grade-discounts.ts` for inventory valuation. `source-verified`.

## What is broken / missing

**OPEN F40-04 (LOW, documentation-only) — no honey-equivalent `smoke_damaged` bin grade.** There is no `smoke_damaged` grade applied to honey lots through bin entry; honey taint is tracked as a percent on `ApiaryState` and expressed via honey grades A/B/C/processing. This is not a mechanic gap (the honey path is live) but a terminology/consistency issue: an agent reading grain `smoke_damaged` entries may expect the same label on honey. `source-verified`.

## How to fix

Documentation only: state explicitly in `lat.md/livestock.md#Apiary#Winter ration and honey storage` and `lat.md/compliance-trade.md#Food safety` that `smoke_damaged` is a grain-bin grade while honey uses `smokeTaintPct → processing` grading. Do not add a duplicate honey grade authority.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: `smoke_damaged` grain-only; honey taint is separate live path. Governing symbols re-verified in `src/`: `driftExposureForPlacement`, `DROUGHT_DEARTH_SEVERITY`, `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`. Leading caveat: [Medium] `get_apiary_quality` still omits `smokeTaintPct` and honey uses a separate grade label from grain.
