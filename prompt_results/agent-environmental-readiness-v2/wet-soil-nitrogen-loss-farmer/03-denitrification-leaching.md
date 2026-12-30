# Wet-spring denitrification and leaching

## Scope

Saturated conditions actually remove nitrate from the pool.

## Design intent

`lat.md/crops.md#Soil` names `dailyDenitrificationLossKgHa` and `nutrientMassBalance`; `lat.md/environmental-systems.md#Environmental readiness integration` says WFPS, waterlogging and tile drainage settle through `updateSoilWithFlux`; `lat.md/weather.md#Per-field weather and soil settlement` says precipitation and `et0` are divided by four per tick. The lens expects rainfall-driven N loss to rewrite the fertility budget.

## What works

- Both loss paths are implemented and wired: `dailyDenitrificationLossKgHa` (WFPS band 0.50–0.75, Q10 temperature response, 4%/day base) and `nitrateLeachingKgHa` (≤ 15% of leachable nitrate scaled by drainage / 50 mm) run inside `updateSoilWithFlux`.
- `assertNutrientMassBalance` is now called inside `updateSoilWithFlux` (resolved since the matching audit), so a silent pool drain fails closed.
- Quarter-day ticks scale the losses by `hoursScale` and the leaching basis by `50 × max(0.25, hoursScale)` so the 6-hour path matches the daily path (verified by the existing reference-year test).
- Both fluxes are published in the field observation (`nitrogenProcessFlux`, `leachingKgHa`) and through `get_nitrogen_balance` (today's flux plus the season ledger).
- Mass conservation: the runtime year probe confirms the ledger balances: mineralised N + starting pools = ending pools + denitrified + leached.

## What is broken or missing for an AI agent

1. **The anaerobic gate is unreachable from stored water.** `waterFilledPoreSpace(field.soil)` caps at `fieldCapacityMm / (saturation × 1000)`; for the default loam that is 200/400 = 0.50, exactly `DENITRIFICATION_ONSET_WFPS` (0.50), and `dailyDenitrificationLossKgHa` returns 0 at or below onset. Only the same-tick infiltration from `preDrainWaterFilledPoreSpace` can push WFPS above onset. Runtime year probes P3 across six seeds found **denitrification = 0 in five seeds and 0.07 kg/ha in the wettest (seed 3, max WFPS 0.545)**.
2. **Leaching is essentially unreachable.** `nitrateLeachingKgHa` only runs when `drainageMm > 0`, and drainage occurs only when `waterMm + infiltrated > fieldCapacityMm`. Seed 1 (neutral, 967 mm) filled the profile on 3 quarter-day ticks and leaked 2.1 kg/ha for the year (3.9 with tile); seed 3 (1,226 mm) leaked 8.8 (11.3 with tile); seeds 2, 5, 7 and 10 leaked 0.
3. **The live path never passes ponded water.** `updateSoilWithFlux` accepts `pondedWaterMm` and `preDrainWaterFilledPoreSpace(soil, infiltrated, ponded)` uses it, but `agronomy-field-weather.ts#settleFieldWeatherAndSoil` does not pass `pondedWaterMm` (it computes `pondDepthMm` only after the call). Runoff that actually ponds on the field therefore never contributes to the settlement WFPS.
4. **Readout mismatch.** `get_nitrogen_balance` (`observability.ts`) and `projectFieldBlocks` compute "today's" `denitrificationKgHaToday` from `waterFilledPoreSpace(soil)` (stored water), not the pre-drain WFPS the settlement used. Probe P1 shows `denitrificationKgHaToday: 0`; `get_nitrogen_balance` also reports `anaerobicGateOpen: wfps > 0.6`, which is unreachable because stored WFPS ≤ 0.5 on loam. This is finding N04-02.
5. **The leaching readout uses the wrong basis.** `get_nitrogen_balance` and `projectFieldBlocks` pass yesterday's `rainMmLast24h` (no tile) or `effectiveDrainageCoefficientMmPerDay(field.drainage)` (with tile) to `nitrateLeachingKgHa`. With a tile installed that pins the reported daily leaching at 15% of nitrate (~8 kg/ha/day) while the settlement only loses a few kg per year. Probe P2: the day-64 readout said 8.07 kg/ha while the season ledger had 1.20 kg/ha, and probe P6 shows the tile readout after `install_tile` would use the design 12 mm/day rather than actual drainage.
6. **Leaching share is a hard 15% cap** (`Math.min(0.15, drainageMm / basis)`), so even a 50 mm drainage day cannot lose more than 15% of the leachable pool; the agent can never reason about a big leaching event.
7. **No alert before loss.** `observe-alerts.ts` only emits `soil:wfps:<field>` when stored-water WFPS exceeds 0.50, which (by 1) is impossible on loam; there is no alert on pre-drain saturation or on a leaching event.

## Exact fixes

- `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`: pass `pondedWaterMm` into `updateSoilWithFlux` (use the previous day's pond depth / the runoff-derived pond) so ponding reaches `preDrainWaterFilledPoreSpace`.
- `src/farmbench/engine/soil.ts#DENITRIFICATION_ONSET_WFPS` / `dailyDenitrificationLossKgHa`: lower onset to a level reachable below field capacity (e.g. 0.42) or evaluate the daily peak WFPS once per day instead of per 6-hour tick so a 40–50 mm rain day can cross the gate.
- `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`: replace the hard 15% cap with a drainage-weighted fraction (e.g. `1 - exp(-drainage/basis)`) and keep the quarter-day scaling consistent.
- `src/farmbench/tools/registry/observability.ts` (`get_nitrogen_balance`) and `src/farmbench/engine/observe-views.ts#projectFieldBlocks`: compute the displayed denitrification/leaching from the same pre-drain inputs the settlement uses (or publish the last settled flux), and change `anaerobicGateOpen` to compare against `DENITRIFICATION_ONSET_WFPS` on the pre-drain WFPS.
- `src/farmbench/engine/observe-alerts.ts` (`environmentalReadinessAlerts`): base the `soil:wfps` alert on `preDrainWaterFilledPoreSpace` with today's rain/ponding, and add a `nitrogen-loss` alert when the ledger records a denitrification/leaching event above a threshold.

## Evidence

- `runtime-probed` P2, P3 (see [verification.md](verification.md)).
- `source-verified`: `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/soil.ts#updateSoilWithFlux`, `src/farmbench/tools/registry/observability.ts` (get_nitrogen_balance).
