# Stage 5 — Tillage and rotation

**Scope:** `set_tillage_system`, `start_work_order operation=till`, and
`plant_field`; verify policy conflicts, residue/erosion/compaction effects,
rotation history writes, diversity/penalty calculations, and weed-pressure
feedback into quality.

**Stage result (static):** wired end to end into field quality and yield. Not
runtime-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Exposed — `set_tillage_system` | `field_work`, order 24.5, phase `M/A/E`; args `tillageSystem`/`system` in `{no_till, strip_till, reduced, conventional, ridge}` | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `tillage-policy.ts#isTillageSystem` | source-verified |
| Exposed — `start_work_order operation=till` | `scheduler`, order 11, phase `M/A/E`; `depthCm` 0.1–20, `passes` 1–3 in the tool schema | `scheduler.ts#schedulerToolEntries` | source-verified |
| Exposed — `plant_field` | `field_work`, order 11, phase `*`; rotation policy arg, carryover plant-back gate | `field-work.ts#fieldWorkToolEntries` | source-verified |
| Reachable | all three are admitted; `till` requires a till-capable machine and operator; `plant_field` requires seed inventory | `availableToolsForState`; `createPlantingWorkOrder` | source-verified |
| Policy conflicts | `tillageSystemForbids`: `strip_till`/`no_till` forbid `till`/`plow`, `ridge` forbids `plow`; `createOperationWorkOrder` returns `TILLAGE_SYSTEM_CONFLICT` with `tillageConflictReason` | `src/farmbench/engine/tillage-policy.ts#tillageSystemForbids`, `#tillageConflictReason`; `registry-work-orders.ts#createOperationWorkOrder` | source-verified |
| Residue / erosion / compaction | `tillagePolicySettlement` decays residue (`TILLAGE_RESIDUE_DECAY_PER_TICK` scaled by retention) and slowly relieves compaction; `TILLAGE_POLICIES` sets fuel/erosion/residue/compaction multipliers; tick uses `erosionLossKgHaPerYear * erosionMultiplier` | `tillage-policy.ts#tillagePolicySettlement`, `#TILLAGE_POLICIES`; `src/farmbench/engine/agronomy-field-weather.ts`; `agronomy.ts` | source-verified |
| Till completion | `applyFieldOperationCompletion` till branch: `compactionAfterPass`, policy retention, `tillWeedMultiplier` (0.6–1), phosphorus retention, seedbed stamp, deep-till reach, lime incorporation; also clears a failed stand | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified |
| Weed-pressure feedback | till multiplies `field.weedSeedbank` by `weedMultiplier`; `soilMemoryYieldFactor` prices seedbank/carryover into `physicalQuality`; `refinedRotationQualityFactor` multiplies by `1 − 0.04 * rotationWeedPressure` | `crop-operations.ts`; `src/farmbench/engine/yield.ts#soilMemoryYieldFactor`; `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`, `#rotationWeedPressure` | source-verified |
| Rotation acceptance | `rotationAcceptance` never refuses by default (`accepted: true`, `penaltyFactor` floor 0.7; interval shortfall ≤ 0.12, consecutive −0.04/season capped −0.15); with `policy: 'strict'` returns `ROTATION_REJECTED` | `src/farmbench/engine/field-history.ts#rotationAcceptance`; `plant_field` wrapper (`rotationPolicy`) | source-verified |
| Rotation history writes | `withPlantingHistoryQuality` writes `field.initialQuality = plantingRotationQuality(...)` and appends a history record once per crop-year (`withFieldHistoryOncePerCropYear`) | `field-history.ts#plantingRotationQuality`, `#withPlantingHistoryQuality`; `registry-work-order-planting.ts` | source-verified |
| Diversity / penalties | `rotationDiversityIndex` (0 monoculture, 1 all-distinct, `undefined` for empty); `refinedRotationQualityFactor`: consecutive-crop −3%/year (floor 0.86), 3+ same crop ×0.98, potato/sugar-beet repeat ×0.96, legume predecessor ×1.02, pathogen ×(1−0.08p), weed ×(1−0.04p), clamped 0.72–1.05 | `field-history.ts#rotationDiversityIndex`; `crop-quality.ts#refinedRotationQualityFactor` | source-verified |
| Scheduler/Night caller | planting history written on `plant_field`; agronomy uses `field.fieldHistory` in `refinedRotationQualityFactor` each tick | `registry-work-order-planting.ts`; `agronomy.ts` | source-verified |
| Persisted state | `field.tillageSystem`, `residueKgHa`, `compaction`, `deepCompaction`, `rootingDepthCm`, `field.fieldHistory` (4-season bound), `deepCompaction`, `erosionLossKgHa` | `field-state.ts`; `field-history.ts` | source-verified |
| Invariants | history bounds and `assertFieldChemicalState` for seedbank/carryover | `invariants.ts` | source-verified |
| Observation/alert | `get_field_status`: `compaction`, `seedbedPrepared`, `erosionLossKgHa`, `rotationPathogenPressure`, `weedRisk`; `tillageSystem` visible in the field record | `observability.ts`; `observe.ts` | source-verified |
| Ledger/NAV | till fuel/wear via `postWorkOrderCosts`; seedbed/quality flow into harvest grade and lot value | `scheduler/index.ts#postWorkOrderCosts`; `harvest.ts#harvestGrade` | source-verified |

## Trace notes

- **Tillage policy reaches the tick.** `tillagePolicySettlement` is invoked in
  `agronomy-field-weather.ts` for every managed field and feeds residue and
  compaction back into soil physics and the quality product.
- **Rotation quality is a persistent yield/quality factor.** It is folded into
  `managementQuality`, which is part of daily `cumulativeQuality` and therefore
  the harvest yield and grade, not a display-only number.
- **`rotationWeedPressure`** reads a sorted history tail: `sameCropStreak * 0.1
  + 0.08` for corn/corn_early `− 0.05` if the preceding legume; clamped 0..1.
  It is multiplied by 0.04 into `refinedRotationQualityFactor`.

## Gaps

- `rotationDiversityIndex` is advisory (`rotationDiversityAdvisory`) and is not
  read by `refinedRotationQualityFactor`; the quality path uses the consecutive
  and weed/pathogen terms instead. Noted, not a defect.
