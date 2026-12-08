# Stage 06 — Planting calendar: right, too early, too late (oats)

**Stage question:** Are the Mar 20 – Apr 25 window, Apr 1–15 optimum, 4 °C soil-temperature gate, day-120 final planting date, early/late yield slopes and replant path live for oats?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | `plant_crop` is registered; guide publishes the window. |
| Reachable | ✔ | source-verified | Planting requires seed inventory and a field. |
| Executed | ✔ | source-verified | `createCropStand` runs on plant completion; replant is a work order. |
| Effective | ✔ | source-verified | Slopes, soil-temp gate and final-planting coverage are consumed. |
| Observable & recoverable | ✔ | source-verified | Guide/status publish the window; replant triggers exist. |
| Settled & durable | ✔ | source-verified | Stand persists. |
| Repeatable & economical | ? | not re-probed | No runtime. |

## Trace

`plant_crop` → `registry-work-order-planting.ts` → `createCropStand` (`phenology.ts:374`) → `plantingDateYieldFactor` / `calibratedPlantingYieldFactor` (`timing-curves.ts:173/433`) → `soilTemperatureGate` (`timing-curves.ts:212`) → `finalPlantingCoverage` (`timing-curves.ts:1019`) → stand state → `get_crop_guide` window.

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Window Mar 20–Apr 25 | `oats.json` `planting.window` | source-verified | Present |
| Optimum Apr 1–15 | `oats.json` `planting.optimal_window` | source-verified | Present |
| Slope optimal day 100 (Apr 10) | `src/farmbench/engine/timing-curves.ts:67` `PLANTING_SLOPES.oats` | source-verified | Present |
| 4 °C soil gate | `PLANTING_SLOPES.oats.minSoilTempC = 4` (`timing-curves.ts:71`) | source-verified | Present |
| Final planting day 120 | `src/farmbench/engine/timing-curves.ts:958` `NON_RMA_FINAL_PLANTING_DAYS.oats = 120` | source-verified | Present |
| Void factor 0.7 | `src/farmbench/engine/timing-curves.ts:1032` `FINAL_PLANTING_VOID_FACTOR` | source-verified | Present |
| Replant target/threshold | `src/farmbench/engine/timing-curves.ts:535` `REPLANT_TRIGGERS.oats` | source-verified | Present |

## Source-verified specifics

- `PLANTING_SLOPES.oats` = `{ optimalDay: 100, lossPerDayEarly: 0.002, lossPerDayLate: 0.005, minSoilTempC: 4 }`; the late slope is 2.5× the early slope, matching the "too-late compresses the season" intent.
- `REPLANT_TRIGGERS.oats.deadlineDay = 130` is derived from the 2.5 bu/ac rate (comment at `timing-curves.ts:533`).
- `finalPlantingCoverage` returns `void_uninsured` past day 120 without an override, priced at `FINAL_PLANTING_VOID_FACTOR = 0.7`.

## Gaps

- ~~**O-02:** The day-120 deadline is not printed by `get_crop_guide` (only sorghum gets `finalPlantingDay`), so the agent must know it from the guide's window or discover it by refusal.~~ **Invalidated in the enhancement pass:** `cropGuide.finalPlantingDay` is populated for every crop (`observability.ts:1787`); only the secondary `window` object keeps the sorghum-only branch.
- No oats-specific test confirms replant rebinds seed/labour/machine rather than producing a notice; the shared `replantFeasible` path is present (`timing-curves.ts:835`).
