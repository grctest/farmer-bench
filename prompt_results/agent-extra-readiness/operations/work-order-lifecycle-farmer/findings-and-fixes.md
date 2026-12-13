# Findings and fixes

Severity-ranked, source-verified on this tree. No runtime probes were executed (source-only batch), so every finding cites a file/symbol pair and its live-caller chain instead of an observed dispatcher result.

Counts: Critical 0 · High 0 · Medium 1 · Low 4.

- [FB-03-01 - Terminal/queued statuses are written outside the lifecycle authority (Medium)](#fb-03-01)
- [FB-03-02 - activate_work_order cannot resume a paused_zone_blocked order (Low)](#fb-03-02)
- [FB-03-03 - TypeError lifecycle guards would classify as harness faults (Low)](#fb-03-03)
- [FB-03-04 - reorder_work_order mutates terminal orders (Low)](#fb-03-04)
- [FB-03-05 - Legal next operations are not observable (Low)](#fb-03-05)

## FB-03-01

**Terminal/queued statuses are written outside the lifecycle authority.** Medium.

- Where: `src/farmbench/tools/registry-work-orders.ts:2403-2416` (winterise direct completion); `src/farmbench/tools/registry/infrastructure.ts:1053-1066` (tile repair); `src/farmbench/engine/animal-enterprises.ts:1357-1359` (fish harvest); `src/farmbench/engine/scheduler/index.ts#requeueBlockedWorkOrder` (`:2008-2040`). Authority: `src/farmbench/engine/scheduler/work-orders.ts#ALLOWED` (`:548-567`), `#assertTransition` (`:1787-1795`), `#completeWorkOrder` (`:1482-1492`).
- Live-caller chain: `winterise_irrigation` tool (`src/farmbench/tools/registry/field-work.ts:490-505`) -> `createWinteriseIrrigationWorkOrder` -> `createOperationWorkOrder` (proposed) -> direct `status: 'complete'` -> `applyWinteriseCompletion`; `repair_tile_blowout` tool handler -> direct complete; fish harvest tool -> `sellFish`-style settlement -> direct complete; scheduler tick -> `requeueBlockedWorkOrder` on a bale-block notice.
- Why it is a defect: `completeWorkOrder` is documented as the closure path, but these sites skip its terminal guard and binding release. `proposed -> complete` is not an `ALLOWED` edge, and `complete -> queued` is not either. The bale-block reopen also deletes the order's operations-log entry and keeps progress at 100%, so a re-dispatch can re-run completion hooks.
- Fix: route all terminal writes through the helpers; add an explicit `reopenWorkOrder` transition (with reversal + progress reset) for the bale-block case; grep-guard `status: 'complete'` to `completeWorkOrder`.
- Evidence status: source-verified; not re-probed.

## FB-03-02

**activate_work_order cannot resume a paused_zone_blocked order.** Low.

- Where: `src/farmbench/tools/registry-work-order-activation.ts:1076-1093`; `src/farmbench/engine/scheduler/work-orders.ts:563,825-850`; tool description `src/farmbench/tools/registry/scheduler.ts:372-380`.
- Live-caller chain: `activate_work_order` tool -> `activateOperationWorkOrder` -> resume ternary only for `paused_weather`/`paused_operator` -> `reserveWorkOrder(paused_zone_blocked)` -> `assertTransition` -> `FarmBenchError('LIMIT_REACHED')`.
- Why it is a defect: `ALLOWED` permits `paused_zone_blocked -> active`, `resume_work_order` performs it, and the activate tool advertises resume; only this entry point refuses it.
- Fix: branch on `isPaused(order)` and call `resumeWorkOrder` for all three paused statuses.
- Evidence status: source-verified; not re-probed.

## FB-03-03

**TypeError lifecycle guards would classify as harness faults.** Low.

- Where: `src/farmbench/engine/scheduler/work-orders.ts:738-746,830-836,1161-1163,1482-1486`; classifier `src/farmbench/tools/tool-codes.ts:944-958`.
- Live-caller chain: tool handler throw -> `classifyToolError` -> unexpected `TypeError` -> `HARNESS_ERROR` (`harness: true`) -> attempt failure classification.
- Why it is a defect: these are lifecycle misuse (the agent's mistake class), not programming faults; today the tool layer guards each one, so the risk is latent. `assertTransition` itself already does it right with `FarmBenchError`.
- Fix: throw `FarmBenchError`/`ToolInputError` with stable codes from these guards.
- Evidence status: source-verified; not re-probed.

## FB-03-04

**reorder_work_order mutates terminal orders.** Low.

- Where: `src/farmbench/engine/scheduler/carry-over.ts#reorderWorkOrder` (`:496-505`); tool `src/farmbench/tools/registry/scheduler.ts:534-590`.
- Live-caller chain: `reorder_work_order` tool -> `reorderWorkOrder(order, priority)` -> priority telemetry (`recordPriorityOverride`).
- Why it is a defect: no terminal guard, so a complete/cancelled/failed order is mutated after settlement, contradicting terminal immutability (though not rebinding field/operation).
- Fix: refuse terminal orders with a domain code, or document priority as mutable.
- Evidence status: source-verified; not re-probed.

## FB-03-05

**Legal next operations are not observable.** Low.

- Where: private `ALLOWED` (`src/farmbench/engine/scheduler/work-orders.ts:548-567`); `get_work_orders` raw rows (`src/farmbench/tools/registry/observe.ts:444-470`); observation slice (`src/farmbench/engine/observe-views.ts:4183-4205`).
- Live-caller chain: `get_observation` / `get_work_orders` -> agent, with no transition list or per-order enabling tool.
- Why it is a defect: the agent must guess which operation is legal next; wrong guesses cost rounds, and the lifecycle table is not published in `lat.md` either.
- Fix: export `ALLOWED` and add `nextOperations`/`enablingTool` to `WorkOrderObservation`.
- Evidence status: source-verified; not re-probed.
