# 02 Wait-or-go

Public tools: `plant_field` (`*`), `harvest_field` (`*`), `spray_field` (`M/A/E`), `start_work_order` (`M/A/E`), `activate_work_order` (`M/A/E`), `resume_work_order` (`M/A/E`).

## Evidence matrix

| Gate | Public tool / action | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `plant_field` (field_work, order 11, `*`) | one registration; schema admits `trafficOverride` | `field-work.ts` → `createPlantingWorkOrder` | `runScheduler` advance/pause | creates `WorkOrderState.trafficOverride`; scheduler pauses active work on `!field.trafficable && !trafficOverrideFor(order)` | `FIELD_NOT_TRAFFICABLE` | fuel/wear posted on dispatch | `registry-work-order-planting.ts#createPlantingWorkOrder` | source-verified |
| Exposed | `harvest_field` (field_work, order 17, `*`) | one registration; schema admits `trafficOverride` | `field-work.ts` → `createHarvestWorkOrder` | scheduler | same pause/override plumbing | `FIELD_NOT_TRAFFICABLE` | fuel/wear posted | `registry-work-order-harvest.ts#createHarvestWorkOrder` | source-verified |
| Exposed | `spray_field` (field_work, order 15, `M/A/E`) | one registration; schema admits `trafficOverride` (shared vocabulary) | `field-work.ts` → `workWindowBlock(..., 'spray')` then `createSprayWorkOrder` | scheduler | order has no override read on this path | `PRECONDITION_FAILED` (`code: WORK_WINDOW_CLOSED`, `reason: TRAFFICABILITY`) | fuel/wear posted | `src/farmbench/tools/work-window-gates.ts#workWindowBlock` | source-verified |
| Exposed | `start_work_order` (scheduler, order 10, `M/A/E`) | one registration; schema admits `trafficOverride` | `scheduler.ts` → `createOperationWorkOrder` | scheduler | order stores `trafficOverride` | `workWindowGateForOrder` refusal (`TRAFFICABILITY`) | fuel/wear posted | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` | source-verified |
| Exposed | `activate_work_order` (scheduler, order 12) / `resume_work_order` (order 45) | one registration each | `activateOperationWorkOrder` recomputes machine/operator capability; resume re-validates gates | scheduler re-check | pause/resume statuses on `WorkOrderState` | `QUEDED`/`ACTIVE` + enabling tool in data | none at activation | `registry/work-orders` @lat `Scheduler#Work orders` | source-verified |
| Reachable | all five | machine/operator capability is derived from state (`capacityResourcesForState`, `machineCapabilityVerdict`); no hidden state | — | — | — | — | — | `src/farmbench/engine/scheduler/capacity.ts` | source-verified |
| Executed | dispatcher | `validateToolArgs` + `normalizeToolArgKeys`; one rejection does not roll back a batch | live handlers | `runScheduler` + `createSchedulerSystem` each tick | `trafficOverride` persisted on order and effect data | — | — | `src/farmbench/engine/scheduler/index.ts#runScheduler` | source-verified |
| Effective | mud wear/fuel | `weatherWearMultiplier` ×1.5 and `terrainFuelUplift` +0.10 on override, on top of mud (×2.5 wear, +0.15 fuel) when water fraction ≥0.85 | `createSchedulerSystem` posts `postWorkOrderCosts` after progress | — | — | — | ledger `fuel_expense`/`maintenance` debits, `cash` credit | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | source-verified |
| Observable & recoverable | `activate_work_order` / `resume_work_order` | paused order carries `pausedReason`; scheduler emits `WORK_ORDER_PAUSED` with `enablingTool: advance_one_day` | re-check by `autoResumeDecision` | scheduler | paused orders auto-cancel at 21 days (`AUTO_CANCEL_PAUSED_DAYS`) | `get_work_orders` | — | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | source-verified |
| Settled & durable | costs settle once | `postWorkOrderCosts` is idempotent per order+clock; `reverseWorkOrderCosts` reverses on a completion failure | — | — | survives tick boundary; order state persisted | — | posted once | `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` | source-verified |
| Repeatable | quick sequence | second pass re-uses the same gate | — | — | — | — | — | — | source-verified |

