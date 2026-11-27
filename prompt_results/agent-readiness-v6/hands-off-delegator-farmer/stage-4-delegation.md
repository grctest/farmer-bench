# Stage 4 — Delegation — hands-off delegator

## Stage verdict

Partially functional.

## Scope

`assign_task` and `delegate_work_order` must validate employment, fatigue/injury, qualification, manager authority, task allowlists and spend limits; verify proposed-to-queued work orders, delegated-hand preference, `APPROVAL_REQUIRED`, foreman blocks on spray/harvest, scheduler reassignment and real fuel/wear/pay settlement.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `delegate_work_order` `delegation.ts:261`; `assign_task` `labor.ts:770`; M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | `workerId`, `orderId`, `kind` aliases admitted | Admits keys | source-verified |
| Dispatcher validation | `operatorQualifiedForOperation` `delegation.ts:267`; `externalLaborAllowed` `:251` | Enforced | source-verified |
| Handler | `delegateWorkOrder` `delegation.ts:438` | Real handler | source-verified |
| Engine mutation | status transitions, delegated-hand preference; spend authority `withinSpendAuthority` `:468` | Mutates | source-verified |
| Scheduler / Night caller | `runScheduler` `scheduler/index.ts:343` owns progress/fuel/wear; `operatorQualifiedForOperation` `:218` | Runs | source-verified |
| Persisted state / invariants | `assertDelegationState` `invariants-extra.ts:483` | Guarded | source-verified |
| Observation | work-order alerts, `WORK_ORDER_REASSIGNED` notice | Observable | source-verified |
| Ledger / NAV / scoring | `postWorkOrderCosts` `scheduler/index.ts:1155` | Settled | source-verified |

## Positive path

`delegateWorkOrder` queues a proposed order for dispatch with a delegated-hand preference; `foremanCanAssign` and `FOREMAN_BLOCKED_OPERATIONS = ['spray','harvest']` (`delegation.ts:294-303`) forbid foreman re-delegation of those operations; the scheduler honours the preference while the hand is free and qualified and emits a reassignment notice otherwise.

## Negative / guard path

`withinSpendAuthority` checks acreage-based authority and `setSpendLimit` (`workforce.ts:353`) bounds it; invalid worker/order ids and non-qualified hands return non-destructive rejections. No runtime probe verified delegated cost settlement end-to-end.

## Exact citations

- `src/farmbench/engine/delegation.ts#delegateWorkOrder` (`:438`)
- `src/farmbench/engine/delegation.ts#foremanCanAssign` (`:294`)
- `src/farmbench/engine/delegation.ts#FOREMAN_BLOCKED_OPERATIONS` (`:299`)
- `src/farmbench/engine/workforce.ts#withinSpendAuthority` (`:376`)
- `src/farmbench/engine/scheduler/index.ts#runScheduler` (`:343`)
- `src/farmbench/engine/state/invariants-extra.ts#assertDelegationState` (`:483`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| — | — | No delegation-specific open finding in this stage; prior v2/v3 wiring is present in current source. |
