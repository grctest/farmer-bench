# Findings and fixes

Re-derived on 2026-12-29 from commit `412ab859d`. Severity-ranked; every finding cites a file/symbol with its live caller chain or a seeded probe.

## Summary

The core contract holds: `ALLOWED` (`src/farmbench/engine/scheduler/work-orders.ts:578`) is the single guard behind every lifecycle helper and refuses off-list transitions with `FarmBenchError('LIMIT_REACHED')`; terminal orders could not be rebound to a new field, operation, machine or operator in the seed-1 probes. The defects below are bypasses, vocabulary gaps and edge-case fractures around that core.

## F-01 — Direct `proposed → complete` status write (Medium)

`createWinteriseIrrigationWorkOrder` builds an order with `createWorkOrder` (status `proposed`) and, when no machine/operator is supplied, writes `status: 'complete'` and `progressPct: 100` onto the state array directly (`src/farmbench/tools/registry-work-orders.ts:2749-2752`). It never calls `completeWorkOrder`, so `assertTransition` is bypassed and the transition `proposed → complete` — which is **not** in `ALLOWED` — enters persisted state.

- Caller chain: `winterise_irrigation` tool (`src/farmbench/tools/registry/field-work.ts:471`) → `createWinteriseIrrigationWorkOrder` (`registry-work-orders.ts:2601`) → inline object write at L2749.
- Why it matters: the invariant "every status change goes through `assertTransition`" is false, and the order never passes the `completeWorkOrder` contract (binding release, `lastMachineId` snapshot). A future transition-table change cannot protect this path.
- Fix: replace the inline object with `completeWorkOrder({ ...order, progressPct: 100, status: 'active' })` after an explicit `activateManualWorkOrder`/`queueWorkOrder`, or add a dedicated `completeRecordedOrder(order, reason)` helper in `work-orders.ts` that `assertTransition(order, 'complete')` allows for the recorded-only path (i.e. add `complete` to `ALLOWED.proposed` only if that edge is truly intended).
- Regression test: call `winterise_irrigation` on a pivot field with no machine/operator and assert the resulting order status is terminal **and** the transition was legal (or the tool returns `VALIDATION_ERROR` asking for a machine).

## F-02 — Lifecycle guards throw `TypeError` → `HARNESS_ERROR` (Medium, latent)

`classifyToolError` (`src/farmbench/tools/tool-codes.ts:1090`) maps any untyped `TypeError` to `HARNESS_ERROR` with `harness: true` and the dispatcher pushes a harness fault (`src/farmbench/runner/dispatcher.ts:1598`). Three lifecycle helpers used by tools throw `TypeError` for a *domain* ordering mistake:

- `completeWorkOrder` below 100 % — `work-orders.ts:1567`
- `resumeWorkOrder` on a non-paused status — `work-orders.ts:880`
- `advanceWorkOrder` on a non-active status — `work-orders.ts:1190`
- plus `activateWorkOrder` when no binding is present / capability verdict fails — `work-orders.ts:770-780`

Probe proof (`probes/probe-vocabulary.seed1.ts` → `.out`, `engineGuardSeam`): `completeWorkOrder({progressPct: 50})`, `resumeWorkOrder(complete)` and `advanceWorkOrder(complete)` all produce `{thrown: "TypeError", code: "HARNESS_ERROR", harness: true}`, whereas `pauseWorkOrder` / `cancelWorkOrder` / `reserveWorkOrder` on the same complete order produce `LIMIT_REACHED` with `harness: false`.

Reachability today: **not reachable** through the dispatcher — `resume_work_order` guards with `isPaused`, `activate_operation_work_order` only calls `resumeWorkOrder` for `paused_*` statuses, `runScheduler` filters `status === 'active'` (`scheduler/index.ts:746`), and there is no `complete_work_order` tool. So the seam is latent, not live (seed-1 probes end with `harnessErrorsRecorded: 0`).

