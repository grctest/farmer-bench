# Stage 3 — Application mechanics

## Scope

Verify `seedPopulationForCrop`/`seedRateSeedsPerAcre` set population and `varietiesForCrop`/`rankVarieties` change the crop. The application must change real stand/crop state with the published rate and units, not just a notice.

## Verdict

**Partially functional.** Seed units become a persisted `populationFactor` and `yieldPotentialPerAcre`, variety traits become persisted stand fields, and inventory is consumed at most once. However, the seed-lot quality factor is dropped when the lot is fully consumed or unnamed (F-S1), and the default zoned path never persists `targetPopulationPerAcre` (F-S3).

## Evidence matrix

| Gate | Claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|---|
| Exposed | `plant_field` registered once, domain `field_work`, phase `*`, order 11 | `src/farmbench/tools/registry/field-work.ts:255` | source-verified | Pass |
| Exposed | Closed schema admits `field_id`/`crop`/`seed_units` (required) plus variety aliases | `registry.ts#REQUIRED_TOOL_ARGS` (`plant_field`); `fallbackArgKeysFor` | source-verified | Pass |
| Reachable | Requires a field, a catalog crop, a seed SKU in inventory (when catalog present) | `createPlantingWorkOrder` (`registry-work-order-planting.ts:668`); `requireSeedInventoryForPlantOrder` (`input-market.ts:1420`) | source-verified | Pass |
| Executed | Zoned vs legacy path dispatch | `createPlantingWorkOrder` → `createZonedPlantingWorkOrder` (`:1861`) when `field.zones` exists | source-verified | Pass |
| Executed | Seed inventory consumed once | `consumeSeedInventoryForPlantOrder` (`:1490`), work-order id recorded on `extendedSystems.inputMarketSeedConsumption` | source-verified | Pass |
| Executed | Scheduler dispatch consumes queued seed once | `scheduler/index.ts:1470` then `seedSettled: true` (`:1500`) | source-verified | Pass |
| Executed | Population computed from seed units and catalog rate | `seedPopulationOutcome` (`registry-work-order-planting.ts:120`); `seedRateSeedsPerAcre` (`seed-populations.ts:203`) | source-verified | Pass |
| Executed | Variety validated against crop and persisted | `createPlantingWorkOrder` (`:805-850`); `varietyEffect` `{varietyId, varietyYieldFactor, varietyGddTarget}` | source-verified | Pass |
| Effective | Yield potential changes with population and variety | `applyPlantCompletion` (`crop-completion.ts:785`) → `yieldPotential` (`yield.ts:19`); `varietyYieldFactor` and `populationFactor`; `crop-zones.ts#plantZone` (`:503`) | source-verified | Pass |
| Effective | GDD target changes with variety (clamped ±10%) | `resolveVarietyTraits` (`crop-completion.ts:415`); `clampVarietyGddTarget` (`:771`) | source-verified | Pass |
| Effective | Seed-lot germination/vigor/storage/age/untested-saved feeds establishment | `seedLotEstablishmentFactor` (`crop-completion.ts:226`) called at `:873` / `crop-zone-commit.ts:1182` | source-verified | **Fail** in the live path (F-S1) |
| Effective | Zoned path persists stand target population | `crop-zone-commit.ts:1182-1320`; `crop-zones.ts#plantZone` accepts `targetPopulationPerAcre` but caller never passes it | source-verified | **Fail** (F-S3) |
| Observable | `plant_field` returns population/seed warnings, ranked varieties (legacy path), seed source | `registry-work-order-planting.ts:1800-1840` | source-verified | Pass (ranked list only on legacy path; `get_variety_ranking` covers both) |
| Settled | Stand persists across tick/year and feeds harvest | `createCropStand` (`phenology.ts#createCropStand`); `applyPlantCompletion` writes `field.cropStand` | source-verified | Pass |
| Repeatable | Duplicate plant is refused; replant allowed only on failed stand | `FIELD_OCCUPIED` (`registry-work-order-planting.ts:850`); `FIELD_CROP_WORK_PENDING` (zoned); `replant` gate | source-verified | Pass |

## Trace

1. **Handler.** `plant_field` (`field_work.ts:255`) checks perennial block and herbicide plant-back, then calls `createPlantingWorkOrder` (`registry-work-order-planting.ts:668`).
2. **Catalog resolves the crop.** `crop` must exist in `context.catalog.crops.crops`, else `UNKNOWN_CROP`; crop must be priceable (`UNPRICED_CROP`) and supported (`UNSUPPORTED_CROP`).
3. **Variety gate.** `varietyId` is looked up in engine `varietiesForCrop(crop.id)` and catalog `varieties.varieties` (crop-id match, with the documented `corn_early` → `corn` exception). Unknown → `UNKNOWN_VARIETY` with the available list. A matching variety produces `varietyEffect` with `varietyYieldFactor` (`yield_potential_pct/100` or engine `yieldPotentialFactor`) and `varietyGddTarget` (catalog GDD × `1 + maturity_offset_days/100`, clamped ±10% at settlement).
4. **Population.** `seedRate = effectivePlantingSeedRate(crop)`; `seedRateSeedsPerAcre(crop.id, rate)` converts to seeds/ac; `targetUnits = seedRate.quantity × acres`; caller `seedUnits` gives `popFactor = min(1, seedUnits / targetUnits)` with a hard floor of `0.2` (`seedPopulationOutcome`). `seedUnits` must be an integer when a catalog season applies (`!Number.isSafeInteger` → `VALIDATION_ERROR`).
5. **Inventory gate and consumption.** With `context.catalog` present (normal provider run) `requireSeedInventoryForPlantOrder` requires real `seed-<crop>` (or `seed-<crop>::<variety>`) lots covering `seedUnits`, else `INSUFFICIENT_INVENTORY` with `enablingTool: order_input`. On binding (`maybeActivateCropWorkOrder(..., {requireRunnable:true})`) `consumeSeedInventoryForPlantOrder` draws down the lots, records the work-order id, and removes emptied lots. A queued order is consumed by the scheduler at dispatch.
6. **Completion.** `applyPlantCompletion` (whole field) and `applyZoneDECommit` (zoned) recompute `expectedPopulationFactor` and reject mismatched effect data (`TypeError`), then call `createCropStand` with `populationFactor`, `seedQuality`, `gddTarget`, `varietyId`, `sensitivities` (drought/disease reweighted from `resolveVarietyTraits`) and `yieldPotentialPerAcre = yieldPotential(...) × varietyYieldFactor`.
7. **Persisted state.** `field.cropStand` (whole field) or `zone.cropStand` (zoned), `field.populationFactor`, `job status`, `inventory`, `extendedSystems.inputMarketSeedConsumption.workOrderIds`, `state.ledger`.
8. **Invariants.** `assertStateInvariants` checks plant work-order `seedUnits > 0`, `0 < populationFactor <= 1`, stand `seedQuality` in 0..1, unique ids, and unique consumed work-order ids (`invariants-extra.ts:3059`).

## Findings touching this stage

- F-S1 (High) — seed-lot quality is resolved from live inventory after the consuming order has already removed an emptied lot; unnamed lots never resolve at all.
- F-S3 (Medium) — `targetPopulationPerAcre` is not carried into the zoned plant effect/commit.
- F-S7 (Low) — unzoned `plant_field` silently ignores `populationFactor`.
- F-S9 (Low) — variety traits in `crop-completion` come from the shipped JSON import, not the run's loaded catalog bundle.

