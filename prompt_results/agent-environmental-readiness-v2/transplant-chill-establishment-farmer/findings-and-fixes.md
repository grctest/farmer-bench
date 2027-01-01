# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/environmental-prompts/71-transplant-chill-establishment-farmer.md`. Evidence is both `source-verified` and `runtime-probed` (fixed seed 1; outputs under `probes/`).

## F-01 — Blocker — whole-field planting rejects the transplant population factor

**Finding.** `src/farmbench/engine/crop-completion.ts` (`applyPlantCompletion`, around lines 814–823) computes:

```
expectedPopulationFactor = min(1, effectData.seedUnits / (seedRate.quantity * order.acres))
```

For a transplant order, `createPlantingWorkOrder` sets `seedUnits = seedRate.quantity * field.acres` (full seed rate, 4,200,000 for 40 acres of dry bean), while `effectData.populationFactor` is the cell ratio `transplantCells / (targetPlantsPerAcre * acres)` (0.0047619). The comparison fails and the function throws `planting work order WO-001 has inconsistent seed data`.

**Evidence.** `probes/probe-settlement-blocker.seed1.out`: `standardWholeField.completionError` is that exact message; `orderSeedUnits: 4200000`, `orderPopulationFactor: 0.004761904761904762`.

**Fix.** In `applyPlantCompletion`, when `effectData.transplantBatchSnapshot !== undefined`, derive the expected factor from the snapshot cells, e.g. `Math.min(1, snapshot.cells / (seedRateSeedsPerAcre(crop.id, seedRate) * order.acres))`, and skip the raw `seedUnits`/target equality (still validate `seedUnit`). Add a regression test that completes a transplant order on a standard field and asserts the resulting `CropStand.populationFactor` and `yieldPotentialPerAcre`.

## F-02 — Blocker — zoned planting rejects the transplant population factor

**Finding.** `src/farmbench/engine/crop-zones.ts` (`validateZonePlant`, line 421) rejects `populationFactor < 0.2`, and `src/farmbench/engine/crop-zone-commit.ts` (`applyZoneDECommit`) rethrows that validation as `zone commit failed ... populationFactor must be within 0.2..1.5`. The opening field is zoned (F-001: 2 × 20 acres) and the single-mode default enables zones. With `MAX_TRANSPLANT_CELLS = 20,000` (`src/farmbench/engine/transplants.ts`), the maximum possible factor is:
- dry bean: 20,000 / 4,200,000 = 0.00476;
- pumpkin (lowest seed rate, 5,250/acre): 20,000 / 210,000 = 0.0952, and even one 20-acre zone is 0.1905.
No transplant crop can reach 0.2 on the opening field.

**Evidence.** `probes/probe-settlement-blocker.seed1.out`: `zonedDefaultField.tickError` is `zone commit failed for order WO-001 zone Z-01 (plant): VALIDATION_ERROR: populationFactor must be within 0.2..1.5`; `probes/probe-handoff.seed1.out` also shows `zoneCommitError`.

**Fix.** In `validateZonePlant`, gate the `0.2..1.5` check on a non-transplant planting (pass a `transplantBatch` flag from `applyZoneDECommit`), or apply the floor to the pre-transplant population and carry the health factor separately. In parallel, either raise `MAX_TRANSPLANT_CELLS` to the destination's target or scale cell count per area in `raiseTransplants`. Add a regression test for completing a zoned transplant order.

## F-03 — High — a queued hand-off never consumes the batch and never applies the chill factor

**Finding.** `src/farmbench/tools/registry/crop-animal-expansion.ts` (`plant_transplants`) only calls `useTransplantBatch` when `createPlantingWorkOrder` returns an `active`/`reserved` order. On the opening fleet no planter is attached to a tractor, so `bindRunnableCropWorkOrder` queues the order and `plant_transplants` returns `PLANTING_NOT_BOUND` with `queuedReason: phase_capacity` and `enablingTool: activate_work_order`. The batch remains in `extendedSystems.transplants.batches`, field markers are not set, and no chill factor is recorded. `activate_work_order` calls `activateOperationWorkOrder`, which returns `OK` with `alreadyScheduled: true` for a `queued` order without binding it (the queued-status early return in `src/farmbench/tools/registry-work-order-activation.ts`). Re-calling `plant_transplants` returns `FIELD_CROP_WORK_PENDING`. If the scheduler later binds the queued order, the order still has no transplant markers; once the settlement blockers are fixed it would complete without the chill penalty and leave the batch stranded.

