# Stage 2 — Site and soil: best and worst ground (`sunflower`)

**Stage verdict: Partially functional.** Soil texture/pH/trafficability,
mulch credit and the 2-year interval are live; the shared Sclerotinia pressure
with `dry_bean` and the sunflower stone dockage are absent.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Soil class yield multiplier read | `src/farmbench/engine/crop-completion.ts:489` → `src/farmbench/engine/soil-grading.ts:79` `soilClassYieldMultiplier`; feeds `:581` | source-verified | Effective | pass |
| pH quality factor | `src/farmbench/engine/soil.ts:687` `phQualityFactor`; consumed through `gradingFactor` at `crop-completion.ts:921-947` | source-verified | Effective | pass |
| Trafficability gate + reason | `soil.ts:630` `isTrafficable`, `:462` `soilTrafficabilityReason`; exposed by `get_field_status` `tools/registry/observability.ts:253,269` | source-verified | Reachable/Observable | pass |
| Compaction/stone shown before commit | `observability.ts:270-271` `stoneLoad`, `compaction`; field status read tool | source-verified | Observable | pass |
| Stone penalty reaches settlement | `soil-grading.ts:173-176` `STONE_SENSITIVE_CROPS` = {potato, sugar_beet} only; `crop-completion.ts:915-919` zeroes dockage for sunflower | source-verified | Effective | **partial — SF-14** |
| Per-field rain/hail variation | `observability.ts:273-300` `rainMmLast24h/48h`, `hailDamagePct`; `engine/weather.ts#hailDamageForField` documented in `lat.md/weather.md:23` | source-verified | Observable | pass |
| Mulch/no-till residue credit | `src/farmbench/engine/timing-curves.ts:825-834` `MULCH_BONUS_CROPS` includes `sunflower`; `crop-completion.ts:566-574` `mulchBeforeTill` → `establishmentBonusPct` | source-verified | Effective | pass |
| Rotation interval 2 enforced | `src/farmbench/engine/crop-quality.ts:525-541` `ROTATION_INTERVAL_YEARS.sunflower = 2`; `:567-589` `rotationPathogenPressure`; `:359` consumed in `refinedRotationQualityFactor`; `field-history.ts#rotationAcceptance` | source-verified | Effective | pass |
| Shared Sclerotinia with dry bean | no `sclerotinia`/shared-pathogen symbol in `src/`; `rotationPathogenPressure` counts only same-crop records (`crop-quality.ts:575`) | source-verified | Effective | **fail — SF-08** |
| Stubble residue handling | catalog flag `sunflower.json:74` `stubble_crop`; residue biomass at `crop-completion.ts:334-353` `residueKgHaForHarvest` uses yieldUnit `'lb'` branch (`:345`) | source-verified | Effective | pass |
| Hive option shown | `get_field_status` does not publish pollination status; no tool advertises hives for sunflower (stage 7) | source-verified | Observable | **partial — SF-07** |

## Full trace

- **Public tool/action + exact schema.** `get_field_status` (`observe` domain,
  phase `*`, `observability.ts:185-190`; args `field_ids`/`fieldIds`/
  `fieldId`, `cursor`, `limit`≤25, `include_zones`). `plant_field`
  (`field_work`; required alternatives `field_id|fieldId`,
  `crop|cropId|crop_id`, `seed_units|seedUnits` at `registry.ts:262-266`).
  `set_tillage_system` (`field_work`, `observability`/`field-work.ts:1125`),
  `record_crop_plan` (`:1209`). `manage_bees action:establish/place` (apiary
  domain, `tools/livestock/bees.ts`).
- **Registration / availability.** `TOOL_REGISTRY` `registry.ts:380-429`;
  duplicate-name guard `:432-441`; `availableToolsForState` `:498-517`;
  livestock/bees availability gated on domain presence, but the hired-hive
  pollination service reaches sunflower through `apiaryContracts`
  (`engine/bees.ts#activePollinationContractColonyIds`) rather than a
  sunflower-specific prerequisite. Single registration per name
  (source-verified).
- **validateToolArgs / normalizeToolArgKeys.** `dispatcher.ts:1169`
  `validateToolArgs`; `dispatcher.ts:1387` `normalizeToolArgKeys` with
  `registry-types.ts#TOOL_ARG_ALIASES`. `plant_field` schema is closed with
  `anyOf` required alternatives (`registry.ts:351-375`), so snake_case and
  camelCase both validate.
- **invokeTool → handler.** `dispatcher.ts:798/881`; `get_field_status`
  handler `observability.ts:191-374`; `plant_field` handler
  `tools/registry/field-work.ts:90+`, which delegates to work-order creation
  at `tools/registry-work-order-planting.ts#createPlantingWorkOrder`.
- **Engine mutation.** Work order binds a machine/operator or queues
  (`lat.md/scheduler.md:63-67`); completion applies soil class factor
  (`crop-completion.ts:489`), pH/grading (`:921`), mulch bonus (`:566`),
  stone handling (`:915`), rotation pressure (`crop-quality.ts:359`).
  No-till `till` refusal is implemented in
  `engine/crop-operations.ts#applyFieldOperationCompletion`
  (documented `lat.md/crops.md:47`).
- **Scheduler / Night caller.** `engine/scheduler/index.ts#runScheduler` runs
  the work order; `engine/tick.ts#runTick` canonical order; soil daily flux
  and residue settle in the agronomy pass (`agronomy.ts#createAgronomySystem`).
- **Persisted state + invariants.** `FieldState.soil`, `soilClass`,
  `stoneLoad`, `compaction`, `fieldHistory`, `tillageSystem`;
  `assertStateInvariants` (`state/invariants.ts`) checks soil/compaction
  bounds and stand quality ledger; `assertGreenhouseState` etc. are separate.
- **Observation / alert.** `get_field_status` row includes texture, pH, N/P/K,
  trafficability reason, stone/compaction, tile/drainage, rain, hail, predicted
  harvest moisture (`observability.ts:250-361`); `get_observation`
  (`observe.ts#buildObservation`) adds deadlines/alerts and work-order
  recovery.
- **Ledger / NAV settlement.** Soil N/P/K and compaction/stone carry signed
  NAV adjustments in `engine/scoring.ts#environmentalQualityBreakdown`
  (`lat.md/scoring.md:19`); harvest mulch/rotation factors reach lot value at
  `crop-completion.ts:1182-1184`, then cash through `sellSpotLot`.
- **Evidence class.** All source-verified; no runtime probe.

## Notable gaps

- **SF-08 (Medium):** a preceding `dry_bean` does not raise pathogen pressure
  for sunflower (no cross-host pathogen table anywhere in `src/`), so the
  two-year interval is enforced only against the same crop.
- **SF-14 (Low):** `STONE_SENSITIVE_CROPS` omits sunflower, so the catalog
  stony-ground dockage never prices its lot (rock-ingestion downtime still
  applies at `crop-completion.ts:1003-1010`).
