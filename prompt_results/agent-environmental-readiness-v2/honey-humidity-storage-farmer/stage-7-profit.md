# Stage 7 — Profit (honey-humidity-storage farmer)

**Purpose.** Does a fixed-seed 365-day year reward good storage and punish humid/crystallized honey, or is storage cosmetic?

## What works

A paired priced counterfactual is committed: `lotLens('honey-humidity-storage-farmer','honey lot grade',{100000,A},{35000,processing},['dry-store','humid-store'])` (`lifecycle-drivers-environmental.ts:907-913`). `committed-artifact`. Storage is not cosmetic: grade multipliers change realized cash, and carryover storage cost is posted (`registry-livestock-bees-storage.ts:80-113`). Baseline seeds 1–3 in `docs/reference/scripted-year-baseline.json` are `profitable:false` — a benchmark-wide property, not evidence that storage is inert.

## What is broken / missing

No new profit finding. The lens is a priced proxy over a honey lot seam; it does not drive the careful/control arms through the weather→storage→grade loop. F35-02 means a careless caller can still broadcast one climate across all colonies.

## How to fix

After F35-02 lands, drive the counterfactual through `manage_bees action=storage` with per-colony humid vs dry/cool conditions and publish the NAV/grade delta from the actual grade settlement.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: Committed `dry-store` vs `humid-store` lens exists (priced proxy). Governing symbols re-verified in `src/`: `colonyWaterHaulCostCents`, `DROUGHT_DEARTH_SEVERITY`, `driftExposureForPlacement`. Leading caveat: [Medium] the food-safety read still uses stale moisture/purity field names and storage broadcasts one climate to all colonies.
