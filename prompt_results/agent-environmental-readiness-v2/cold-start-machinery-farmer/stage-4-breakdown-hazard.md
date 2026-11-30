# Stage 4 — Breakdown hazard (cold-start farmer)

Verdict: **Partial** — real breakdowns, but tankless implements are excluded (`F-03`).

## What works

- **[S]** `machinery.ts#breakdownHazard:266` and `#rollBreakdown` price failures with downtime/parts and repair; `createMachinerySystem` adds `coldRisk` to the Night roll (`machinery-system.ts:318-321,384-392`) and records `coldStartRiskPct`.
- **[S]** `scheduler/machine-capability.ts:233-243` returns `COLD_START_REFUSED` before work starts, so a summer-diesel machine cannot silently operate through a freeze.

## What is broken / missing for an AI agent

- **[S]** `F-03`: `coldRisk` is computed only when `fuelTankL > 0` (`machinery-system.ts:318-321`). Implements without a tank rely on `applyMachineColdExposure` (`:1688-1746`, eligibility `winterExposureEligible` at `:1712-1713`), so a sprayer carrying water in the boom never rolls the 0.25 water-freeze failure even though `sprayerWaterFreezeRisk` exists.

## Fix

Add the water-freeze risk to the Night roll for `winterExposureEligible` implements without a fuel tank, with a single dedupe key so the two sources cannot double-charge.

## Evidence

[S] `src/farmbench/engine/machinery.ts:266,1322-1323`, `src/farmbench/engine/machinery-system.ts:318-321,384-392,1688-1746`, `src/farmbench/engine/scheduler/machine-capability.ts:233-243`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Partial (`F-03`)** against current source: stage 'Breakdown hazard'. Governing symbols re-verified in `src/`: `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`. Leading caveat: [High] the profit lens is a 1-day condition proxy and cold risk still excludes machines without a fuel tank.
