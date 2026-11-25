# Stage 4 — Delegation

## Intended behavior

A qualified hired hand under an authorized foreman receives a proposed or queued work order; over-limit orders require approval; foremen cannot re-delegate spray/harvest; unavailable delegates are reassigned visibly; the scheduler owns progress, fuel, wear, and completion. Design references: `lat.md/scheduler.md#Supervisor hierarchy`, `lat.md/scheduler.md#Scheduling loop`, and `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`.

## Exposure, reachability, and discovery

- **[R]** `delegate_work_order` is registered in `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` and appears after the first hire.
- **[R]** Its description explains proposed→queued conversion, qualification, fatigue/injury rejection, approval limits, and reassignment.
- **[S]** The generated schema has 420 properties, no required fields, and no operation/manager constraints; see V5-M8.
- **[R]** Pre-hire access is gated with `NO_CREW`; post-hire access is functional.

## Functional delegation path

- **[R]** `start_work_order` created a proposed till order. `delegate_work_order` changed it to `queued` and bound the chosen hired operator.
- **[R]** The scheduler then bound `chisel_plow_12ft`, advanced 71.12% on the first day and 100% on the second, emitted `WORK_ORDER_COMPLETE`, and released machine/operator.
- **[R]** A 1-cent foreman limit on a 40-acre order returned `APPROVAL_REQUIRED`; raising the limit allowed delegation.
- **[R]** Firing the delegated worker before dispatch caused `WORK_ORDER_REASSIGNED` and rebound the order to the owner.
- **[S]** `FOREMAN_TASK_ALLOWLIST` gates one-off chores; `FOREMAN_BLOCKED_OPERATIONS = ['spray','harvest']` blocks foreman work-order delegation for those operations in `src/farmbench/engine/delegation.ts#delegateWorkOrder`.

## Hierarchy and authority defects

- **[R]** Foreman W-F1 successfully delegated a worker whose standing manager was W-F2. `delegateWorkOrder` checks that the manager can supervise and that the worker is employed/qualified, but never checks the worker's manager.
- **[S]** The order persists `operatorId` but not `delegatedBy`, manager, approval, or authority snapshot. `get_delegation_status` reports runner records and lifecycle tasks, not this work-order provenance. See V5-H6 and V5-L2.
- **[S]** Spend authority is checked against the manager at delegation and against the worker again during scheduler qualification. An insufficient worker limit returns `OPERATOR_NOT_QUALIFIED` rather than `APPROVAL_REQUIRED`.

## Critical dispatch defects

### Duplicate notice crash — V5-C1

- **[R]** Delegating the same queued order twice appended two notices with the identical ID `NOTICE-DELEGATED-WO-WO-001`.
- **[R]** The next `end_phase` threw `state contains duplicate notice IDs` from `assertStateInvariants`; the exception escaped `invokeTool` because phase advancement occurs outside the handler `try/catch`.
- **[S]** `src/farmbench/engine/delegation.ts#delegateWorkOrder` constructs the notice ID directly instead of using `uniqueNoticeId`.

### Machine-capability bypass — V5-C2

- **[R]** A delegated `roll` order was auto-bound to `chisel_plow_12ft`, whose catalog capabilities are only `['till']`; the order became active.
- **[S]** `src/farmbench/engine/scheduler/index.ts#runScheduler` selects the first free machine ID and calls `reserveWorkOrder` without catalog capability, attachment, header, or implement validation.
- **[S]** `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` has those gates, including fleet capability and harvest-header compatibility. Auto-dispatch does not share them.

## Prerequisites and capacity

- **[R]** Delegation rejects unknown orders, non-queued/proposed states, unknown/unemployed workers, injured/fatigued workers with `OPERATOR_EXHAUSTED`, unqualified operators, and unauthorized managers.
- **[R]** Capacity is derived from owner plus employed workers and serviceable machines. Extra hands raise slots, and the default reserve holds one slot back.
- **[S]** Capacity counts injured/leave/fatigued workers; `workerAvailable` also ignores `timeOffDays`. See V5-M2.
- **[S]** Nightly operator release clears paused operators, while active delegated work continues under scheduler rules.

## State mutation, settlement, and economics

- **[R]** Delegation mutates order status and operator and posts a notice; scheduler progress posts fuel/wear and applies crop/field completion.
- **[R]** The completed till order proves real field-work settlement, not a notice-only path.
- **[S]** Incorrect machine binding can price the wrong fuel/wear and apply an operation without the required implement, corrupting both feasibility and economics.
- **[R]** The managed year used a hired operator for plant/harvest and completed both; a separate delegated till probe completed. The year's crew costs still dominated revenue.

## Exact fixes

1. `src/farmbench/engine/delegation.ts#delegateWorkOrder`: build notice IDs with `uniqueNoticeId` or include worker/manager/tick in the ID.
2. `src/farmbench/runner/dispatcher.ts#invokeToolCore`: wrap `advanceInteractivePhase`/phase-cascade failures in the same typed harness-fault boundary as handler exceptions, so invalid state cannot escape as an uncaught throw.
3. `src/farmbench/engine/scheduler/index.ts#runScheduler`: pass equipment/crop catalogs into dispatch and reuse the activation capability/header/attachment validator before `reserveWorkOrder`; leave incapable orders queued with an actionable notice.
4. `src/farmbench/engine/delegation.ts#delegateWorkOrder`: enforce `managerFor(state, workerId) === managerId` for foreman-initiated delegation unless owner approval is explicitly recorded.
5. Persist manager/delegator/approval provenance on the work order and expose it in `get_delegation_status`/observation.

## Verdict

**PARTIAL with two CRITICAL defects.** Basic handoff, approval, queue conversion, reassignment, and completion work. Re-delegation can crash the run, cross-team authority is bypassed, and auto-dispatch can use incapable equipment.
