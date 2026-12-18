# Stage 9 — Interaction with the enterprise it serves (structures, storage, contractors)

**Stage verdict: Fully functional**

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| `repair_structure` is a real consumer of a loader-bound construct job | `src/farmbench/tools/registry/machinery-repair.ts#repair_structure` lines 522–560 (`lastConstructWorkOrderId`, `lastConstructMachineId`, `constructReady`) | source-verified | Pass (struct-spread resolved) |
| Structure repair restores condition and resale | `machinery-repair.ts` lines 588–618; `src/farmbench/engine/infrastructure-assets.ts#applyStructureConditionWrite` (line 540) | source-verified | Pass |
| Failed bin/silo raises spoilage 0.25 each | `infrastructure-assets.ts#FAILED_BIN_SPOILAGE_STEP = 0.25`, `#failedStorageSpoilageFactor` (lines 1188–1226) | source-verified | Pass |
| `storageCapacityAvailable` provides the downstream read | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`; used by refuel/unload and storage tools | source-verified | Pass |
| `hire_contractor` provides the downstream fallback | `src/farmbench/tools/registry/machinery/hire-contractor.ts`; gated by external-labor policy in `availableToolsForState` (registry.ts line 1071) | source-verified | Pass |
| No structure is repaired by a job the loader never performed | `repair_structure` requires a *complete* construct order whose id equals `structure.lastConstructWorkOrderId` and whose machine has `construct` capability | source-verified | Pass |
| Storm damage capped at 40% | `infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` (line 123) | source-verified | Pass |

## Complete loop trace

- **Exposed.** The loader's "output" is not a sale tool but a state change consumed by `repair_structure` (order 46.5, domain `machinery`) and the storage read `get_inventory`/`get_observation` (`storageCapacityAvailable` downstream). `hire_contractor` (order 72) is the fallback capacity when the loader is unavailable and external labor is allowed.
- **Reachable.** A structure repair is reachable only after `start_work_order` + `activate_work_order` produce a *complete* `construct` order on that structure, persisted as `structure.lastConstructWorkOrderId` by `applyStructureConstruction`. The bound machine must be delivered, not grounded/out-of-service/laid-up, and catalog-capable of `construct`. Without that chain the tool returns `PRECONDITION_FAILED` naming `start_work_order` and `activate_work_order`.
- **Executed.** `applyFieldOperationCompletion` (crop-operations.ts line 1605) calls `applyStructureConstruction` on the completed order, which raises `condition` by `CONSTRUCT_CONDITION_GAIN_PCT = 10`, recomputes resale from the stable full-condition basis, and stamps the construct metadata. `repair_structure` then charges from the same basis, applies `applyStructureConditionWrite`, reduces `stormDamagePct` and clears linked storage failure at full condition.
- **Effective.** A grain bin/silo that was at/below `STRUCTURE_FAILED_CONDITION_PCT` and contributing `FAILED_BIN_SPOILAGE_STEP = 0.25` to Night shrink loses that penalty once restored; `storageCapacityAvailable` then reports usable capacity for stored lots. The structure's condition/resale feed the `structures` NAV bucket.
- **Observable and recoverable.** `get_observation.infrastructure.structures` publishes each structure's `condition`, `resaleValueCents`, `stormDamagePct`, `floodProtected`, `cause` and `enablingTool`. The unified asset watch (`AssetWatchView`, `projectAssetWatch`) attributes paused orders to durable assets. Refusals are specific and non-destructive.
- **Settled and durable.** Structure condition/resale writes persist in `state.structures` and registered-infrastructure seams; scoring prices the written-down condition once (`applyStructureWeatherDamage` / `structureResaleValueAtCondition`). No cash posts from the construct work itself; the repair tool posts its own balanced cost. Post-invoke and phase-boundary invariants validate stored-lot/structure compatibility.
- **Repeatable and economical.** A second construct order on the same structure raises condition again until 100; `lastConstructWorkOrderId` blocks replay of the same order. Storm damage re-accumulates on later storms up to the 40% cap. Contractor fallback is available when the loader is down and external labor is enabled. No runtime probe was performed.

**Bottom line:** The loader's construction output is a genuine, persisted structure improvement that gates downstream storage protection and resale; no structure can be repaired by a job the loader did not perform.