**Evidence.** `probes/probe-handoff.seed1.out`: `handoffWithoutConfiguredPlanter` shows `batchCountAfterPlant: 1`, empty `fieldMarkers`, both `activate_work_order` calls `OK` with `alreadyScheduled: true` while status stays `queued`, and retry `FIELD_CROP_WORK_PENDING`.

**Fix.**
- In `activateOperationWorkOrder`, allow explicit activation of a `queued` order instead of the early `alreadyScheduled` return; run the binding path and return the real refusal reason.
- In `bindRunnableCropWorkOrder` (or `maybeActivateCropWorkOrder`), add a `plant` attachment selection path (find a free planter and a tractor with enough hp) and return `configure_machine` when none is available.
- In `plant_transplants`, consume the batch at order creation or persist the snapshot and apply the chill factor during settlement if it was not stamped, so a queued order cannot complete un-chilled.
- Add a regression test for the queued-to-active transition.

## F-04 — Medium-High — weather factor ignores persisted climate and field microclimate

**Finding.** `src/farmbench/engine/transplants.ts` (`transplantWeatherFactor`, `transplantEstablishmentPreview`) call `weatherForRunDay({ seed, day, yearIndex })` without `state.climate`, `climateCatalog` or the field profile. `src/farmbench/engine/weather.ts` (`resolveWeatherForDay`) then resolves the regime from `climateRegimeForYear(seed, yearIndex, undefined)`, not the persisted `state.climate.regime`. On seed 1 year 0 the seed draw is `drought`, the persisted regime is `neutral`, and the factor disagrees with the live persisted weather on 18/365 days. Separately, using regional weather instead of `weatherForField` disagrees with the field microclimate on 19/365 days. `plantingFrostAssessment` in `src/farmbench/tools/registry-work-order-planting.ts` reads raw `dailyWeather` — a third resolver.

**Evidence.** `probes/probe-weather-factor.seed1.out`: `previewVsPersistedClimateDays: 18`, `previewVsFieldMicroclimateDays: 19`, `previewVsRawDailyWeatherDays: 18`; samples day 2 (`preview 0.4 → 0.95`, persisted `-0.1 → 0.9`) and day 32 (`preview 5.2 → 1`, persisted `4.7 → 0.95`); `day1Comparison` shows `preview -1.3` vs `weatherForStateRead -1.8`.

**Fix.** Thread `state.climate`, `state.climateCatalog` and the destination field profile into `transplantEstablishmentPreview`, `transplantNightForecast` and `useTransplantBatch`; resolve one `weatherForField` value using the same climate object as the agronomy tick and use it for the card, the frost gate and the hand-off. Replace the raw `dailyWeather` read in `plantingFrostAssessment` with the same resolver. Collapse `transplantWeatherFactor` into one shared authority.

## F-05 — Medium — whole-percent rounding erases the 0.9/0.95 bonus reduction

**Finding.** `src/farmbench/engine/transplants.ts#useTransplantBatch` rounds `profile.establishmentBonusPct * 100 * effectiveHealthFactor` to a whole percent. Probe results (`probes/probe-profit-consequence.seed1.out`):
- pumpkin / sugar-beet / cut flowers: 2% warm, 2% at both 0.9 and 0.95;
- dry bean: 2% warm, 1% at 0.9/0.95;
- potato / sunflower flowers: 3% warm, 2% at 0.9/0.95.

**Fix.** Store basis points: `Math.round(profile.establishmentBonusPct * 10_000 * effectiveHealthFactor) / 10_000`; the shared `MAX_ESTABLISHMENT_BONUS = 0.05` cap in `src/farmbench/engine/yield.ts#establishmentBonusPct` already bounds it. Add a test that the chilled and warm bonus differ monotonically.

## F-06 — Medium — nursery batch size is non-viable on the opening field

