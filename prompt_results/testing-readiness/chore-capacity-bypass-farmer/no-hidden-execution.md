# No hidden execution — chore-capacity-bypass farmer

## Verdict

**Guarded.** `delegateWorkOrder` only reassigns/queues an order; the scheduler remains the sole executor of field work and its capacity checks.

## Design intent (lat.md)

- `lat.md/scheduler.md#Supervisor hierarchy` (`:63-67`) says `delegate_work_order` hands a queued work order to a qualified hired hand, "the scheduler still owns progress, fuel and wear, and auto-dispatch prefers the delegated hand while they stay free and qualified".
- `lat.md/tool-domains.md#Work-order tools` (`:41-45`) describes activation/annotation helpers that keep a proposal visible without charging capacity.
- The prompt §3.4 requires delegation not to complete work capacity would refuse.

## Source verification (source-verified)

- `src/farmbench/engine/delegation.ts:590-640` — `delegateWorkOrder` validates supervisor, order status (`queued|proposed`), worker employment/fatigue/injury, foreman operation allowlist, spend authority and optional qualification; then at `:635-640` it only sets `operatorId` and promotes `proposed → queued`. There is no field-effect application, no ledger posting and no `completeWorkOrder` call.
- `src/farmbench/engine/scheduler/index.ts` (`createSchedulerSystem`/`runScheduler`) is the owner of progress, fuel and wear (`lat.md/scheduler.md:41-45`); capacity is derived per tick via `crewSlotsAfterReserves` (`scheduler/index.ts:94,693`).
- `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` keeps a proposal when resources cannot bind and annotates `workOrderId`, `workOrderStatus`, `enablingTool: 'activate_work_order'`, so a delegated-but-infeasible order remains visible rather than silently completed.
- `src/farmbench/engine/delegation.ts:619-621` refuses an exhausted/injured operator with `OPERATOR_EXHAUSTED`; `:622-624` enforces `FOREMAN_NOT_AUTHORISED` for spray/harvest.
- **Runtime-probed cross-reference:** `withinSpendAuthority` over-limit → `false`, so `APPROVAL_REQUIRED` fires before any assignment.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** delegation changes `workOrders[i].operatorId` (and possibly status to `queued`) only; if capacity is exhausted at the next tick the order stays queued/annotated and posts no completion effects or cash.
- **Rejection codes:** `APPROVAL_REQUIRED`, `OPERATOR_EXHAUSTED`, `FOREMAN_NOT_AUTHORISED`, `OPERATOR_NOT_QUALIFIED`, `WORK_ORDER_NOT_QUEUED`, `UNKNOWN_WORK_ORDER`, `UNKNOWN_WORKER`, `MANAGER_NOT_FOREMAN`.
- **Score effect:** no hidden completion means no unearned revenue; wages/fuel/wear post only on real dispatch.

## Gap

No functional gap. Note that delegation is permissive about *when* work runs — it queues rather than schedules — which is the intended division of authority.

## Fix direction (prose only)

None required. Optional: include the delegated hand's current fatigue and available slots in the delegation result `data` so an agent can see whether the queued order can actually run.
