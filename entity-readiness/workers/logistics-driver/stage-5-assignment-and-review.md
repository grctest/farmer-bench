# Stage 5 — Task assignment and review/delegation authority

This stage checks that haul work binds through work orders and `delegateWorkOrder`, that review routes under owner/foreman authority where allowed, and that a rejected haul rolls back inventory and does not consume fuel or queue time, with hired hauling kept out of the CONTRACTOR channel.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Result |
|---|---|---|---|
| Haul work orders created and bound | source-verified | `tools/registry-work-orders.ts:184-420`; `tools/registry/logistics.ts:467-472,742-752` | Pass |
| `delegateWorkOrder` can take a haul order | source-verified | `engine/delegation.ts:443-509`; `tools/registry/delegation.ts:246` | Pass |
| `verifyTask` reviews a haul load/delivery | source-verified | `engine/delegation.ts:191-234`; `engine/task-assignments.ts:40-127` | **Fail — LOG-007** |
| Rejected haul rolls back inventory/booking/fuel | source-verified | `tools/registry/logistics.ts:717-804` | **Fail — LOG-004** |
| Hired haul distinct from CONTRACTOR | source-verified | `tools/registry/machinery.ts:1224-1319`; `tools/registry/labor-payroll.ts:186-195` | Pass |

## Full trace

**Public tool/action + exact schema.** `haul_load`, `schedule_delivery`, `scheduleHaulBooking` helper, `delegate_work_order`, `verify_task`, `activate_work_order`. `TASK_KIND_SPECS` (`engine/task-assignments.ts:40-127`) publishes chore kinds only (`night_check`, `harvest_support`, etc.) — there is **no `haul` task kind**, so `assign_task` cannot bind a haul.

**Registration / availability.** Single registrations (`tools/registry/delegation.ts:29-298`). `delegate_work_order` and `verify_task` appear once an employed worker exists (delegation registry availability).

**Handler.** `createOperationWorkOrder` (`tools/registry-work-orders.ts:184-420`) builds a `proposed` haul order with `effectData: { kind:'haul_grain', lotId, bushels, dest }`. `delegateWorkOrder` (`engine/delegation.ts:443-509`) checks supervisor authority, order status (`queued`/`proposed`), employed worker, fatigue/injury, foreman operation allowlist, spend authority, and an optional `isQualified` predicate — supplied by the tool as `operatorQualifiedForOperation` (`tools/registry/delegation.ts:267`) — then stamps `operatorId` and emits `WORK_ORDER_DELEGATED`. `verifyTask` (`engine/delegation.ts:191-234`) looks up `state.taskAssignments` only, so a work-order id returns `UNKNOWN_TASK`.

**Engine mutation.** `applyHaulWorkOrder` (`engine/crop-haul.ts:24-110`) moves grain from the source lot to a `L-${order.id}-ELEV` lot at the elevator, posts a handling fee, and increments `elevator.tickets`. It is called from `crop-completion.ts:1452-1453` and `crop-operations.ts:1007-1008`. **Rejection path:** in `haul_load`, the delivery booking is consumed (717-741) before activation; if activation returns `REGULATORY_BLOCK`, `INSUFFICIENT_SKILL`, `OPERATOR_EXHAUSTED` or `NO_OPERATOR`, the code merely records `activationCode` (769-786) and then still posts freight to `marketing/cash` (788-804) and returns the successful `result.code` with `activationCode` in data (805-849). No inventory, booking or freight rollback (LOG-004).

**Scheduler / Night caller.** `runScheduler` auto-dispatch prefers a delegated operator when still qualified (`engine/scheduler/index.ts:755-778`) and emits `WORK_ORDER_REASSIGNED` when unavailable (840-851). `advanceDelegationNight` (`engine/delegation.ts:237-283`) closes overdue chore tickets but never touches work orders.

**Persisted state + invariants.** `WorkOrderState.operatorId`, `status`, `effectData`; `invariants-foundation.ts:796-798` validates the haul effect; `assertDelegationState` (`invariants-extra.ts:483`) validates chore tickets. A delegated haul persists a delegated-hand preference that survives queueing (source-verified).

**Observation / alert.** `WORK_ORDER_DELEGATED` and `WORK_ORDER_REASSIGNED` notices; `activationCode` in `haul_load` data with `enablingTool: 'activate_work_order'`; `reviewBacklog` in observation (`engine/observe.ts:1838-1845`) covers only chore tickets.

**Ledger / NAV settlement.** Freight posts even on activation rejection (LOG-004); handling fee posts on successful completion (`engine/crop-haul.ts:39-50`); contractor haul posts its own booking cost (`tools/registry/machinery.ts:1317-1405`) and never touches worker seams.

## Gate assessment

Exposed Pass · Reachable Pass · Executed **Fail (LOG-004)** · Effective Partial · Observable Partial · Settled **Fail (LOG-004)** · Repeatable Not re-probed.

**Stage verdict: Partially functional.** Haul work orders bind and delegate correctly, but review (`verifyTask`) does not cover them and a gate-rejected haul still charges freight with no rollback.
