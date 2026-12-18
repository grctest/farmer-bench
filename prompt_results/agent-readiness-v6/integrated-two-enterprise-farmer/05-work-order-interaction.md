# Stage 5 - Work-order interaction

**Audit header:** seed `1` (designated) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · persona: beef cow-calf + alfalfa/cover forage · source-only, runtime **not re-probed**.

## The seam being traced

Planting, harvest, mowing, raking, baling and livestock chores all compete for one crew, one
machine fleet and one owner-hour budget. The questions are: does a queued order activate when
resources free up, is the priority deterministic, can higher-priority work preempt lower, what
carries over when paused, and does an overdue order auto-cancel without losing an enterprise's
work?

## Evidence matrix

| Step | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Create | `plant_field`, `harvest_field`, `manage_forage`, `till_field`, ... | per operation group | `createOperationWorkOrder` / per-operation builders | appends a `WorkOrderState` (`proposed`/`queued`) with a persisted id from `allocateWorkOrderId` | none until activation | `workOrderIdSequence` high-water; work-order ids and operation/effect coupling checked by the invariant hub | result carries `workOrderId`, `workOrderStatus`, optional `enablingTool` | reservation only when activated | `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder` | source-verified |
| Activate | `activate_work_order` (`work_order_id`, `machine_id`, `operator`) | one entry, `scheduler`, phase `M/A/E` | `activateOperationWorkOrder` | binds machine/operator, sets reserved/active | next scheduler tick dispatches | activation re-derives capacity and machine-capability verdict; a failing verdict refuses | refusal carries `reason`, fields, enabling tool | seed expense posts once when a plant order first binds | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified |
| Pause | `pause_work_order` | same group | handler | status → paused_* with reason | - | paused day stamped | paused rail with auto-cancel TTL | none | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | source-verified |
| Resume | `resume_work_order` | same group | handler | rebinds operator; re-checks availability/qualification | scheduler re-checks every tick | refuses ill/injured/exhausted/unqualified hand with `OPERATOR_EXHAUSTED` | result names the refusal | none | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | source-verified |
| Cancel | `cancel_work_order` | same group | handler | terminal cancel | - | cancel kind via `cancelParityKindForOrder` | - | blocked bale path reverses costs through `reverseWorkOrderCosts`; a plain cancel is not shown to reverse charges | `src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder` | source-verified |
| Dispatch | automatic | - | `createSchedulerSystem` → `runScheduler` | advances progress, posts fuel/wear, completes orders | canonical slot 4 (after events, before agronomy) | coverage masks, progress acres, machine binding | `WORK_ORDER_REASSIGNED`; paused rail | fuel/wear ledger | `src/farmbench/engine/scheduler/index.ts#runScheduler` | source-verified |
| Capacity | automatic + `get_action_capacity` | read tool | `capacityResourcesForState`, `phaseCapacity`, `resolveOverheadReserveHours` | none | same budget dispatch uses | - | capacity board | - | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | source-verified |
| Carry-over | automatic at Night | - | Night scheduler pass | cancels paused orders past cap, releases idle operators/machines, bumps overdue priority | `scheduler/index.ts` Night branch | `MACHINE_HOLD_DAYS=5`, `AUTO_CANCEL_PAUSED_DAYS=21`, `OVERDUE_BUMP_CAP=7`, `OVERDUE_AUTO_CANCEL_DAYS` | paused rail TTL | - | `src/farmbench/engine/scheduler/carry-over.ts#isPastAutoCancelThreshold` | source-verified |

## Interaction analysis

- **Activation.** A proposal becomes chargeable work only on activation, which re-derives capacity
  and runs the shared `machineCapabilityVerdict`; a direct activation and a dispatched activation
  enforce the same gate. Forage orders are deliberately left as proposals
  (`forageToolEntries` does not call `maybeActivateCropWorkOrder`), so the agent must activate them -
  visible through `workOrderStatus` and the `activate_work_order` hint.
- **Priority and preemption.** `sortWorkOrders` gives a deterministic order and
  `preemptForHigherPriority` lets urgent work take resources; the overdue bump is capped at seven
  one-per-night boosts, not a runaway priority.
- **Carry-over.** `autoResumeDecision` is a fixed-order state machine: past the 21-day cap or a
  closed window cancels; operator pauses are never auto-resumed; smoke/lightning/trafficability
  hold with an enabling tool; unobserved resume conditions hold; a missing operator holds; only
  then resume. `ResumeConditions` is a closed set and unknown keys are rejected.
- **Cross-enterprise safety.** A paused harvest or planting order is not silently dropped by a
  forage order: harvest booking refuses while a mow is pending, and mowing refuses while a harvest
  is pending (both directions checked in stage 2). A paused order's bound operator is re-checked
  every tick, and the plow-obligation hold keeps a following plant paused until the prior root
  crop's inversion is done.
- **Round budget.** Night has zero agent rounds; standing Night rules (`set_automation`, water ops,
  drying/manure rules) must be committed in the Evening. This is a genuine planning constraint for
  a two-enterprise farmer but not a defect.

## Gate assessment

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass (source) | Lifecycle verbs each registered once in `schedulerToolEntries`. |
| Reachable | Pass (source) | Capacity, cash and machine gates are state-derived; refusals name enabling tools. |
| Executed | Not verified | No run. |
| Effective | Pass (source) | Progress, fuel, wear, coverage and completion all settle from the same order state. |
| Observable / recoverable | Pass (source) | Pause reasons, predicted clear ticks, resume conditions and auto-cancel TTL are published. |
| Settled / durable | Pass (source) | Completion is once-keyed by order id; blocked bale requeues and reverses. |
| Repeatable / economical | Not verified | No run. |

## Findings raised here

None. No defect was established in this stage from source; the runtime claim that competing
orders carry over correctly is **not verified** without an authorized fixed-seed probe.
