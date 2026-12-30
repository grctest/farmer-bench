# Stage 6 — Planting calendar: right, too early, too late

Verdict: **Fully functional (source-verified).** The calendar is published, priced and has a replant path.

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `get_crop_guide` publishes `plantingWindow` (May 10–Jun 10), `optimalWindow` (May 15–30), `finalPlantingDay` 160, harvest window; `plant_field` accepts `replant` |
| Reachable | PASS | seed, field, planter, operator; window advisory, price is the fail-safe |
| Executed | PASS | `crop-completion.ts` applies `plantingDateYieldFactor`/`calibratedPlantingYieldFactor`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`; `soilTemperatureGate` gates seedbed acceptance |
| Effective | PASS | too-early: season quality/stand loss via `plantingDateYieldFactor` early slope 0.003/day; too-late: 0.006/day, GDD lost, harvest stage misses; > day 160 voids coverage × 0.7 |
| Observable | PASS | planting window, soil temp, final planting day, warnings (`past_final_planting`, `planting_outside_window`) |
| Settled | PASS | plantingFitness recorded on stand, used at harvest; replant spawns a new work order/stand |
| Repeatable | PASS | season calendar repeats; `PLANTING_SLOPES.pumpkin` fixed |

## Complete trace

- `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.pumpkin`: optimalDay 142, early 0.003, late 0.006, `minSoilTempC: 12`.
- `plantingDateYieldFactor` / `calibratedPlantingYieldFactor` (`crop-completion.ts:853-868`); `plantingFitness` multiplies `yieldPotential`.
- `soilTemperatureGate('pumpkin', soilTempC)` in `crop-zones.ts:381-383` and planting validation; 12 °C gate published in the crop guide (`work-order-planning.ts` notes 12 °C).
- `finalPlantingCoverage(cropId, plantingJanDay)`; `FINAL_PLANTING_DAYS.pumpkin = 160` (Jan-based); `FINAL_PLANTING_VOID_FACTOR = 0.7` on `void_uninsured`; `finalPlantingOverride` honoured.
- Replant: `REPLANT_TRIGGERS.pumpkin` (threshold 2,678, target 4,463, deadline 155); `replantTriggered` → `replantRecommended` in field status; replant work order binds seed/labour/machine and re-mints a stand.
- Insurance: prevented planting reads the same `FINAL_PLANTING_DAYS`/`finalPlantingCoverage` authority.

## Outstanding

- No runtime probe; the calendar window is advisory (fail-safe is priced, not a hard block), which is documented design.
