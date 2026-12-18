# Stage 4 — Shared labor and scheduling

> **Audit config:** seed `1` (recorded, not executed); ruleset `realism_v1`; opening scenario `standard`; horizon 365 days / 1,460 ticks. Runtime **not re-probed**. Evidence: **source-verified** unless marked otherwise.

**Stage verdict: Fully functional.** One labor pool and one work-order scheduler serve both blocks; capacity contention and queueing are real; a cut-flower work order cannot be silently bound as a grain harvest because completion is keyed to the stand's crop identity. No stage-specific finding.

## Evidence matrix

| Claim | Evidence class | Source symbol / location | Result |
| --- | --- | --- | --- |
| `createLaborSystem` / `dailyLaborCycle` exist and run on both crewed and owner-only farms | source-verified | `engine/labor-system.ts#createLaborSystem:568`, `#dailyLaborCycle:164` | Pass |
| `runScheduler` is the single dispatch entry | source-verified | `engine/scheduler/index.ts#runScheduler:655`; `createSchedulerSystem` wraps it and posts fuel/wear | Pass |
| `applyCropWorkOrderCompletion` settles crop orders | source-verified | `engine/crop-completion.ts#applyCropWorkOrderCompletion:1738` | Pass |
| Work orders bind qualified resources or queue with an activation hint | source-verified | `tools/registry-work-orders.ts#maybeActivateCropWorkOrder`; `tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | Pass |
| Capacity contention and queueing are real | source-verified | `engine/scheduler/capacity.ts#capacityResourcesForState`, `#phaseCapacity`, `#availableCrewHours`, `#resolveOverheadReserveHours`; night stale-cancel/overdue bump in `engine/scheduler/carry-over.ts` | Pass |
| Shared daily 1.5× shift cap covers flower cuts | source-verified | `engine/labor.ts#postFlowerCutLabour` and `#workerWithinDailyShiftCap` (per `lat.md/machinery-labor.md`); `engine/task-assignments.ts#planChore` | Pass |
| A flower work order cannot settle as grain harvest | source-verified | `engine/crop-completion.ts#applyFlowerHarvestCompletion` branch gated by `isFlowerCropId(crop.id)` (`:1100, 1415`), oilseed harvest in `engine/crop-completion-harvest.ts#applyHarvestCompletion:637` | Pass |
| `performanceScore` is a separate rolling work-quality metric | source-verified | `engine/worker-performance.ts#performanceScore:53` | Pass |
| Cut labour books once per crop-year-cut key | source-verified | `engine/labor.ts#postFlowerCutLabour` (once-key with `field:zone` scope for zoned cuts, `lat.md/flowers.md`) | Pass |

## Complete trace

- **Public tool / action and schema.** Work-order verbs are registered by `tools/registry/scheduler.ts#schedulerToolEntries` (activate 12, pause 13, cancel 14, resume 45) and per-operation builders in `tools/registry-work-order-*.ts`; `harvest_field` (`tools/registry/field-work.ts:646`) and `plant_field` (`:291`) create crop orders. Generated mutation schemas admit `fieldId`, `cropId`, `machineId`, `operatorId`, `zones`, `acres` via `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:1199`) and described-word filtering (`registry.ts:392`).
- **Registration and availability predicate.** `TOOL_REGISTRY:844` → `availableToolsForState:1054`. No flower-specific prerequisite hides work orders; the livestock-only gate (`registry.ts:1074`) does not apply to field-work tools.
- **Handler.** `createPlantingWorkOrder` / `createHarvestWorkOrder` (`registry-work-order-planting.ts`, `registry-work-order-harvest.ts`) build orders; `activateOperationWorkOrder` binds resources with `machineCapabilityVerdict`; `maybeActivateCropWorkOrder` keeps a proposal plus `enablingTool: activate_work_order` when binding cannot occur.
- **Engine mutation.** `runScheduler` advances orders, consumes crew/machine/truck slots, posts fuel and wear, and calls `applyCropWorkOrderCompletion`; flower harvest completion mints the `FL-` bunch lot and books cut labour; oilseed completion mints the `L-` pound lot. Cancelled/paused orders carry forward with `MACHINE_HOLD_DAYS`/`AUTO_CANCEL_PAUSED_DAYS` bounds.
- **Scheduler / Night caller.** `createSchedulerSystem` is a `TickSystem`; at Night it runs `runNightAutomations`, cancels stale paused orders, then dispatches. `createLaborSystem` accrues pay and runs all nightly domain passes on both farm shapes.
- **Persisted state and invariants.** Work orders carry `effectData` with operation/kind coupling checked by `assertStateInvariants` (`engine/state/invariants.ts:127`); `assertStandingDutiesState` (`invariants-extra.ts`) validates rosters; `assertDelegationState` bounds task lifecycle.
- **Observation / alert.** Proposed orders surface as `work_order` alerts naming `activate_work_order` with machine/operator (`engine/observe.ts#buildObservation`); paused-operator breakdown alerts name `repair_machine` + `activate_work_order`; `get_action_capacity` publishes the same slots dispatch uses.
- **Ledger / NAV settlement.** Cut labour posts a single wage liability keyed by crop-year-cut; work-order fuel/wear post through `engine/scheduler/index.ts#postWorkOrderCosts`; ledger once-keys prevent double-charge on replay.
- **Exact source symbols.** `engine/labor-system.ts#createLaborSystem`, `#dailyLaborCycle`; `engine/scheduler/index.ts#runScheduler`; `engine/crop-completion.ts#applyCropWorkOrderCompletion`, `#applyFlowerHarvestCompletion`; `engine/crop-completion-harvest.ts#applyHarvestCompletion`; `engine/worker-performance.ts#performanceScore`; `engine/labor.ts#postFlowerCutLabour`.
- **Evidence class.** **source-verified**; shared-cap/labour prose is **committed-artifact** (`lat.md/machinery-labor.md`, `lat.md/scheduler.md`).

## Guard checks

- **Exposed / reachable.** Work-order tools are registered once and available in `M/A/E`; no hidden prerequisite for either block.
- **Executed.** `runScheduler` and `createLaborSystem` are real TickSystems, not orphan helpers (`lat.md` explicitly warns about helpers with no live caller; these have callers).
- **Effective.** Capacity is derived from hands and the serviceable fleet (`capacityResourcesForState`), never from caller attestations (`CALLER_ATTESTATION_ARG_KEYS` dropped at validation).
- **Observable / recoverable.** Proposals, pauses and breakdowns all emit specific alerts with enabling tools; resume re-checks operator availability and qualification.
- **Settled / durable / repeatable.** Once-keyed postings survive tick/phase/year rollover; order ids come from a high-water sequence so a rejected proposal cannot cause id reuse.

No findings filed against this stage.