- Fix: throw `new FarmBenchError('VALIDATION_ERROR', 'cannot resume a <status> work order')` (or `LIMIT_REACHED`) for status preconditions in `resumeWorkOrder` / `advanceWorkOrder` / `completeWorkOrder`; keep `TypeError` only for missing bindings that are programmer invariants. Then any future tool that forwards an order id without a pre-check returns a clean domain code instead of failing the attempt as a harness fault.
- Regression test: `expect(classifyToolError(() => ...)).toMatchObject({ code: 'VALIDATION_ERROR', harness: false })` for each guard.

## F-03 — `start_work_order` accepts non-executable operations (Medium)

`start_work_order` validates only membership in `WORK_ORDER_OPERATIONS` (`src/farmbench/tools/registry-work-orders.ts:936`). Two entries (`store_grain`, `draw_grain`) are documented as "reserved for a future queue-backed path" (`work-orders.ts:99-103`), `milking` has no producer anywhere in `src/`, and `herd_work` is only valid through a herd-work session (`herd-work.ts:342`). Probing `start_work_order` for each yields `OK` and a `proposed` order; activating them then fails (`NO_CAPABLE_EQUIPMENT` in a fresh run for `store_grain`; `MACHINE_OUT_OF_SERVICE` when the starter tractor has broken; `NOT_FOUND` for `herd_work`), leaving dead-end orders that can only be cancelled.

- Evidence: `probes/probe-vocabulary.seed1.ts` → `.out` (`reservedOperations`), plus the 26-operation sweep described in [03-operation-vocabulary.md](03-operation-vocabulary.md).
- Fix: in `createOperationWorkOrder`, reject the reserved operations with `VALIDATION_ERROR` and an `enablingTool` (`store_grain` → `manage_storage`, `milking` → `manage_herd_work`), or filter them out of the tool-accepted operation list while keeping them in the type union.
- Regression test: `start_work_order` with `store_grain` / `draw_grain` / `milking` returns `VALIDATION_ERROR` (never `OK` with a `proposed` order).

## F-04 — Terminal orders stay mutable through advisory tools (Low)

Probe `probe-lifecycle.seed1.ts` on a `complete` order: `reorder_work_order` returns `OK` and changes `priority` to 9; `set_resume_conditions` returns `OK` and writes `resumeConditions` onto the completed order. Neither mutates status/operation/field (so this is not rebinding), but the terminal order is not immutable.

- Chain: `reorder_work_order` (`registry/scheduler.ts:556`) → `reorderWorkOrder` (`carry-over.ts:502`, no status guard); `set_resume_conditions` (`registry/scheduler.ts:1255`) → `setResumeConditions` (`carry-over.ts:221`, no status guard).
- Fix: in both handlers, refuse when `isTerminalWorkOrderStatus(order.status)` with `LIMIT_REACHED`, or reuse a shared `assertMutableStatus` helper.
- Regression test: both tools on a `complete` order return `LIMIT_REACHED` and the state hash is unchanged.

## F-05 — `paused_zone_blocked` has no producer (Low)

`WORK_ORDER_STATUSES` includes `paused_zone_blocked` and the scheduler/observation/carry-over branches handle it, but no live code path calls `pauseWorkOrder(..., 'zone_blocked', ...)`. All eleven `pauseWorkOrder(` call sites pass `'weather'` or `'operator'` (verified by grep). The observation alert branch for `paused_zone_blocked` is therefore dead.

- Fix: either wire the zone-block pause in the zone gate path, or drop the status from `WORK_ORDER_STATUSES`/`ALLOWED` (and the alert branch) so the vocabulary matches what the runtime can produce.
- Regression test: a zone-blocked attempt produces a `paused_zone_blocked` order and resumes it, or the status is removed.

## F-06 — Terminal status set duplicated in three places (Low)

`TERMINAL_WORK_ORDER_STATUSES` is declared twice (`src/farmbench/runner/phase-advance.ts:32`, `src/farmbench/engine/observe-views.ts:143`) with identical literals, separate from `WORK_ORDER_STATUSES` (`work-orders.ts:127`). Adding a terminal status to one and not the other silently changes observation filtering vs phase-advance cleanup.

