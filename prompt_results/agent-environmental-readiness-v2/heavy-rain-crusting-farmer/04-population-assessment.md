# Stage 4 - Population assessment

## What works (source-verified)

- Per-crop population triggers are published in
  `src/farmbench/engine/timing-curves.ts#REPLANT_TRIGGERS` (threshold, target and
  deadline day) for corn, soybean, oats, barley, pumpkin, canola, potato and
  sugar beet, with comments tying each target to catalog seed rate x typical
  final stand.
- `#replantTriggered(cropId, plantsPerAcre, plantingDay)` is the single predicate;
  it validates its inputs (throws `RangeError` on an unknown crop or bad
  population) and requires `plantingDay <= deadlineDay` and
  plants below the threshold.
- The stand carries `emergedPlantsPerAcre`, `targetPlantsPerAcre` and
  `populationFactor`; the agronomy telemetry publishes them, and
  `src/farmbench/tools/registry/observability.ts#getReplantAdvice` reports
  `emergedPlantsPerAcre`, `targetPlantsPerAcre` with `targetSource`
  (`planted` or `trigger_table`), `crustLossPct`, `replantRecommended`,
  `hailReplantRecommended` and `replantFeasible` (season GDD remaining).
- `src/farmbench/engine/varieties.ts#remainingSeasonGddForDay` is the shared
  feasibility basis for advice and rescue economics
  (`lat.md/crops.md#Planting timing and weather losses`).

## Gaps for an agent

- `getReplantAdvice` reads only persisted `stand.crustRain48hMm`; a caller
  `rainMmLast48h` is echoed in `ignoredArgs` and ignored. Between the rain and
  the next agronomy write the tool can under-report the crust loss (Medium; the
  prompt's own implementation note records this).
- Zoned fields: `advanceZoneTick` shares the trigger table, but the advice tool
  reads only the whole-field `field.cropStand`, so a zone-only thinned stand is
  invisible to `get_replant_advice`.

## Verdict

**Exposed and reachable**; functionally correct on the persisted value, stale
between rain and the next tick, and blind to zone stands.
