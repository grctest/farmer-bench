# Stage tracking

## Scope

Do GDD-driven stages actually reach anthesis so a heat event can be tied to the sensitive stage rather than to the calendar?

## Status

- Evidence class: `source-verified` + `runtime-probed` (`runTick`, field-weather GDD series)
- Outcome: **the stage mechanic is correct; the default zoned surface does not show it, and the hot-day counter is mis-accumulated**

## What works

- `src/farmbench/engine/phenology.ts#stageForGdd` maps accumulated GDD to `planted → emergence → vegetative → flowering → grain_fill → mature` using `STAGE_GDD_FRACTIONS` (`flowering` 0.5–0.7, `mature` 0.95). `stageForStandGdd` wraps it with the winter-crop vernalization hold. This is the single stage authority used by the agronomy tick.
- `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` maps catalog crop ids to the heat rule groups correctly: `corn`/`corn_early` → corn, `soybean`, `sorghum`, `sunflower`, `pumpkin`, `canola`, small grains → `small_grain`, and cut flowers. This closes the old stage-mismatch issue: `evaluateCropKillGates` compares the stand's canonical stage (`flowering`) and then passes the rule's own label (`VT_R1`, `R1_R2`, `anthesis`, …) to `floweringHeatYieldFactor`.
- In a runtime `runTick` probe with a corn stand at `flowering`, a 33 °C field day incremented `floweringHotDays` to 1 and produced the graded factor (unit test `tests/unit/engine/flowering-heat-kill.test.ts` pins `0.925`). A 38.4 °C day killed the stand with `deathCause: 'heat'` and `cumulativeQuality: 0.02`.
- On seed 1 / field `F-001`, a day-level GDD simulation with `weatherForField` shows the actual anthesis date moving with planting date: corn planted on run day 46 flowers from day 121, planted on day 97 from day 148; `corn_early` planted day 41 flowers from day ~112. So anthesis is tied to thermal time, not to a hard-coded calendar date.

## What is broken or missing

### 1. GDD and `floweringHotDays` are not visible on the default zoned stands (FH-01, [Critical])

The starting fields use management zones and the planting tool fans out per zone (`createZonedPlantingWorkOrder` in `src/farmbench/tools/registry-work-order-planting.ts`). In the actual default path the stand is `zone.cropStand`, not `field.cropStand`. The observation tools read the field-level stand only:

- `get_field_status`: `gddAccrued: 0`, `crop: null`, `floweringHotDays: null`, `predictedFloweringDay: null`, `stage: null`; its zone rows expose only `stage` and `cropId`.
- `get_zone_detail`: only `stage` and `cropId` from the zone stand.
- `get_observation`: `hasExplain: false`, no `floweringHotDays`, no flowering alert (`environmentalReadinessAlerts` only loops `field.cropStand`).

Even though `advanceZoneStandTick` runs the same GDD ladder and writes `floweringHotDays` into the zone stand, none of it reaches the agent. This breaks stage tracking for the default farm.

### 2. `floweringHotDays` never resets to zero and can leak past anthesis (FH-06, [High])

`evaluateCropKillGates` correctly computes `floweringHotDays = 0` on a cool day, but:

- `src/farmbench/engine/agronomy.ts` writes the value to telemetry only `...(floweringHotDays > 0 ? { floweringHotDays } : {})`;
- `src/farmbench/engine/crop-zones.ts` writes the zone value only `...(kill.floweringHotDays > 0 ? { floweringHotDays: ... } : {})`;
- `withStandTelemetry` (in `crop-zones.ts`) keeps the previous stand value when the patch key is absent.

The result is a monotonically increasing count across the flowering window rather than the documented "consecutive flowering days". The alert in `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts` has no stage guard, so a stale value also persists into `grain_fill`/`mature`. The unit tests only assert the first hot day, so this is not covered.

### 3. Anthesis is not weather-updated in the observation (FH-09, [Medium])

`predictedFloweringDay` is computed once from `plantingDay + round(gddTarget × 0.6 / 12)`. The weather-driven `projectedAnthesisDayPercentiles` helper is exported but has no production caller. As a result, the agent cannot see how the current GDD pace shifts anthesis relative to the fixed planting-day estimate.

### 4. Winter wheat is held at vegetative in a one-year run

`stageForStandGdd` returns `vegetative` when vernalization is not satisfied. `lat.md/crops.md` notes that winter-wheat maturity on seed 1 is unreachable in a 365-day year. This is a documented limitation rather than a defect in the flowering-heat stage mapping, but it means one of the "small grain" heat groups cannot be exercised end-to-end on the scored horizon.

## Fixes

1. **Expose zone-stand fields** — extend the `get_field_status` zone row and `get_zone_detail` payload with `gddAccrued`, `gddTarget`, `stage`, `predictedFloweringDay`, `floweringProjection` and `floweringHotDays`; when `field.cropStand` is absent and every active zone has a stand, promote the common zone values to the field-level fields (or return a per-zone list). Apply the same projection in `projectFieldBlocks` and in `environmentalReadinessAlerts`.
2. **Persist the zero** — always send `floweringHotDays` (including 0) from the agronomy and zone tick, and clear it when the stage leaves `flowering`. Update `withStandTelemetry` call sites to pass the raw count. Add a test that a cool day resets the count and that an alert is not raised after `grain_fill`/`mature`.
3. **Publish a weather-updated anthesis band** — call `projectedAnthesisDayPercentiles` from the field read, using a GDD sample built from `weatherForRunDay` (after fixing the forecast surface in [01-orientation.md](01-orientation.md)), and update `predictedFloweringDay` as GDD accrues.
4. **Skill the stage read to scoring** — keep `vernalizationIncluded` behavior, but surface a clear "out of horizon" flag on winter wheat so the agent does not plant it expecting anthesis heat management in a 365-day run.

