# Stage 4 — Population assessment

The agent must compare emerged plants against a target population and act on a replant trigger. This stage does not exist in the shipped simulation: there is no emerged-plant count in state, the calibrated population trigger is never evaluated, and nothing surfaces a thin stand through tools. The only population-like number is a seeding-rate ratio frozen at planting.

## What works

- A stand carries a `populationFactor` (`src/farmbench/engine/phenology.ts:43,100`), validated by `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:595-597`), and `get_field_status` reports the crop `id` and `stage` (`observe.ts:680-688`). [[lat.md/state-model#Active domains]]
- `populationYieldFactor` (`timing-curves.ts:556-578`) is genuinely consumed at planting both in whole-field seedbed pricing (`crop-interventions.ts:61-64`) and in the zoned path (`crop-zones.ts:397-407`). So the *idea* of a population-response curve is live — only at seeding, not after emergence. [[lat.md/crops#Planting timing and weather losses]]
- There is a population-based advisory in one narrow case: when a field already holds a `failed` stand and the agent tries to plant without `replant:true`, `createPlantingWorkOrder` returns `REPLANT_REQUIRED` with a `replantEconomics(...)` payload (`registry-work-order-planting.ts:125-162`; code registered at `tool-codes.ts:263`).

## What is broken or missing for an AI agent

- **F-02 — no emerged-population state.** Neither `FieldState` nor `CropStandState` carries `plantsPerAcre` / emerged count (search of `field-state.ts`, `phenology.ts`, `observe.ts` finds only `populationFactor`, a ≤1 seed-rate ratio set at planting by `registry-work-order-planting.ts:310` and `crop-completion.ts:463-469`). There is nothing for the agent to compare to a target.
- **`replantTriggered` is dead (F-01/F-02).** `src/farmbench/engine/timing-curves.ts#replantTriggered:406-423` and `REPLANT_TRIGGERS:392-403` (corn <18,000 vs 32,000 target by DOY 145; soybean <65,000 vs 135,000 by DOY 161) have no production caller — only `tests/unit/engine/calibrated-agronomy.test.ts:17,81-85`. No tick computes plants per acre, so the trigger can never be true. [[lat.md/crops#Planting timing and weather losses]]
- **No tool exposes the assessment.** `FieldObservation` (`observe.ts:172-187`) has no population, emergence, or target fields; `buildObservation` alerts (`observe.ts:930-960`) contain no pop/replant source. The agent's only route to a replant signal is to *attempt* a planting work order on an already-failed field and read the rejection code — a trial-and-error dead end for a thin-but-live stand.
- **`REPLANT_REQUIRED` is reachable only after a different kill gate.** The check at `registry-work-order-planting.ts:129-137` first rejects any occupied field with `FIELD_OCCUPIED` unless `field.cropStand.stage === 'failed'`. A crust-thinned stand remains `emergence`/`vegetative`, so a replant attempt returns `FIELD_OCCUPIED`; `replantEconomics` is never reached.
- The advisory `replantEconomics` is information only: it is returned inside a rejection payload with no `enablingTool`, and `replantFeasible`/`REPLANT_TRIGGERS` are otherwise uncalled. [[lat.md/validity#Baselines]]

## How to fix

- Add `emergedPlantsPerAcre` and `targetPlantsPerAcre` to `CropStandState` and update emerged count each tick from emergence/growth and the F-03 crust loss; keep `populationFactor` as a derived ratio for existing yield math.
- Evaluate `replantTriggered(cropId, emergedPlantsPerAcre, janDayOfYearFromRunDay(day))` in the agronomy tick; store a `replantRecommended` flag with the stand and feed a new `standAlerts()` source in `buildObservation`.
- Extend `FieldObservation` with `emergedPlantsPerAcre`, `targetPlantsPerAcre`, `replantRecommended`, and `crustLossPct`, and add `enablingTool: 'plant_field'` (with `replant: true`) to the observation and to any `FIELD_OCCUPIED` rejection for a thin stand.
- Add a seeded integration test that a crust-thinned corn stand below 18,000 plants/acre before DOY 145 produces an observable replant recommendation and a `plant_field replant:true` path that succeeds.

## Evidence

Source-verified: `phenology.ts:43,100`; `invariants.ts:595-597`; `observe.ts:172-187,680-688,930-960`; `timing-curves.ts:392-423,556-578`; `crop-interventions.ts:61-64`; `crop-zones.ts:397-407`; `registry-work-order-planting.ts:125-162,310`; `tool-codes.ts:263`; `tests/unit/engine/calibrated-agronomy.test.ts:17,81-85`. Runtime probe unavailable (environment EIO), see folder README.
