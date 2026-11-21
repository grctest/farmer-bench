# Stage 5 — Timing

## Intended behavior

`lat.md/weather#Weather and climate#Work windows` defines smoke/lightning work-window flags and a consolidated harvest/spray/outdoor read. `lat.md/crop-operations#Crop operations#Valuation and moisture` couples field harvest moisture to loss, and the calibrated 0.5 bu/ac shatter rule is described there and in `lat.md/crops#Crops and soil#Planting timing and weather losses`. Prompt §3 expects harvest-day suitability, moisture-coupled loss, and shatter rules to shape the harvest.

## What works now

- Moisture-coupled loss is live: `moistureCoupledHarvestLossPct` (`src/farmbench/engine/harvest-moisture.ts:226-255`) is called at `src/farmbench/engine/crop-completion.ts:738-754` with safe-storage moisture, a dry-shatter threshold, delay days, and a 2% base loss; the result reduces `harvestedYieldPerAcre` before combine loss.
- Field harvest moisture is live and humidity-aware: `estimateFieldHarvestMoistureWithHumidityPct`/`estimateFieldHarvestMoisturePct` (`harvest-moisture.ts:130-168,24-48`) are called at `crop-completion.ts:331-352`; generated weather days carry RH so the VPD path runs. Probe: the harvested corn lot carried `moisturePct: 32.5` and grade `high moisture`.
- Work-window assessment exists: `assessWorkWindow` and `workWindowAlerts` (`src/farmbench/engine/work-windows.ts:101-172`) and the `manage_work_windows` tool (`src/farmbench/tools/registry/work-windows.ts:18-62`). Probe on seed 1 (after `enable`): day 242 harvest window `closed` with `smoke:60`, alert `workwindow:smoke`.

## What is broken or missing now

- **Work windows are opt-in and advisory-only (N-04, Medium).** Without `manage_work_windows action='enable'`, the seam is absent and every read returns neutral `open`. Nothing in `harvest_field` creation/activation or the scheduler consults `assessWorkWindow` — a `harvest` work window of `closed` (smoke/lightning) did not stop the harvest order from completing in the probe. The "harvest inside work windows" lever is a readout the agent may ignore with no in-world consequence.
- **Seed inconsistency (N-04).** `enableWorkWindows` seeds the first day's flags with the hardcoded `'farmbench'` string (`src/farmbench/engine/work-windows.ts:69-83`, line 77), while `advanceWorkWindowNight` uses the real run seed (`:87-98`). The initial flag is not the run's seed; it self-corrects after one Night but is wrong on the enabling day.
- **Calibrated shatter rule is dead code (N-05, Medium).** `soybeanShatterBushelsPerAcre` (`src/farmbench/engine/calibrated-weather.ts:414`, re-exported by `harvest-moisture.ts:7`) and `shatterLossFactor` (`src/farmbench/engine/timing-curves.ts:478`) have **no production callers**. Live over-dry loss is the generic `dryPenalty = max(0, dryShatterMoisturePct - moisturePct) * 0.5` in `harvest-moisture.ts:248-249`, using the constant `DRY_SHATTER_MOISTURE_PCT = 12` (`crop-completion.ts:94`). The documented 0.5 bu/ac shatter rule does not reach settlement.

## Exact fixes

1. If work windows should gate field work, add a `assessWorkWindow(state, field.trafficable)` check in `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` and/or work-order activation, returning a `WORK_WINDOW_CLOSED` code with the reason list. If they should stay advisory, auto-enable the seam for standard runs and say so in `lat.md/weather#Work windows`.
2. Change `enableWorkWindows` (`work-windows.ts:69-83`) to accept the run seed and call `workWindowForDay(seed, ...)` rather than `'farmbench'`.
3. Wire `soybeanShatterBushelsPerAcre` (or `shatterLossFactor`) into `applyHarvestCompletion` for soybean in `crop-completion.ts:738-754`, converting bu/ac lost to a yield factor; otherwise remove the dead helpers and update the docs.