- Fix: export one `TERMINAL_WORK_ORDER_STATUSES` / `isTerminalWorkOrderStatus` from `work-orders.ts` and import it in both places.

## F-07 — Documented helpers with zero callers (Low)

`lat.md/scheduler.md#Work orders` and `lat.md/machinery-labor.md` state that `customHireWindowCostCents` prices recorded custom-hire windows. In this tree it has **no caller** (one occurrence = its definition, `work-orders.ts:1896`), and the repo's own `scripts/check-unused-exports.ts` reports it plus `zoneStepPolygon` (`work-orders.ts:1090`), `shop.ts#bookCustomHireReplacement` and `shop.ts#customHireWindowQuoteView` as new unused exports.

- Fix: wire `customHireWindowCostCents` into the recorded-window completion handler (or delete the doc claim and the export), and fold `zoneStepPolygon` back to module-private (it is only used internally by `advanceWorkOrder`).

## F-08 — Fish harvest sets `complete` directly and keeps bindings (Low)

`harvestFishPond` (`src/farmbench/engine/animal-enterprises.ts:1447-1449`) maps the active fish-harvest order to `status: 'complete'` without `completeWorkOrder`. Because `withReleasedBindings` is skipped, a completed order can retain non-null `machineId`/`operatorId`, and `recordCompletedWorkOrder` does not run.

- Caller chain: `harvest_fish_pond` tool → `harvestFishPond` (guards `status === 'active'`, then direct write).
- Fix: `completeWorkOrder({ ...order, progressPct: 100 })` followed by `recordCompletedWorkOrder`.

## F-09 — Terminal refusal is masked by machine gates (Low)

`activateOperationWorkOrder` (`src/farmbench/tools/registry-work-order-activation.ts:143`) runs argument and machine serviceability refusals (L223-272) before the only status guard (`reserveWorkOrder` → `assertTransition`). Probe result: `activate_work_order` on a `complete` order with a broken tractor returned `MACHINE_OUT_OF_SERVICE`, not a terminal-status code — the agent is told to fix the machine although the order can never be activated again.

- Fix: check `isTerminalWorkOrderStatus(order.status)` immediately after the order lookup and return `LIMIT_REACHED` with `{status: order.status}`; do it before machine/operator validation.
- Regression test: `activate_work_order` on a complete order with a healthy or broken machine both return the terminal-status refusal.

## F-10 — Terminal orders disappear from the observation; legal next actions are not published (Low)

`WorkOrderObservation` (`src/farmbench/engine/observe.ts:2858`) exposes `status` and `operation` but no `allowedTransitions`/`availableOperations`; and `observe-views.ts:7331-7332` filters every terminal order out of `observation.workOrders`. Probe: after completion `terminalVisibleInObservation: false` while `state.workOrderCount: 1`; the agent must call `get_work_orders` to see what happened. Alert hints for next actions exist only for `proposed`/`paused_*`/`queued`, not for `active`.

- Fix: derive `allowedTransitions` from `ALLOWED[order.status]` and include it on `WorkOrderObservation`; keep a bounded `recentlyCompleted` slice (or make the filter explicit in the docs) so a completing agent can confirm settlement.
- Regression test: observation of a just-completed order still reports its id and terminal status.

## Positive controls (verified, no fix needed)

- `ALLOWED` → `assertTransition` → `FarmBenchError('LIMIT_REACHED')` covers all 8 transition helpers; `LIMIT_REACHED` is registered in `ERROR_CODES` (`core/errors.ts:31`).
- `completeWorkOrder` is idempotent (`work-orders.ts:1568`) and the completion settlement loop runs only for orders advanced this tick, so re-settlement is structurally impossible (`scheduler/index.ts:2556-2700`).
- `work-order-lifecycle-property.test.ts` exhaustively drives generated command streams and passes; `work-orders.test.ts` passes.
- Probe `probe-settlement.seed1.ts` shows the order byte-identical across four further phase transitions, `progressPct: 100`, bindings released, and `WORK_ORDER_COMPLETE` emitted.

