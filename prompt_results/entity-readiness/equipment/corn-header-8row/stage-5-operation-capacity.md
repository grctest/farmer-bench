# Stage 5 — Operation and capacity

This stage asks whether a harvest work order binds a qualified operator and configured combine, queues with an activation path, consumes switch time, uses integer bushel/test-weight accounting, completes idempotently, and rolls back on rejection. Evidence is `source-verified`; runtime **not re-probed**.

## Seven gates

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `harvest_field`, `activate_work_order`, `get_action_capacity` are single registrations with closed schemas. |
| Reachable | Pass | Proposal/queue/activation predicates are state-derived; `get_observation` names `activate_work_order`. |
| Executed | Pass | `maybeActivateCropWorkOrder` binds machine/operator or queues with `enablingTool`. |
| Effective | Partial | Integer lot accounting and test weight are live; capacity uses hardcoded 6 m / 6 kph, not the header's 6.1 m / 8 kph. |
| Observable + recoverable | Pass | Work-order alerts name activation/repair; queued orders surface with reason. |
| Settled + durable | Pass | One lot per completed order; `completeWorkOrder` idempotent; rollback on invalid transitions via batch snapshot. |
| Repeatable + economical | Not verifiable | No fixed-seed probe; switch hour uncharged (F-02). |

## Evidence matrix

| Claim | Public tool / exact schema | Registration / availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Source symbols (file:line) | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Bind/queue | `harvest_field` `machine_id`,`operator` | one entry, `M/A/E` | `maybeActivateCropWorkOrder` | `activateOperationWorkOrder` or `queueWorkOrder` | `runScheduler` dispatch | `order.machineId`, `operatorId`, `status` | `work_order` alert naming `activate_work_order` | — | `registry-work-orders.ts#maybeActivateCropWorkOrder:1453-1533`; `tools.ts#Observations` | source-verified |
| Capacity | `implementWidthM`/`speedKmh` not in provider schema | generated closed schema | defaults 6 m / 6 kph | `planOperation` → `areaRateAcH` | scheduler uses order rate | `order.areaRateAcH` | `get_action_capacity` | — | `registry-work-orders.ts:316-326`; `physics.ts#planOperation:33-100`; `equipment.json:699-700` | source-verified |
| Integer bushels / test weight | `harvest_field` | same | `harvestToInventory` | `Math.round(quantity)`, `Math.round(valueCents)` | — | lot `testWeight`, `grade` | lot report | lot value | `harvest.ts#harvestToInventory:418-469`; `crop-completion.ts:1152-1238` | source-verified |
| Idempotent completion | `activate_work_order` / scheduler | same | `completeWorkOrder` | status transitions guarded | `runScheduler` | `order.status`, `progressPct` | terminal orders filtered from observation | no double lot | `scheduler/work-orders.ts#completeWorkOrder`; `state/invariants.ts:460-466` | source-verified |
| Rollback | `invokeBatch` | dispatcher-level | transactional snapshot/restore | state restored on failure | — | session mutable seams | result codes specific | no partial post | `runner/session-snapshot.ts`; `runner/dispatcher.ts#invokeBatch` | source-verified |

## Full trace

1. **Public tool / schema.** `harvest_field` generated closed schema; `activate_work_order` reads `id`, `machineId`, `operator` (`registry-work-order-activation.ts:95-103`); `get_action_capacity` reports slots.
2. **Registration / availability.** `TOOL_REGISTRY` uniqueness; phase `M/A/E`; `availableToolsForState` applies prerequisites; night mutations rejected with `PHASE_NOT_ALLOWED` (`dispatcher.ts:1014-1035`).
3. **Dispatcher.** Round budget, payload, schema validation, idempotency by `callId` + content hash (`dispatcher.ts:881-1180`); `validateToolArgs` and `normalizeToolArgKeys` before handler.
4. **Handler.** `createHarvestWorkOrder` validates header scope and settings, then `maybeActivateCropWorkOrder` binds or queues (`registry-work-order-harvest.ts:95-293`, `registry-work-orders.ts:1453-1533`). Activation failures are converted to `QUEUED` with `queuedReason` (`:1517-1529`).
5. **Engine mutation.** `planOperation` derives area rate from caller/default width and speed (`registry-work-orders.ts:316-326`); completion creates one lot `L-<order.id>` (`crop-completion.ts:1152-1238`); machinery tick applies wear/hazard to `order.machineId` only (`machinery-system.ts:159-260`).
6. **Scheduler / Night.** `createSchedulerSystem`/`runScheduler` advances orders, posts fuel/wear, gates completion (`scheduler/index.ts:368-667`); Night carry-over/resume (`carry-over.ts`).
7. **Persisted state + invariants.** Work-order status/progress, lot id; `assertStateInvariants` enforces bound machine/operator for active/reserved orders and unique ids (`state/invariants.ts:460-466,795-842`).
8. **Observation / alert.** `buildObservation` publishes proposed/queued/paused orders with enabling tools (`observe-views.ts:2068-2099`).
9. **Ledger / NAV.** Work-order fuel/wear and rock/stone costs post through ledger; lot value enters inventory NAV; no cash credit on rejection.
10. **Evidence class.** Source-verified; no runtime probe.

## Finding links

F-02 (switch hour uncharged), F-03 (width/speed not in capacity), F-05 (queued mismatch), F-13 (no bin gate at harvest). See `findings-and-fixes.md`.

**Stage verdict: Partially functional.**
