# Population assessment

## Scope

Emerged plants versus target population and the replant trigger; is the trigger surfaced and reachable through tools?

## What works

- **The trigger is population-based and calibrated.** [`REPLANT_TRIGGERS`](../../../src/farmbench/engine/timing-curves.ts#L484) sets corn 18,000 / 32,000 plants/ac by day 145 (Jan-based), soybean, oats, barley, pumpkin, canola, potato and sugar beet. [`replantTriggered`](../../../src/farmbench/engine/timing-curves.ts#L559) returns true only before the deadline and below the floor. *source-verified, unit-tested.*
- **The trigger is computed from emerged population, not planted seed.** `cropWeatherStress` derives `emergedPlants = priorEmerged × (1 − crustLossFraction)` and calls `replantTriggered(crop, emerged, janDayOfYearFromRunDay(stand.plantingDay))`. The planting/advice day is correctly converted to Jan-based DOY. *source-verified.*
- **`get_replant_advice` is registered and returns the trigger.** On the legacy whole-field probe it returned `cropId: corn`, `plantingDay: 54`, `emergedPlantsPerAcre: 17665.91`, `targetPlantsPerAcre: 32000`, `targetSource: "planted"`, `crustLossPct: 20.96`, `replantRecommended: true`, `replantFeasible: true`, `enablingTool: plant_field`. *runtime-probed.*
- **Alerts are generated.** `crop:replant:F-001` (high) and `crop:crust:F-001` (medium) were emitted in `get_observation`; a `crop:population_gap:F-001` alert also exists for stands below 90% of target but not yet below the replant floor. All name `get_replant_advice`. *runtime-probed, source-verified.*
- **Feasibility is a real read**: `replantFeasibleForDay(state.clock.day, stand.gddTarget)` uses the canonical remaining-season GDD (`varieties.ts#remainingSeasonGddForDay`). *source-verified.*

## What is broken or missing for an AI agent

1. **CRITICAL — on default zoned fields no population baseline is ever published, so the trigger can never fire.** Zone planting does not set `emergedPlantsPerAcre`/`targetPlantsPerAcre`; `cropWeatherStress` reads `field.cropStand` (undefined); `get_replant_advice` reads `field.cropStand` (returns `cropId: null`, `emergedPlantsPerAcre: null`, `replantRecommended: false`). Runtime probe seed 1 confirmed this at days 55–60 despite 27.1 mm rain. *runtime-probed.*
2. **`get_replant_advice` ignores caller `rainMmLast48h` and `plantingDay`.** It returns `ignoredArgs: ['plantingDay']` and computes `crustLoss` only from `stand.crustRain48hMm`. If the stand has no persisted crust accumulator (e.g. the read happens before the next agronomy tick), a known heavy-rain morning is invisible. *runtime-probed, source-verified.*
3. **The description promises `crop` but the schema rejects it.** `get_replant_advice({fieldId, crop: "corn"})` returns `VALIDATION_ERROR`. The `crop` fallback is only reachable via handler args that the provider schema does not allow. *runtime-probed.*
4. **The tool claims to read persisted stand data only**, so on a zoned field it cannot aggregate two zone populations; even if zones carried populations, the advice would need a zone-level or aggregated view. *source-verified.*
5. **`targetSource` is `trigger_table` when no stand exists**, which can read as if a target population is known when the field actually has no crop stand. *source-verified.*

## Fixes

- Extend `get_replant_advice` to resolve either the whole-field stand or the relevant zone stands (accept `zoneId`; aggregate `emerged`/`target` across zones or return a `zones[]` array).
- Compute `crustLossPct` on read from the live `field.rainMmLast24h`/`rainMmLast48h` and current weather when `stand.crustRain48hMm` is absent or stale, instead of ignoring the inputs; alternatively invoke a pure `cropWeatherStress` on read-only state.
- Add `crop`, `zoneId` and `rainMmLast48h` to the generated provider schema for `get_replant_advice` (or remove the misleading description and echo contract).
- When a field has no stand, return `cropId: null`, `targetSource: null` and a clear `reason: 'no-stand'` instead of a trigger-table target.
- Surface zone `emergedPlantsPerAcre`/`targetPlantsPerAcre` in `get_field_status`.

## Evidence

- Evidence classes: `runtime-probed`, `source-verified`, `unit-tested`.
- Probe: seed 1 legacy whole-field day 58 `get_replant_advice` and `get_observation` alerts; seed 1 zoned days 55–60 null advice; arg-validation probes.
- Existing tests: `tests/unit/observation-completeness.test.ts` crust/replant tests currently fail on a fixture `cropStand` missing `qualityHistory` (pre-existing); the `w5` population/replant test passes.
- Related docs: [`lat.md/crops.md`](../../../lat.md/crops.md), [`lat.md/tool-catalog.md`](../../../lat.md/tool-catalog.md).

