# Stage 3 - Work orders

**Verdict: Partially functional.**

The work-order lifecycle is real: proposals are persisted with allocated ids,
activation binds a qualified machine/operator or queues with an actionable
recovery, the scheduler dispatches against real capacity, and coverage masks and
zone commits are idempotent. The problem is that the **default** settlement path
for a zoned field (every opening field now has zones) prices less than the
whole-field path, and the canonical crops-only driver cannot get past its own
field split.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| `plant_field`, `spray_field`, `fertilise_field`, `apply_lime`, `irrigate_field`, `harvest_field`, `terminate_crop` are each registered exactly once with zone-scope arguments; `scout_field` and `soil_test` are direct actions | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | source-verified |
| `TOOL_REGISTRY` sorts one entry per name and asserts name uniqueness at construction | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `TOOL_BY_NAME` (lines ~844-908) | source-verified |
| Phase gates: `plant_field`/`harvest_field` are `'*'`; spray/fertilize/lime/irrigate/terminate are `M/A/E` | `src/farmbench/tools/registry/field-work.ts` entries; `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase` | source-verified |
| Required alternatives are declared for plant (`field_id`, `crop`, `seed_units`), spray (`field_id`, `product_id`, `rate_l_ac`), fertilize (`rate_lb_ac`), lime (`tonsPerAcre` family) and irrigation (`mm` family) | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (lines ~491-524); `#withRequiredArgs` | source-verified |
| `activate_work_order`, `start_work_order`, `pause_work_order`, `resume_work_order`, `cancel_work_order`, `set_resume_conditions`, `get_work_order_resume`, `get_night_resume_plan` and `get_action_capacity` are registered scheduler tools | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | source-verified |
| `createWorkOrder` persists zones/coverage/zone progress; `advanceWorkOrder` derives an acres-exact mask; `isOrderCoverageComplete` closes; `completeWorkOrder` releases bindings; ids come from a persisted sequence | `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder`, `#advanceWorkOrder`, `#completeWorkOrder`, `#isOrderCoverageComplete`, `#allocateWorkOrderId` | source-verified |
| `runScheduler` re-checks operator qualification/fatigue, trafficability, capability and stop rules each tick, and paused/overdue orders carry over with bounded auto-cancel | `src/farmbench/engine/scheduler/index.ts#runScheduler`; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | source-verified |
| A manual resume rebinds a qualified operator; invalid transitions return a domain code rather than throwing | `src/farmbench/engine/scheduler/work-orders.ts#assertTransition`; `src/farmbench/tools/registry/scheduler.ts` | source-verified |
| Activation parity: the tool gate and scheduler dispatch share `machineCapabilityVerdict` | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | source-verified |
| On a zoned field the scheduler commits each zone through `applyZoneDECommit` and skips the whole-field completion | `src/farmbench/engine/scheduler/index.ts` lines ~1137-1183 and ~2644-2706 | source-verified |
| Every opening field is zoned (`attachRealismZonesToField`), so the zoned path is the default | `src/farmbench/engine/scenario.ts#buildStartingState` lines ~729-750 | source-verified |
| The zoned plant prices a subset of the whole-field plant factors | `src/farmbench/engine/crop-zones.ts#plantZone` vs `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (see COF-03) | source-verified |
| The spray max-rate precheck reads only `rateLPerAcre` while the schema requires `rate_l_ac`/`rateLPerAc` | `src/farmbench/tools/registry/field-work.ts` line ~422 (see COF-12) | source-verified |
| The crops-only driver splits the opening field without rebuilding zones/gridRef, so the whole-field plant books 40 zone-acres on a 20-acre field and is refused `CAPACITY_EXCEEDED` | `src/farmbench/runner/lifecycle-drivers.ts#cropsOnlyOpeningState`; `src/farmbench/tools/registry-work-order-zones.ts#resolveZoneRequest` (see COF-06) | source-verified |

## Trace

| Trace field | Result |
| --- | --- |
| Public tool / exact schema | Per-verb closed schemas built by `schemaWithExtraArgs`/`withRequiredArgs`: zone scope (`zoneId`, `zones[]`) plus each verb's own keys; required alternatives from `REQUIRED_TOOL_ARGS` |
| Registration / availability predicate | One entry per verb in `fieldWorkToolEntries`; phase-filtered through `availableToolsForState`; no livestock prerequisite |
| Handler | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`/`#createFertilizerWorkOrder`, `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder`, `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` |
| Engine mutation | `createOperationWorkOrder` persists a `proposed` order (id from `allocateWorkOrderId`); `activateOperationWorkOrder` re-derives capacity and machine capability, returning `reserved`/`active` or `queued` |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` wraps `runScheduler`; Night runs automations, carry-over, then dispatch |
| Persisted state / invariants | `WorkOrderState` (`coverage`, `zoneProgress`, `committedZones`, `effectData`, pause stamps); invariants cover unique order ids, coverage `doneAcres` within order acres, progress consistency, sorted non-overlapping runs, and zone progress 0..100 (`src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants`) |
| Observation / alert | `WORK_ORDER_PAUSED`, `WORK_ORDER_COMPLETE`, `WORK_ORDER_REASSIGNED`, `CAPACITY_SHORTFALL`, `STOP_RULE_BREACHED`, `WORK_ORDER_MASK_FALLBACK`; `get_action_capacity` publishes paused orders and predicted clear ticks; `get_work_order_resume` publishes resume conditions |
| Ledger / NAV settlement | Dispatch posts fuel and wear; seed expense posts once when a queued order binds; completion posts repairs and credits |
| Exact source symbol | `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder`, `#advanceWorkOrder`, `#completeWorkOrder`, `#isOrderCoverageComplete`; `src/farmbench/engine/scheduler/index.ts#runScheduler`; `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` |
| Evidence class | source-verified |

## Gate classification

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass | One entry per verb; schemas carry the required alternatives and zone scope. |
| Reachable | Pass | Opening fleet/owner satisfy activation; phase locks are explicit; a proposal queues with `activate_work_order`. |
| Executed | Pass | Real handlers persist orders; scheduler dispatches, advances coverage and commits zones. |
| Effective | **Fail** | Zoned settlement omits whole-field pricing factors ([COF-03](findings-and-fixes.md#cof-03)). |
| Observable and recoverable | Partial | Resume/capacity reads are real, but the max-rate precheck misses the documented alias ([COF-12](findings-and-fixes.md#cof-12)). |
| Settled and durable | Partial | Ledger and order invariants hold; zoned lots can duplicate ids ([COF-04](findings-and-fixes.md#cof-04), stage 5). |
| Repeatable and economical | **Fail** | The canonical crops-only driver's split field violates zone invariants ([COF-06](findings-and-fixes.md#cof-06)). |

## Stage findings

- [COF-03](findings-and-fixes.md#cof-03) (High): zoned D/E settlement is a
  reduced re-implementation of whole-field pricing, and it is the default.
- [COF-06](findings-and-fixes.md#cof-06) (High): the crops-only driver's split
  fields keep 40-acre zone geometry on 20-acre fields; whole-field planting is
  refused.
- [COF-12](findings-and-fixes.md#cof-12) (Low): the spray max-rate precheck does
  not read the documented rate alias.
