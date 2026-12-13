# Stage 3 - Physics

Stage question: does `effectiveDrainageCoefficientMmPerDay` and `tileDrainageForSoilWater` change the daily water balance on the very next tick?

## What works

- The effective coefficient is a pure, validated function of persisted field state: design coefficient x condition x blowout x blocked x controlled control factor x asset service (`src/farmbench/engine/tile-drainage.ts:185-203`).
- `tileDrainageForSoilWater` computes excess above `fieldCapacity x (1 - retention)` and drains it at `dailyTileDrainageMm`, which is capped by the effective coefficient over the elapsed hours (`src/farmbench/engine/tile-drainage.ts:206-245`).
- The agronomy quarter-day flux passes the day-grown retention into both `tileDrainageForSoilWater` and `updateSoilWithFlux`, and `updateSoilWithFlux` is the sole writer of tile drainage to soil water (`src/farmbench/engine/agronomy-field-weather.ts:308-330`; `src/farmbench/engine/soil.ts:525-560`, documented in `lat.md/weather.md:41`).
- Changing the outlet mode therefore changes the very next tick's water balance: `manage_water_ops` writes `outletControl`/`outletSetDay`, and the next agronomy tick reads them (`src/farmbench/tools/registry/water-operations.ts:282-300`; `src/farmbench/engine/water-operations.ts:698-735`).
- Blowouts and blocked outlets are also persisted and reduce drainage (`src/farmbench/engine/tile-drainage.ts:191-192`), and a burst irrigation pipe is a separate shared gate.

## What is broken or missing for an AI agent

- **The coefficient used by the flux is not the coefficient the agent can inspect** (DR-2): the flux passes a day-grown retention to the *threshold*, while the capacity term inside `dailyTileDrainageMm` still uses `effectiveDrainageCoefficientMmPerDay(field)`, which recomputes the control factor with age 0. So within one tick the retained threshold and the retained capacity use two different retention values.
- **The Night advisory disagrees with the flux** (DR-3): `advanceDrainageNight` calls `drainageNightEffects` without `drainageRetentionFactor` (`src/farmbench/engine/automation.ts:287-345`), so its drained mm and pond depth are computed as if the outlet were free while the live flux honours retention. Two published drainage numbers for the same field-night disagree.
- **No asset-service or condition readout for the coefficient.** The agent sees ponding and the retention fraction but not the decomposed coefficient (condition, blowout, blocked, control, asset service), so it cannot tell why drainage is slow without opening several sections.

## Verdict

Management genuinely changes the next tick's water balance, but the retention is applied inconsistently within the tick and the Night advisory ignores it.
