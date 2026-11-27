# Stage 6 — Planting calendar: right, too early, too late (`sunflower`)

**Stage verdict: Partially functional.** The window, optimum, soil-temperature
gate and day-165 coverage void are live; prevented-planting insurance is
hard-restricted to RMA crops and therefore unavailable to sunflower.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Full window May 1–Jun 15; optimum May 10–30 | `catalog/data/crops/sunflower.json:11-31`; `catalog/crops.ts:105-120` `validateDateWindow`; `withinPlantingWindow` `:192` | source-verified | Exposed | pass |
| `PLANTING_SLOPES` late-spring optimum | `timing-curves.ts:65-70` `PLANTING_SLOPES.sunflower` optimal Jan-day 140 (~May 20), early 0.002/day, late 0.005/day, min soil temp 8 °C | source-verified | Effective | pass |
| `plantingDateYieldFactor` / `calibratedPlantingYieldFactor` | `timing-curves.ts:138`, `:315`; consumed at `crop-completion.ts:498-502` | source-verified | Effective | pass |
| `soilTemperatureGate` | `timing-curves.ts:179`; call at `crop-completion.ts:527-528` with variety cold tolerance | source-verified | Effective | pass |
| Final planting day 165 + coverage void | `timing-curves.ts:721-734` `NON_RMA_FINAL_PLANTING_DAYS.sunflower = 165`, `:756` `finalPlantingDayForCrop`, `:782` `finalPlantingCoverage`, `:795` `FINAL_PLANTING_VOID_FACTOR = 0.7`; applied at `crop-completion.ts:507-514` | source-verified | Effective | pass |
| Too-early cold/crusting/replant | `timing-curves.ts:363` `crustingEmergenceLossFraction`, `:425` `replantTriggered`; `observability.ts:295-297` exposes crust/stand/replant | source-verified | Effective | pass |
| Replant work order rebinds seed/labour/machine | `tools/registry-work-order-planting.ts#createPlantingWorkOrder` + `registry-work-orders.ts`/`registry-work-order-activation.ts` bind resources or queue with `enablingTool` | source-verified | Executed | pass |
| Insurance prevented-planting uses day-165 calendar | deadline exists (`timing-curves.ts:727`), but `insurance.ts:285-288` rejects any crop absent from `RMA_CROP_PROFILES` (corn/soybean only, `calibrated-finance.ts:135-159`) | source-verified | Reachable | **fail — SF-10** |
| Jun 15 planting reaches maturity before frost | source-derived: `phenology.ts:13-33` predicts flowering at planting + round(1200/12)=+100 days; Jun 15 (Jan-day 166) → ~day 266 (~Sep 23), before the Oct 1–Nov 10 harvest window and the Nov 10 tail. Weather-driven GDD may vary; not runtime-probed | source-verified | Effective | pass (source-derived) |

## Full trace

- **Public tool/action + exact schema.** `plant_field` — domain `field_work`,
  schema generated with required alternatives `field_id|fieldId`,
  `crop|cropId|crop_id`, `seed_units|seedUnits` (`registry.ts:262-266`,
  `tools/registry/field-work.ts:90`). Optional `finalPlantingOverride`,
  `varietyId`, `seedLotId`, `machineId`, `operator` flow through `effectData`.
  `replant` work-order variant (`registry-work-order-planting.ts`),
  `claim_prevented_planting` (`tools/registry/insurance.ts:269-274`).
- **Registration / availability.** `TOOL_REGISTRY` `registry.ts:380-429`;
  name uniqueness `:432-441`; `availableToolsForState` `:498-517`;
  `providerVisibleTools` `:520-522`. `claim_prevented_planting` is registered
  and visible to all states, then fails at handler with `UNSUPPORTED_CROP` for
  sunflower (`insurance.ts:285`) — an advertised-but-unreachable capability.
- **validateToolArgs / normalizeToolArgKeys.** `dispatcher.ts:1169`;
  `dispatcher.ts:1387`; closed `anyOf` required schema at `registry.ts:351-375`;
  snake_case aliases accepted.
- **invokeTool → handler.** `dispatcher.ts:798/881`; `plant_field` →
  `createPlantingWorkOrder` → `maybeActivateCropWorkOrder`; completion at
  `crop-completion.ts#applyCropWorkOrderCompletion` (timing factors at
  `:498-514`, soil-temp gate `:527-528`).
- **Engine mutation.** stand created with `yieldUnit 'lb'`, GDD target 1200,
  `predictedFloweringDay`, `plantingYear`; cash/seed inventory debited only
  when the order binds or queues with an activation path
  (`lat.md/agent-readiness.md:115` documents the residual seed-consumption
  caveat for `proposed` orders — source-verified guard present at
  `registry.ts#maybeActivateCropWorkOrder`).
- **Scheduler / Night caller.** `scheduler/index.ts#runScheduler` advances
  queued plant/replant orders; `tick.ts#runTick` runs agronomy each phase;
  `agronomy.ts:711-733` advances GDD.
- **Persisted state + invariants.** `cropStand` fields, `workOrders[].status`,
  `effectData.finalPlantingOverride`, `field.lastTillageYearIndex`,
  `state.invariants.ts` operation/effectData coupling and quality ledger.
- **Observation / alert.** `get_field_status` exposes `crustLossPct`,
  `emergedPlantsPerAcre`, `replantRecommended`, `predictedFloweringDay`
  (`observability.ts:295-303`); `work-order-planning.ts:201-227` emits a
  planting-window deadline naming `plant_field`; `buildObservation` carries
  deadlines and enabling tools.
- **Ledger / NAV settlement.** Seed/input purchases post ledger lines;
  late-planting yield factor and void factor reduce realized lot value at
  `crop-completion.ts:1138-1184`; replant rebooks seed/labour/machine.
  Prevented-planting indemnity would post through `insurance.ts:334` and the
  Night `other_income` pass, but is unreachable for sunflower (SF-10).
- **Evidence class.** All source-verified; Jun-15 feasibility is arithmetic
  from published constants, not a runtime probe.

## Notable gaps

- **SF-10 (Medium):** the day-165 final-planting deadline is used for coverage
  voiding but the prevented-planting claim path is hard-coded to
  `RmaCropId` = corn/soybean (`tools/registry/insurance.ts:285-288`), so a
  sunflower acreage report cannot produce an indemnity.
