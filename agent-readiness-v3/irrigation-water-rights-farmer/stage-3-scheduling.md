# Stage 3 — Scheduling

Stage-weighted demand, well-capacity bounds, irrigation windows and energy cost per pass (`prompt` section 3.3; `lat.md/land-water#Irrigation timing`, `lat.md/land-water#Water rights`, `lat.md/finance#Ledger`).

## Intended behavior

`lat.md/land-water:45-49`: `wellCapacityMm` bounds delivery, `irrigationVolumeLitres` converts depth, `irrigationStageWeight` scales demand by crop stage, `irrigationWindowAdvice` recommends timing. `lat.md/land-water:21-23`: `irrigationEnergyCostCents` prices pumping. `lat.md/simulation#Phase clock` and `lat.md/scheduler` describe the work-order path the pass must take.

## What works now (seed 1)

- **`irrigate_field` is a real, runnable work order.** `src/farmbench/tools/registry/field-work.ts#irrigate_field` (line 192) calls `createIrrigateWorkOrder`, which validates `mm` in `(0,100]` and uses `maybeActivateCropWorkOrder(..., requireRunnable: true)` (`src/farmbench/tools/registry-work-orders.ts:1153-1251`). Probe `irrigate_field({fieldId:'F-001',mm:10})` returned `OK`, order `WO-001`, `status "active"`, auto-bound `machineId "chisel_plow_12ft"` and `operatorId "W-owner"` - not a charged `proposed` no-op.
- **Feasibility gates are live.** The handler checks failed well/pump infrastructure (`IRRIGATION_ASSET_FAILED`), calls `checkIrrigationFeasibility` with parcel features, and applies setback/runoff warnings with repeat-offender escalation (`field-work.ts:209-279`).
- **One pass settles completely.** After one `end_day`, `WO-001` became `complete`; water showed `irrigationEvents[0] = {day:1, volumeMl:1.62, energyKwh:4.48, costCents:54}`, `usedMl 1.62`, and `lastIrrigationDay:1`. Cash and the ledger moved via a `utilities`/`cash` posting (`water-rights.ts:918-933`).
- **Stage weight / uniformity / setback reach the water.** `applyIrrigateCompletion` computes `effectiveMm = appliedMm * stageWeight * uniformityFactor * setback.efficacyFactor * variableIrrigationFactor(field)` (`water-rights.ts:810-840`) and raises field soil water toward field capacity (`water-rights.ts:882-890`). `irrigationWindowAdvice` is returned by `scout_field` (`field-work.ts:650`) for timing.
- **`schedule_irrigation` works from noisy moisture.** `src/farmbench/tools/registry/crop-animal-expansion.ts#schedule_irrigation` (line 229) calls `sensorIrrigationAdvice` and creates an irrigate order from `advisedMm`; on day 1 it correctly returned `NO_IRRIGATION_NEEDED` (soil 140 mm vs 0.75 x 200 = 150 mm target, observed 151.3 mm).

## What is broken or missing now

- Energy price per pass is provisional (`DEFAULT_ELECTRICITY_CENTS_PER_KWH = 12`, `water-rights.ts:43`; 11 for surface, 10 for reclaimed at `water-rights.ts:852-857`) and there is no agent-visible per-pass estimate before committing beyond the tool description - `irrigationEnergyCostCents` is not exposed through a tool result.
- Well-capacity bounds are enforced but not pre-visualised: an agent must request a pass and read `WELL_CAPACITY_EXCEEDED` (`water-rights.ts:336-346`) rather than see remaining mm/day up front (see IW-06).
- Stage weighting is applied at settlement but only functions when the work-order effect carries a crop stage; `createIrrigateWorkOrder` accepts optional `growthStage`/`uniformityPct` (`registry-work-orders.ts:1203-1224`), otherwise `applyIrrigateCompletion` falls back to `field.cropStand?.stage` (`water-rights.ts:810-813`). On a bare field with no stand, weight is 1.

## Exact fixes

1. Add `remainingRightMm`, `remainingCapacityMm`, and `irrigationEnergyCostCents({mm,acres,well,...})` to the `irrigate_field` dry-run/result data in `src/farmbench/tools/registry/field-work.ts` so the agent can plan a pass against the cap and well before committing.
2. Include `irrigationWindowAdvice(...)` (already computed in `scout_field`) in `get_field_status` as proposed in stage 1, so a stage-weighted timing decision does not require a paid scouting call on a crop stand.
