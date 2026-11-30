# Stage 3 — Fuel burn (storm-outage farmer)

Verdict: **Works.**

## What works

- **[S]** `power-system.ts#advancePowerNight:232-281` decrements `outageDaysRemaining`, computes nightly litres from installed generator capacity and available fuel (`generatorNightFuelLitres`), posts a balanced `utilities`/`cash` ledger entry when fuel is burned, and restores `gridUp` at zero remaining days (`:240-270`).
- **[S]** `generatorUsable:124` requires an automatic-transfer generator with a sound infrastructure asset; the capacity factor is documented in `lat.md/land-water.md#Farm utilities`.
- **[S]** `refuel_generator` is a real state mutation reachable before/during an outage.

## What is broken / missing for an AI agent

- **[S]** `F-05`: when fuel runs out, `litres = 0` is silent — no `OUTAGE_FUEL_EXHAUSTED` notice with an enabling tool, so the agent may not know to refuel until automation stops without explanation.

## Fix

Emit a distinct exhaustion notice with `enablingTool: 'refuel_generator'` in the no-fuel branch.

## Evidence

[S] `src/farmbench/engine/power-system.ts:124,232-281`, `lat.md/land-water.md#Farm utilities`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: stage 'Fuel burn'. Governing symbols re-verified in `src/`: `GENERATOR_REGISTRATION_FUEL_L`, `GENERATOR_REGISTRATION_KW`, `sellAutomationAsset`. Leading caveat: [High] the profit lens is a 1-day power proxy and repeated `report_grid_outage` can silently extend an outage.
