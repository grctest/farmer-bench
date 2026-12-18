# Stage 2 — Planting hand-off (real work order, no direct-seed substitution)

**Stage verdict: exposed + reachable + executed + recoverable, but NOT effective on the recorded opening** — `F102-03` (**Critical**). The hand-off is genuinely live (the prior "direct-seed substitution" finding is resolved), but a legal batch cannot satisfy the population floor on the 40-acre opening field, so no transplant can ever establish a crop there.

Recorded frame: seed `farmer-bench-audit-102` (not exercised), `realism_v1`, default opening `F-001` = 40 acres split into two ~20-acre strip zones, horizon 365 days. All claims **source-verified**.

## Complete trace

| Gate | Current reality | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | One registry entry `plant_transplants`, order `154`, domain `field_work`, action `plant_transplants`, phase `M/A/E`. Closed schema with `fieldId`/`field_id`, `batchId`/`batch_id`, `frostOverride`/`frost_override`; `required: ['batchId']`. No placeholder/shadow entry. | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (154); `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Reachable | No tool-level `available`/`prerequisite`. Handler looks up the batch (`UNKNOWN_ID`), then calls `createPlantingWorkOrder` with `{fieldId, cropId, ...frostOverride}` and `options = {transplantBatch: true, transplantCells: batch.cells, transplantBatchSnapshot: batch}`. Note: **no `zoneId`/`zones` is forwarded** — see `F102-03`. | `#cropAnimalExpansionToolEntries` (154, ~939–969) | source-verified |
| Executed | `createPlantingWorkOrder` validates the snapshot against the crop and cell count, enforces field/crop/licence/frost/plow/trafficability gates, creates a real `plant_crop` work order via `createOperationWorkOrder`, and binds it via `maybeActivateCropWorkOrder(..., {requireRunnable: true})`. `QUEUED` or non-`active`/`reserved` results return `PLANTING_NOT_BOUND` and the **original** state (no batch consumed). Only then does `useTransplantBatch` consume the batch. | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `#maybeActivateCropWorkOrder`; `#cropAnimalExpansionToolEntries` (154) | source-verified |
| Effective | On a bound order, `useTransplantBatch` banks `transplantBonusPct` (establishment bonus × effective factor) and `transplantHealthPct` (effective factor × 100) on the destination field. For zoned settlement the handler rewrites the order's `effectData` with `transplantHealthFactor` and `transplantBonusPct` instead. Result publishes `seedSource: 'transplant_batch'`. | `src/farmbench/engine/transplants.ts#useTransplantBatch`; `#cropAnimalExpansionToolEntries` (154, ~1018–1052) | source-verified |
| No direct-seed substitution | `seedCostCents: 0`, `seedSettlementRequired: false`, `seedInventoryRequired: false`, `seedExpenseCents: 0`; `createPlantingWorkOrder` returns early for `options.transplantBatch` before any provisional seed expense or inventory consumption. | `registry-work-order-planting.ts#createPlantingWorkOrder` (~1568–1590, 1614, 1668–1703); `registry-work-order-harvest`/`field-work.ts` call it without transplant options | source-verified |
| Settlement consumes persisted truth | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` reads `field.transplantHealthPct`/`field.transplantBonusPct`, multiplies `planterPopulationFactor` by health, folds the bonus into `establishmentBonusPct`, then clears both field markers so a later crop cannot reuse them. Zoned path reads `effectData.transplantHealthFactor`/`transplantBonusPct` in `src/farmbench/engine/crop-zone-commit.ts` (~837–857). | `#applyPlantCompletion` (~942–954, 1015–1019, 1226–1248); `crop-zone-commit.ts` | source-verified |
| Observable/recoverable | `PLANTING_NOT_BOUND` returns `workOrderStatus`, `queuedReason`, and `enablingTool: 'get_action_capacity'` without consuming the batch. `restoreTransplantBatchAfterAbandonedPlanting` is called on cancellation and settlement failure (`registry/scheduler.ts`, `engine/scheduler/index.ts#failCropSettlement`, `engine/scheduler/carry-over.ts`) and restores the snapshot before any stand is planted. Partial zoned completion keeps the consumed batch. | `#cropAnimalExpansionToolEntries` (154); `src/farmbench/engine/transplants.ts#restoreTransplantBatchAfterAbandonedPlanting`; scheduler call sites | source-verified |
| Settled/durable | Bound order holds the snapshot in `effectData.transplantBatchSnapshot`; `raiseTransplants` counts reserved (non-terminal) snapshot orders toward `MAX_TRANSPLANT_BATCHES`; invariants validate the seam. | `registry-work-order-planting.ts` (~1422); `#raiseTransplants` (`reservedBatchCount`); `invariants-extra.ts` | source-verified |

