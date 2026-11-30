# Stage 1 — Orientation

**Verdict: Partial — the write tool previews grade, but the storage observation has no produce row.**

## Design intent

`lat.md/crops.md#Crop quality and rotation memory` covers perishable quality and clamps; `lat.md/crops.md#Yield and harvest` covers the harvest quality overlay; `lat.md/weather.md#Daily weather` supplies holding temperature.

## What works

- [source-verified] `harvestQualityOverlay` stamps produce lots with `handlingClass: 'produce'`, `holdingTempC`, `holdingRhPct` from the catalog safe-range midpoints (`crop-quality.ts:932-958`).
- [source-verified] `hold_produce` records physical readings and returns `safeTemperatureC`, `safeRelativeHumidityPct`, `holdingWindowHours`, `projectedLossPct` and `projectedGrade` (`tools/registry/storage.ts:2175-2265`).

## What is broken or missing for the agent

- [source-verified] The consolidated storage slice publishes `elapsedHoldingDays`/`holdingWindowDays` for *root* lots only; produce lots fall into the `grainReadout` branch with `moisturePct: null` (`observe-views-slices.ts:145-196`), so a read cannot show holding hours, clamp condition or projected grade before a sale decision (R-01).
- [source-verified] `observe.ts:431` publishes `frostProtected` from `clampCondition`, which is a root-lot concept, not a produce cool-chain flag (R-03).

## How to fix

- Add a produce branch to `observe-views-slices.ts` publishing `holdingHours`, `holdingTempC`, `holdingRhPct`, `profileSafeRange` and a `produceHoldingLoss`-derived projected grade with `enablingTool: 'hold_produce'` (R-01).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Lot readout exists but the consolidated observation lacks a produce row/projected grade (Medium). Open lens-level caveats: Medium Consolidated observation has no produce row/projected grade (see findings-and-fixes.md).
