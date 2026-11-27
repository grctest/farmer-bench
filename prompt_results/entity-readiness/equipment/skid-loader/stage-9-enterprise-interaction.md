# Stage 9 — Interaction with storage/handling or the enterprise it serves

**Stage verdict: Not functional.** The loader's advertised output — construction that restores fixed assets and thereby protects stored grain — is not simulated. `construct` work orders cannot target a structure and have no completion effect (`SL-001`), and `repair_structure` is a standalone cash-for-condition tool with no machine or work-order consumer (`SL-002`). The downstream spoilage read and contractor fallback are wired. Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `repair_structure` is a real consumer of a loader-bound construction job | `tools/registry/machinery-repair.ts#repair_structure:300-393` (no `machineId`/`workOrderId`); `tools/registry-work-orders.ts#createOperationWorkOrder:184-420` (field-only); `engine/crop-operations.ts#applyFieldOperationCompletion:1000+` (no construct case); `engine/scheduler/work-orders.ts#completeWorkOrder:1100-1112` | source-verified | Effective | **Fail** (`SL-001`, `SL-002`) |
| Structure repair restores condition and resale | `machinery-repair.ts:328-369`; `engine/infrastructure-assets.ts#applyStructureWeatherDamage:343-404` (single write-down authority) | source-verified | Effective | Pass for direct tool use |
| Failed bin/silo raises spoilage by 0.25 each | `engine/infrastructure-assets.ts#FAILED_BIN_SPOILAGE_STEP:303`, `#failedStorageSpoilageFactor:306-311`; consumed by `engine/finance/household-night.ts` and `engine/market-system.ts:308` | source-verified | Effective | Pass |
| `storageCapacityAvailable` provides downstream read | `engine/storage-logistics.ts#storageCapacityAvailable:229-234` | source-verified | Observable | Pass (helper has storage-tool callers) |
| `hire_contractor` provides fallback | `tools/registry/machinery.ts#hire_contractor` (in `machineryToolEntries`), `engine/contractor-capacity.ts#bookContractor`; availability predicate `registry.ts:510` (`externalLaborAllowed`) | source-verified | Reachable | Pass |
| No structure is repaired by work the loader never performed | current code | source-verified | Effective | **Fail** (`SL-002`) — any agent with cash can call `repair_structure` without buying, activating or completing any loader work |

## Full end-to-end trace

- **Public tool / exact schema:** `repair_structure` (`domain: machinery`, `action: repair_structure`, `phase: M/A/E`, generated schema admits `structureId`/`structure_id`, `conditionGain`); `sell_structure` (`tools/registry/structures.ts:59-195`); `start_work_order` with `operation: 'construct'` (schema `#start_work_order`); `get_structure_status` (`tools/registry/infrastructure.ts:227,243`); `manage_storage` and `hire_contractor`. Validation `runner/tool-validation.ts#validateToolArgs`; aliases `registry-types.ts#normalizeToolArgKeys`.
- **Registration / availability:** `repairToolEntries` at `tools/registry/machinery.ts:635`; `structuresToolEntries` (`registry/structures.ts:59`); `infrastructureToolEntries` (`registry/infrastructure.ts:71`); all unique in `TOOL_REGISTRY` (`registry.ts:380-441`).
- **Handler:** `repair_structure` looks up structure by id, applies `conditionGain`, computes `costCents = structure.resaleValueCents * gain / 100` (`:340-346`), writes `condition`, `resaleValueCents`, `fullResaleValueCents`, clears `stormDamagePct` only at full condition (`:347-369`), posts `repairs`/`cash` (`:370-388`). No machine or work-order argument exists. `start_work_order` stores `fieldId`, not `structureId` (`registry-work-orders.ts:192-196,375-391`).
- **Engine mutation:** `state.structures` only from `repair_structure`; `state.workOrders` from construct order; `state.inventory`/`state.structures` spoilage from storage seams. No code path writes `state.structures` from a completed work order (`grep` of work-order tools and scheduler shows no `structureId` or `repair_structure` reference).
- **Scheduler / Night caller:** `runScheduler` → `applyFieldOperationCompletion` (`scheduler/index.ts:1623-1629`) → no `construct` branch; `applyCropWorkOrderCompletion` only when `effectData !== undefined` (`:1660-1691`). `completeWorkOrder` releases bindings only. Night structure wear is `engine/finance/household-night.ts#structuresWearNight`; storm write-down `infrastructure-assets.ts#applyStructureWeatherDamage`.
- **Persisted state + invariants:** structure condition/resale and bin-prep clocks validated (`invariants.ts:342-368,370-436,906`); storage occupancy bounded; loader id unique (`:795`).
- **Observation / alert:** `get_structure_status` names `repair_structure` as enabling tool (`registry/infrastructure.ts:227,243`); `structure` NAV bucket in `scoring.ts:465,511`; no observation connects a construct order to a structure.
- **Ledger / NAV settlement:** `repair_structure` posts real cash and raises structure resale; `auctionSettlement` (3% + 15,000¢) used by `sell_structure` (`structures.ts:106-110`); scoring prices `fullResaleValueCents` with one condition write-down (`scoring.ts:254-270,311-319`).
- **Callers / rollback / duplicates / units:** `repair_structure` has exactly one registry consumer; `failedStorageSpoilageFactor` has live Night and sale-side callers; `storageCapacityAvailable` has storage-tool callers; `hire_contractor` gated by `externalLaborAllowed`. Rejection codes `UNKNOWN_STRUCTURE`, `STRUCTURE_AT_FULL_CONDITION`, `INSUFFICIENT_CASH` are non-destructive.

## Finding references

- `SL-001` (Critical) — construct orders have no structure target/effect.
- `SL-002` (High) — `repair_structure` ignores loader work entirely.
