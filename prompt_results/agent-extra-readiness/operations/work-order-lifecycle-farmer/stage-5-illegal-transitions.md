# Stage 5 - Illegal transitions

Are off-list transitions refused as domain errors rather than crashes?

## What works - the suspected seam is refuted

- `assertTransition` throws `FarmBenchError('LIMIT_REACHED', ...)`, not `TypeError` (`src/farmbench/engine/scheduler/work-orders.ts:1787-1795`). `classifyToolError` maps a `FarmBenchError` to its stable code with `harness: false` (`src/farmbench/tools/tool-codes.ts:944-958`), so an illegal transition reaches the agent as a clean domain rejection with the message `invalid work order transition: <from> -> <to>`.
- Reachable illegal calls are therefore clean:
  - `pause_work_order` on a queued/terminal order -> `pauseWorkOrder` -> `LIMIT_REACHED` (`src/farmbench/tools/registry/scheduler.ts:440-484`).
  - `cancel_work_order` on a terminal order -> `cancelWorkOrder` -> `LIMIT_REACHED` (`:486-532`).
  - `activate_work_order` on a terminal order -> `reserveWorkOrder`/`activateWorkOrder` -> `LIMIT_REACHED` (`src/farmbench/tools/registry-work-order-activation.ts:1076-1093`).
  - `resume_work_order` on a non-paused order -> tool-level `VALIDATION_ERROR` before the engine (`src/farmbench/tools/registry/scheduler.ts:1315-1327`).

## What is broken or missing

- **`FB-03-02` (Low): `activate_work_order` throws `LIMIT_REACHED` for a `paused_zone_blocked` order.** The resume ternary only treats `paused_weather`/`paused_operator` as resumes (`src/farmbench/tools/registry-work-order-activation.ts:1076-1093`); a zone-blocked order falls into `reserveWorkOrder(order, ...)`, and `ALLOWED[paused_zone_blocked]` does not include `reserved` (`src/farmbench/engine/scheduler/work-orders.ts:563`). The tool description says it activates or resumes a work order (`src/farmbench/tools/registry/scheduler.ts:372-380`), and `resume_work_order` handles the same status fine (`resumeWorkOrder` accepts all three pauses, `work-orders.ts:825-850`), so the two resume entry points disagree.
- **`FB-03-03` (Low): other lifecycle guards still throw `TypeError`, which classifies as a harness fault if reached.** `completeWorkOrder` below 100% (`work-orders.ts:1482-1486`), `advanceWorkOrder` on a non-active order (`:1161-1163`), `resumeWorkOrder` on a non-paused order (`:830-836`), and `activateWorkOrder` with missing bindings or a failed capability verdict (`:738-746`) all throw `TypeError`; `classifyToolError` maps an unexpected `TypeError` to `HARNESS_ERROR` with `harness: true` (`src/farmbench/tools/tool-codes.ts:955-957`). Today the tool layer pre-guards each of these (resume checks `isPaused`, activation resolves bindings, completion is only called at 100%), so none is agent-reachable in the audited paths - but a new caller that skips the guard would be scored as a harness fault rather than an agent mistake.

## How to fix

- `FB-03-02`: in `activateOperationWorkOrder`, branch on `isPaused(order)` (or all three paused statuses) and call `resumeWorkOrder`; keep `paused_zone_blocked` out of the reserve path.
- `FB-03-03`: convert these to `FarmBenchError` (or `ToolInputError`) with stable codes so a lifecycle misuse is a domain rejection, and let only true programming faults stay `TypeError`.

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:548-567,738-746,825-850,1161-1163,1482-1486,1787-1795`.
- `src/farmbench/tools/tool-codes.ts:944-958`; `src/farmbench/tools/registry-work-order-activation.ts:1076-1093`; `src/farmbench/tools/registry/scheduler.ts:372-380,440-532,1315-1327`.
- `lat.md/scheduler.md#Work orders`.
- Runtime: not re-probed.