## The blocker (`F102-03`)

`seedPopulationOutcome` (`registry-work-order-planting.ts#seedPopulationOutcome`, shared by whole-field and zoned paths) refuses a transplant booking when:

```
popFactor = transplantCells / (targetPlantsPerAcre × bookedAcres) < 0.2
→ VALIDATION_ERROR { field: 'transplantCells',
    reason: 'transplantCells must provide at least 20% of target population',
    minimumTransplantCells: ceil(targetPlantsPerAcre × bookedAcres × 0.2) }
```

Source arithmetic on the recorded opening (whole-field zoned path; `bookedAcres = 40` because `parseZoneScope` returns whole-field when no zone key is supplied, and `plant_transplants` forwards no zone key):

| Crop | Target plants/ac (`seedRateSeedsPerAcre`) | Minimum cells for 40 ac (20%) | Hard cap `MAX_TRANSPLANT_CELLS` | Best popFactor at cap | Result |
|---|---|---|---|---|---|
| Pumpkin (most favourable) | 1.5 lb/ac × 3,500 seeds/lb = **5,250** | **42,000** | 20,000 | 20,000/210,000 = **0.095** | refused |
| Potato | 2,200 lb/ac × 8 = **17,600** | 140,800 | 20,000 | 0.028 | refused |
| Sunflower flowers | **18,000** seeds/ac | 144,000 | 20,000 | 0.028 | refused |
| Cut flowers | **45,000** seeds/ac | 360,000 | 20,000 | 0.011 | refused |
| Sugar beet | **55,000** seeds/ac | 440,000 | 20,000 | 0.009 | refused |
| Dry bean | **105,000** seeds/ac | 840,000 | 20,000 | 0.005 | refused |

Even restricting to a single ~20-acre opening zone would need 21,000 pumpkin cells (> cap). `plant_transplants` cannot select a zone at all: its schema admits no `zoneId`/`zones`, and its handler does not forward them, so `parseZoneScope` always sees whole-field scope. `define_management_zones` cannot reduce total field acreage (zone plans must fit the field), so it is not a recovery path through this tool.

**Net effect:** every `plant_transplants` call on the recorded opening returns `VALIDATION_ERROR` from `createPlantingWorkOrder`; the batch is not consumed and no work order is persisted. The strategy cannot produce an established crop, so stages 3–5 cannot be exercised end-to-end. This is source-derived and seed-independent — no runtime probe is needed to prove the impossibility.

## Evidence matrix

| Claim | Evidence class | Source | Verdict |
|---|---|---|---|
| Hand-off creates a real, bound `plant_crop` work order | source-verified | `#createPlantingWorkOrder`, `#maybeActivateCropWorkOrder` | Pass |
| No second seed lot / no direct seed | source-verified | `options.transplantBatch` early return + `seedSource: 'transplant_batch'` | Pass |
| Snapshot reserved and restorable | source-verified | `#restoreTransplantBatchAfterAbandonedPlanting` call sites | Pass |
| Hand-off is effective on the recorded opening | source-verified (arithmetic) | `#seedPopulationOutcome` + `MAX_TRANSPLANT_CELLS` + `scenario.ts` 40 ac | **FAIL — `F102-03`** |
| Zone selector reachable from `plant_transplants` | source-verified | `#cropAnimalExpansionToolEntries` (154) schema/handler; `#parseZoneScope` | **FAIL — `F102-03`** |
| Sale/ledger settlement consumes persisted transplant truth | source-verified | `#applyPlantCompletion`, `crop-zone-commit.ts` | Pass (unreachable in practice) |

## Findings touching this stage

- `F102-03` (**Critical**): source-derived in the table above. Fix and regression scenarios in [`findings-and-fixes.md`](findings-and-fixes.md).
- Prior claim "planting hand-off is not live / substitutes direct seed" is **resolved** and must not be re-reported.
