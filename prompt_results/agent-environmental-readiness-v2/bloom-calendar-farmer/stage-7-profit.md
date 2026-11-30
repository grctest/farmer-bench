# Stage 7 — Profit (bloom-calendar farmer)

**Purpose.** Does a fixed-seed 365-day year reward aligning hives to bloom windows and punish mowing blooming nectar, or is the calendar inert?

## What works

The paired counterfactual is committed: `cropLens('bloom-calendar-farmer', 'growing crops yield', 165, 75, ['in-bloom-window','missed-bloom'])` in `lifecycle-drivers-environmental.ts:1036` publishes a priced careful/control NAV delta on the fixed seed. `committed-artifact`. The mechanic chain is live: bloom bonus → nectar → honeyKg → harvest capacity → graded cash (`bees.ts:1064-1118,1337-1350`; `registry-apiary-harvest.ts:216-403`), and a cut dearth drains health/population (`bees.ts:1131-1141`). The baseline `docs/reference/scripted-year-baseline.json` seeds 1–3 remain `profitable:false`, which is a benchmark-wide property, not evidence that this lens is inert. `source-verified` + `committed-artifact`.

## What is broken / missing

No new finding. The paired lens is a **priced proxy** (`cropLens` patches a seam value) rather than a season driven end-to-end through bloom placement and mowing; and because F1 makes the cash-crop mow unreachable, the "punish mowing blooming nectar" arm cannot be produced through the public tool alone. These are refinements already captured under F1/F2.

## How to fix

After F1 lands, extend the counterfactual to drive the careful/control arms through `manage_bees place` plus a `mow_bloom` action so the published NAV delta reflects the actual apiary loop rather than a seam patch.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: Committed paired `in-bloom-window` vs `missed-bloom` lens exists. Governing symbols re-verified in `src/`: `DROUGHT_DEARTH_SEVERITY`, `driftExposureForPlacement`, `stageForStandGdd`. Leading caveat: [Medium] mowing a blooming cash crop cannot stamp the nectar blackout and the calendar uses flat 30-day months.