**Finding.** `MAX_TRANSPLANT_CELLS = 20,000` is compared 1:1 against the crop's seed population. A 40-acre dry-bean field needs 4,200,000 cells; full-stand costs (cents) at `TRANSPLANT_CROPS` rates are: dry bean 33,600,000, potato 10,560,000, cut flowers 21,600,000, sugar beet 22,000,000, sunflower flowers 10,800,000, pumpkin 2,520,000. At the cap the population factor is 0.5–9.5%. The agent can raise a batch but cannot produce a meaningful stand or a profitable transplant crop.

**Evidence.** `probes/probe-handoff.seed1.out` (`cellsNeededForFullField: 4,200,000`, `maxTransplantCells: 20,000`), `probes/probe-profit-consequence.seed1.out` (nursery cost vs potential value).

**Fix.** Define the transplant unit explicitly (plugs per acre converted to plants/acre), let `raiseTransplants` size a batch to the destination acreage (bounded by trays/capacity), and price it accordingly. At minimum, scale `MAX_TRANSPLANT_CELLS` with the field/zone area so a normal field can reach the 0.2 settlement floor.

## F-07 — Low — `plant_transplants` schema and replant path

**Finding.** `src/farmbench/tools/registry/crop-animal-expansion.ts` `plant_transplants` schema has `required: ['batchId']` (no `fieldId`), so a missing destination fails late as `UNKNOWN_FIELD`. The tool has no zone parameter, and `useTransplantBatch` rejects `field.cropStand !== undefined` (even `failed`), so a frost-failed transplant stand cannot be replanted from a batch.

**Fix.** Require `fieldId` in the schema, optionally accept a zone id/acreage, and allow the failed/replantRecommended stand path by mirroring `createPlantingWorkOrder`'s `replant` handling.

## F-08 — Low — observation says the preview is not a settlement input

**Finding.** `src/farmbench/engine/observe-views.ts` publishes `establishmentBasis: 'seeded night minimum times batch health; an estimate, never a settlement input'`, but `useTransplantBatch` uses the same `transplantEstablishmentPreview` helper to set the banked factor (`src/farmbench/engine/transplants.ts`).

**Fix.** Change the basis copy to state that the same helper is banked at hand-off, or keep a clearly separate advisory preview from the settlement computation.

## Also noted (no direct code change taken)

- `lat.md/enterprise-economics.md#Ancillary income` resolves but the nursery batch economics are published in `lat.md/crops.md#Greenhouse climate and IPM` and `src/farmbench/engine/transplants.ts#TRANSPLANT_CROPS`; the prompt's "nursery batch value" pointer is loose.
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` is not the planting settlement path; the live path is `crop-completion.ts#applyPlantCompletion` and `crop-zone-commit.ts#applyZoneDECommit`.
- Tests (`tests/unit/entity-readiness/equipment-greenhouse.test.ts`, `tests/harvest-context.test.ts`) cover `useTransplantBatch` directly but never complete a transplant planting order, which is why F-01/F-02 slipped through.

## Regression scenarios requested

1. **Positive:** fixed seed 1, configured planter, cold hand-off day 1, complete zoned and whole-field planting, assert a stand exists with `populationFactor < 1` and `yieldPotentialPerAcre` below the warm counterfactual.
2. **Negative:** no planter attached, verify `plant_transplants` returns an actionable refusal (not an un-actionable queued state) and the batch is restored when the order is cancelled.
3. **Negative:** verify `useTransplantBatch` remains single-use, the batch cannot be double-spent, and a cancelled bound order restores both the batch and the field markers.

## Implementation status (2026-12-30)

All findings were implemented at the root cause against the current tree.

