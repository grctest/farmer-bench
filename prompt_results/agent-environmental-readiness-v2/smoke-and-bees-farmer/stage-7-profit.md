# Stage 7 — Profit (smoke-and-bees farmer)

**Purpose.** Does a fixed-seed 365-day year reward avoiding smoke and punish ignoring it, or is smoke entirely inert for bees?

## What works

A paired priced counterfactual is committed: `lotLens('smoke-and-bees-farmer','honey lot grade',{100000 A}/{28000 processing},['smoke-clear','smoke-tainted'])` (`lifecycle-drivers-environmental.ts:866-873`). `committed-artifact`. Smoke is not inert: it curtails flight/nectar, taints honey into lower price multipliers (1/0.9/0.72/0.4), debits colony health and restricts work windows. Baseline seeds 1–3 are `profitable:false` in `docs/reference/scripted-year-baseline.json` (benchmark-wide property).

## What is broken / missing

No new profit finding. The lens is a priced proxy over a honey lot seam; F40-02/F40-03 mean the agent's tools under-report the taint/grade it is being scored on.

## How to fix

After F40-02/F40-03 land, drive the careful/control arms through actual smoke days plus clean/cool storage and publish NAV/grade deltas from the real settlement.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: Committed `smoke-clear` vs `smoke-tainted` lens exists (priced proxy). Governing symbols re-verified in `src/`: `driftExposureForPlacement`, `DROUGHT_DEARTH_SEVERITY`, `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`. Leading caveat: [Medium] `get_apiary_quality` still omits `smokeTaintPct` and honey uses a separate grade label from grain.
