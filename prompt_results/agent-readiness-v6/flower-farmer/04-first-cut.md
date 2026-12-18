# Stage 4 — First cut

**Audit config (all rows below):** seed `1` (recorded, **not executed**), ruleset `realism_v1`, opening scenario `standard`, horizon 365 days / 1,460 ticks. Runtime behavior **not re-probed**.

**Stage verdict: Fully functional (source-verified technical support).** A whole-field `harvest_field` work order on a flowering flower stand inside a catalog cut window settles into a `bunch` inventory lot with a unique provenance id, a state-derived florist grade, a per-cut labour posting, and a stand reset that keeps the field open for the next cut.

## Evidence matrix

| Claim | Public tool / action | Registration & availability | Handler / engine mutation | Scheduler / Night caller | Persisted state & invariant | Source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Harvest work order accepted | `harvest_field` | `REQUIRED_TOOL_ARGS.harvest_field = [['field_id','fieldId']]`, phase `M/A/E`, single entry | `createHarvestWorkOrder` binds header/operator or queues; `applyCropWorkOrderCompletion` routes flower ids to `applyFlowerHarvestCompletion` | `runScheduler` completion | `state.workOrders` | `tools/registry.ts#REQUIRED_TOOL_ARGS` (515); `engine/crop-completion-harvest.ts:637-646` | source-verified |
| Readiness re-check at completion | (completion) | — | `flowerStandHarvestReady` requires stage `flowering`, `cutsThisYear < expectedCutsPerYear`, and a catalog window on the completion day; throws if not | completion path | stand `flowerCutting` | `engine/phenology.ts#flowerStandHarvestReady` (402); `engine/flower-contract.ts#flowerHarvestReady` (130); `engine/crop-completion.ts:1402-1412` | source-verified |
| Correct stand fraction & bunch unit | `harvest_field` | — | `yieldPotentialPerAcre` divided by `expectedCutsPerYear` at planting; completion multiplies `harvestedYieldPerAcre × field.acres` and mints `unit: FLOWER_SALE_UNIT` | — | lot `unit`, `quantity` (integer bunches) | `engine/crop-completion.ts:1109-1115,1562-1571`; `engine/flower-contract.ts#FLOWER_SALE_UNIT` (25) | source-verified |
| Unique provenance lot | (completion mint) | — | `harvestToInventory({ id: 'FL-${order.id}', ... })`; each work order id is unique, so each cut lot is unique; zoned path appends `-cutN` | — | `state.inventory[].id` uniqueness validated by invariants | `engine/crop-completion.ts:1591-1612`, `harvestToInventory` (`engine/harvest.ts#harvestToInventory` 808); `engine/crop-zones.ts:1345-1398` | source-verified |
| Grade / cooling from persisted truth | (completion mint) | — | `harvestQualityOverlay` → `evaluateFlowerQuality`; `flowerCoolingGate` stamps holding temp/RH; grade must be a `FLOWER_GRADES` member or completion throws | — | `lot.storageQuality.flowerQuality`, `grade`, `holdingTempC/RhPct` | `engine/crop-completion.ts:1447-1549,1550-1561` | source-verified |
| Per-cut hand labour / PPE | (completion posting) | — | `postFlowerCutLabour` books once per crop-year-cut key (field/zone scoped), refuses on missing crew/PPE with named enabling tool; owner fallback requires `flowerCutPPEStocked` | Night labour system | `extendedSystems.flowerCutLabour.postings`, ledger `labor` debit | `engine/labor.ts#postFlowerCutLabour` (253), `#flowerCutHoursValueFactor` (207); `engine/labour-compliance.ts#flowerCutPPEStocked` (223); `engine/crop-completion.ts:1493-1541` | source-verified |
| No grain moisture / bushel residue | (completion mint) | — | harvest overlay stamps `moisturePct: null`, `testWeight: null`, `handlingClass: 'ornamental'`; nutrient/residue convert bunches via `flowerBunchesToPounds` | — | lot handling class, field residue kg/ha | `engine/crop-completion.ts:1550-1580`; `engine/flower-contract.ts#flowerBunchesToPounds` (87) | source-verified |
| Stand left open after first cut | (completion) | — | non-final cut resets `stage: 'planted'`, `gddAccrued: 0`, `cumulativeQuality: 1`, `cutsThisYear + 1`; only the final cut clears the stand and writes field history | — | `field.cropStand.flowerCutting.cutsThisYear` | `engine/crop-completion.ts:1613-1644` | source-verified |

## Complete trace

- **Exposed:** `harvest_field` has exactly one registry entry with required field id; the alias forms `fieldId`/`field_id` are both admitted by `REQUIRED_TOOL_ARGS` and `validationInputSchema`.
- **Reachable:** a stand planted in stage 2 reaches `flowering` (stage 3); the whole-field readiness gate is `flowerStandHarvestReady` (phenology.ts:402) using the persisted cut plan; the cooler gate (`flowerCoolingGate`) must be satisfied or the work order is **queued with the stand intact** and a `COOLING_REQUIRED` notice is raised (`crop-completion.ts:1459-1492`) — **FF-04 resolved**.
- **Executed:** `invokeTool` → work order → `runScheduler` → `applyCropWorkOrderCompletion` → `crop-completion-harvest.ts:637` → `applyFlowerHarvestCompletion`, which re-checks readiness at completion (so a booking inside a window cannot settle after it closes or after cycle exhaustion), computes `harvestQualityOverlay`, posts cut labour, and mints the lot.
- **Effective:** the minted lot is `unit: 'bunch'`, `grade: florist_a/b/c/cull`, `valueCentsPerUnit = base_price × quality.valueFactor × bookedHoursFactor` (`crop-completion.ts:1584-1590`); bushel moisture/test-weight stay null and harvest summary is written by `upsertHarvestSummary` for flower cuts (`crops.md:68`). Caller grade/price labels cannot reach the lot.
- **Observable/recoverable:** cooling refusal names `build_structure`/`repair_structure`; labour refusal names `buy_ppe`/`hire_worker` as applicable; notices are id-keyed and non-destructive; the work order remains queued rather than losing the stand.
- **Settled/durable:** ledger posts the cut labour (`labor` debit, wage liability); inventory and stand counters persist; `assertStateInvariants` and `assertHistoryAndGradedLots` validate stand cut ledger and inventory ids.
- **Repeatable:** the first cut is not terminal — the stand is reset, not cleared (line 1626-1644), enabling stages 5.

## Fix pointer

None — no first-cut finding in this pass.
