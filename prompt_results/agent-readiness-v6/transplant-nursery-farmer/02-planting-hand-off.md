# 02 — Planting hand-off

Stage question: does `useTransplantBatch` consume a real batch into
`createPlantingWorkOrder`, binding resources or queueing without silently
substituting direct seed? **Yes — the strongest stage in this audit.**

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Tool | `plant_transplants` (field_work, M/A/E, order 154): looks up batch by id (`UNKNOWN_ID` if absent), then `createPlantingWorkOrder(state,{fieldId,cropId},{transplantBatch:true, transplantCells})` (`crop-animal-expansion.ts:879-906`) | source-verified |
| Bound requirement | Work order created with `requireRunnable:true` (`registry-work-order-planting.ts:1435-1437`); `QUEUED` or non-active/reserved status ⇒ `PLANTING_NOT_BOUND`, original state returned, batch preserved (`crop-animal-expansion.ts:907-940`) | source-verified |
| No seed substitution | Transplant path sets `seedUnits = seedRate.quantity × acres` internally, `seedCostCents = 0`, `seedInventoryConsumed = null`, `seedSource:'transplant_batch'` (`registry-work-order-planting.ts:766-771,883-905,1457-1476`) — no direct-seed lot is charged or consumed | source-verified |
| Population from cells | `populationFactor = min(1, transplantCells / (targetSeedsPerAcre × acres))` (`:852-859`); unsupported population ⇒ `UNSUPPORTED_CROP` (`:832-841`) | source-verified |
| Consumption | Only after an active/reserved order exists: `useTransplantBatch` validates ready window/unoccupied field, stamps `transplantBonusPct` (max-merged) + `transplantHealthPct` when health<100, removes the batch row (`transplants.ts:284-353`; tool `:941-949`) | source-verified |
| Completion | `applyPlantCompletion` folds `transplantHealthPct` into `planterPopulationFactor` and spends/clears both markers (`crop-completion.ts:896-901,1171-1177`); scheduler cancel paths clear markers (`scheduler/index.ts:150`, `carry-over.ts:769`, `scheduler.ts:516`) | source-verified |

## Trace

Ready batch → planting work order (machine/operator bound or clean
`PLANTING_NOT_BOUND` retry) → batch consumed exactly once → field markers →
plant completion prices population/bonus from persisted markers → markers
cleared whether the order completes, is cancelled, weather-cancelled or fails
settlement. Failed/unbound attempts preserve the batch (state discarded on
the not-bound paths — no orphan order, no consumed batch).

## Residual (F102-02, Medium)

Consumption happens at *binding*, not completion: if the bound order is later
cancelled, markers are cleared but the batch row (already removed at
`transplants.ts:348`) is never restored — cells and prepaid cost are lost,
against lat.md's "failed attempts preserve the batch" framing
(`crops.md:73`). See findings.
