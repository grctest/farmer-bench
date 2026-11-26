# Stage 3 — Application mechanics — `fertilizer-n`

`fertilise_field` creates a bounded work order; on completion `applyFertilizerWorkOrder` converts the rate to kg/ha via `fertilizerNutrientApplication` and calls `applyNutrients`, mutating real soil nitrogen and nitrate pools with split-N and incorporation efficacy, plus pH drift. This is state mutation, not a notice.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Work order validates catalog fertilizer product, lb unit, `isFertilizerProductId` | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder:841-866 |
| Inventory reservation checks available lb incl. outstanding orders | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts:1157-1183 |
| `applyFertilizerWorkOrder` calls `fertilizerNutrientApplication` then `applyNutrients` | source-verified | PASS | src/farmbench/engine/crop-operations.ts:259-274 |
| `applyNutrients` writes `nitrogenKgHa` and nitrate/ammonium pools via `applyNutrientFlux` | source-verified | PASS | src/farmbench/engine/soil.ts#applyNutrients:636-645, #applyNutrientFlux:697-738 |
| Split-N efficacy and surface-urea incorporation loss change delivered N | source-verified | PASS | src/farmbench/engine/crop-operations.ts:246-258; src/farmbench/engine/nutrient-timing.ts#splitNitrogenEfficacy:206 |
| Synthetic N acidifies pH (floor 4.5) | source-verified | PASS | src/farmbench/engine/crop-operations.ts:275-283 |
| Completion consumes inventory and posts `fertilizer`/`inventory` ledger lines | source-verified | PASS | src/farmbench/engine/crop-operations.ts:284-299 |

## Full trace

- **Public tool/action + exact schema.** `fertilise_field` with required field/product/rate alternatives; optional `growthStageAtApplication` (`pre_plant`/`side_dress`/`top_dress`), `incorporationPlanned`, `machineId`, `operator`, `zoneId`/`zones`, `uniformityPct`, `wornSpreader`.
- **Registration/availability.** Field-work domain, phase M/A/E, single registration (`field-work.ts:364`), provider-visible.
- **Handler.** `createFertilizerWorkOrder` (`registry-work-orders.ts:829-1244`) → `maybeActivateCropWorkOrder` (`registry-work-orders.ts:1928`). Without machine/operator the order stays `proposed` with an activation path, not silently executed.
- **Engine mutation.** `applyFertilizerWorkOrder` (`crop-operations.ts:191`) at scheduler completion; N retention via `fallNitrogen.retentionFactor` passed as `nitrogenRetentionFactor`; `applyNutrients` mutates soil pools.
- **Scheduler/Night caller.** `standardSystemNames` puts `scheduler` before `agronomy` (`systems.ts:144-162`); completion at `crop-completion.ts#applyCropWorkOrderCompletion:2361`.
- **Persisted state/invariants.** `field.soil.*`, `workOrders[].status/effectData.lastProgressTick`, inventory, ledger; invariants at `invariants.ts:715-730`.
- **Observation/alert.** `get_fertilizer_applications`, `get_field_status`.
- **Ledger/NAV.** Inventory book value consumed at completion (`consumeFertilizerInventory:484`); crop value from persisted soil via `crop-nutrients.ts`.
- **Exact source symbols.** `fertilizer.ts#fertilizerNutrientApplication:32`; `soil.ts#applyNutrients:636`, `#applyNutrientFlux:697`; `crop-operations.ts#applyFertilizerWorkOrder:191`, `#consumeFertilizerInventory:484`; `nutrient-timing.ts#splitNitrogenEfficacy:206`.
- **Evidence class.** Source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS (inventory + qualified machine/operator or queued). Executed PASS. Effective PASS (real soil mutation). Observable PARTIAL. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — application is source-verified to mutate soil; runtime not probed.