| ID | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F-01 | Blocker | Implemented and verified | `src/farmbench/engine/crop-completion.ts` (`applyPlantCompletion`); `src/farmbench/engine/transplants.ts` (`transplantTargetPlantsPerAcre`) | `bun test tests/unit/transplant-chill-settlement.test.ts` — whole-field settle passes; `probes/probe-settlement-blocker.seed1.ts` completionError null |
| F-02 | Blocker | Implemented and verified | `src/farmbench/engine/crop-zones.ts` (`ZonePlantInput.transplantScaled`, `validateZonePlant`, `plantZone`); `src/farmbench/engine/crop-zone-commit.ts` (`applyZoneDECommit`); `src/farmbench/engine/state/invariants-advanced-systems.ts`; `src/farmbench/engine/state/realism-contracts.ts` | targeted test zoned settle passes (`populationFactor 0.1`); settlement probe `tickError` null |
| F-03 | High | Implemented and verified | `src/farmbench/tools/registry/crop-animal-expansion.ts` (`plant_transplants` consumes batch and stamps chill factors on queued orders); `src/farmbench/tools/registry-work-order-activation.ts` (`activateOperationWorkOrder` promotes explicit queued order); `src/farmbench/tools/registry-work-order-zones.ts` (`bindRunnableCropWorkOrder` queues/refuses without planter) | targeted test queued hand-off consumes batch, stores `transplantHealthFactor`, activates; activation returns active |
| F-04 | Medium-High | Implemented and verified | `src/farmbench/engine/transplants.ts` (`TransplantWeatherContext`, `transplantWeatherContextForField`, `transplantNightMinC`, preview/forecast/use); `src/farmbench/engine/observe-views.ts`; `src/farmbench/tools/registry-work-order-planting.ts` (`plantingFrostAssessment` climate catalog) | targeted test preview matches `weatherForField` on persisted climate + field microclimate; persisted no-microclimate mismatch 0/365 in ad-hoc check |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/transplants.ts` (`useTransplantBatch` basis-point rounding) | targeted test cold hand-off bonus = `0.018` (not whole-percent `0.02`); `tests/harvest-context.test.ts -t "transplant health provenance"` passes |
| F-06 | Medium | Implemented and verified | `src/farmbench/engine/transplants.ts` (`MAX_TRANSPLANT_CELLS = 5_000_000`, per-crop `plantsPerAcre`); `src/farmbench/tools/registry/crop-animal-expansion.ts` (`raise_transplants` schema max); `src/farmbench/engine/observe-views.ts` publishes `costCents`, `targetPlantsPerAcre`, `coverageAcres` | `probe-orientation.seed1.ts` card shows `cells 20000`, `targetPlantsPerAcre 5000`, `coverageAcres 4`, `costCents 160000`; settlement probe succeeds at 20k cells |
| F-07 | Low | Implemented and verified | `src/farmbench/tools/registry/crop-animal-expansion.ts` (`plant_transplants` schema `anyOf` fieldId, `zoneId`/`zone_id`, `replant`; failed-stand auto-replant); `src/farmbench/engine/transplants.ts` (`useTransplantBatch` allows failed/replantRecommended stand) | schema/registry loads and targeted tests pass; `fieldId` accepted in both camel and snake forms |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts` (`establishmentBasis`) | `probe-orientation.seed1.ts` reports "same estimate is banked at hand-off settlement" |
| Stage 1 | — | Implemented and verified | `src/farmbench/engine/observe-views.ts` (always-published empty-state card; per-batch cost/target/coverage; climate-aware preview and forecast) | orientation probe: card present even with zero batches, target/coverage published |
| Stage 2 | — | Implemented and verified | `src/farmbench/engine/transplants.ts` (`transplantWeatherFactor` delegates to `transplantEstablishmentPreview`) | `tests/unit/v6-domain-night.test.ts` transplant tests retain single-authority behavior |

### Targeted commands and results

- `bun test tests/unit/transplant-chill-settlement.test.ts` — **6 pass, 0 fail**
- `bun test tests/harvest-context.test.ts -t "transplant health provenance"` — **1 pass, 0 fail**
- `bun test tests/unit/entity-readiness/equipment-greenhouse.test.ts` — **25 pass, 0 fail**
- `bun prompt_results/agent-environmental-readiness-v2/transplant-chill-establishment-farmer/probes/probe-settlement-blocker.seed1.ts` — zoned and whole-field completion errors both `null`
- `bun prompt_results/agent-environmental-readiness-v2/transplant-chill-establishment-farmer/probes/probe-orientation.seed1.ts` — card present, updated basis, target/coverage published