## Trace

1. **Default refusal (plant).** `createPlantingWorkOrder` refuses with `FIELD_NOT_TRAFFICABLE` when `(!field.trafficable || soilTrafficabilityReason(field.soil) !== 'trafficable') && !trafficOverride` (`registry-work-order-planting.ts`, both whole-field and zoned entry points).
2. **Default refusal (harvest).** `createHarvestWorkOrder` and the zoned harvest fan-out refuse on `!field.trafficable && !trafficOverride` (`registry-work-order-harvest.ts`). `workWindowBlock` runs first for `harvest` and returns `PRECONDITION_FAILED` with `code: WORK_WINDOW_CLOSED` and `reason: TRAFFICABILITY`.
3. **Default refusal (spray).** `field-work.ts` calls `workWindowBlock(state, fieldId, 'spray')` with no override argument, so the trafficability leg uses `field.trafficable` only.
4. **Default refusal/pause (generic orders).** `createOperationWorkOrder` calls `workWindowGateForOrder(state, operation, isTrafficable(field.soil) || trafficOverride)`. On dispatch, `runScheduler` pauses an active order when `field.trafficable === false && trafficOverrideFor(order) === false`, emits `WORK_ORDER_PAUSED` with `enablingTool: advance_one_day`, and stamps `pausedReason: 'field not trafficable'`.
5. **Override pricing.** At completion the scheduler builds `forcedWorkWeatherContext` (sets `trafficOverride: true`, live `waterFraction` and `temperatureC`) and posts extra wear (`FORCED_WORK_WEAR_MULTIPLIER = 1.5`) and fuel (`FORCED_WORK_FUEL_UPLIFT = 0.10`) through `postWorkOrderCosts`, on top of the mud multipliers. `createOperationWorkOrder` and the plant/harvest builders persist `trafficOverride: true` on the order and effect data.
6. **Recovery.** `activate_work_order` calls `autoResumeDecision` on a paused order and re-validates capability through `activateOperationWorkOrder`; `resume_work_order` re-checks the same gates; the next tick re-checks `field.trafficable`.

## Defects observed at this stage

- **CT-01 (Medium, remains open).** There is no single shared trafficability gate. Four different predicates are used:
  - `plant_field`: `field.trafficable` **and** raw `soilTrafficabilityReason` (both must be trafficable).
  - `harvest_field`: `field.trafficable` only.
  - `spray_field`: `workWindowBlock` → `field.trafficable`; no override path.
  - `start_work_order`: `isTrafficable(field.soil)` (raw), ignoring the tile-adjusted `field.trafficable`.
- **CT-02 (Medium, remains open).** `trafficOverride:true` is a plain boolean with no capability, certification or variance prerequisite. Any agent can force any field operation regardless of whether the operator/fleet could plausibly work a saturated field. It is priced (wear/fuel) but not gated.
- **CT-03 (Medium).** `spray_field`'s provider schema advertises `trafficOverride` (via the shared argument vocabulary) but the handler ignores it and returns `WORK_WINDOW_CLOSED/TRAFFICABILITY`, with no `ignoredArgs` echo. An agent that explicitly acknowledges the risk is silently refused, against the project's ignored-argument policy.
- **CT-04 (High).** Tile-reopened trafficability does not reach `plant_field` or `start_work_order`: both use raw-soil checks, so a field that `get_field_status` reports `trafficable:true` (because `tileReopensField` fired) is still refused as saturated at booking. This directly defeats the persona's "reopen sooner with drainage" edge for two of its three field passes.
- **CT-07 (Low).** `plant_field` and `harvest_field` have `phase:'*'` but Night is non-interactive, so the `*` is harmless; the `M/A/E` restriction on `spray_field` is correct.

## Status

- Evidence class: `source-verified`; no runtime probe.
- Outcome: **partial** — refusal, pause, override pricing and recovery are live and single-writer, but gates are inconsistent and the tile-reopened state is not honoured by plant/till bookings.
