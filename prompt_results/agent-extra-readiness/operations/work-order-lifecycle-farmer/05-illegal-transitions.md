# 5. Illegal transitions

**Question:** are off-list transitions refused as domain errors rather than crashes?

## What the docs promise

- `lat.md/error-model.md#Error taxonomy` — "`FarmBenchError` is a valid call the farm refuses for domain reasons — callers branch on the `code`"; "`TypeError` means wrong shape or type ... `TypeError`/`RangeError` keep [signalling] programming or data faults".
- `lat.md/error-model.md#Tool result codes` — `classifyToolError` maps thrown errors onto codes with a harness flag.
- `lat.md/scheduler.md#Work orders` — `assertTransition` is the lifecycle gate.

## What the code does

- `assertTransition` (`work-orders.ts:1861-1866`) throws `new FarmBenchError('LIMIT_REACHED', 'invalid work order transition: <from> -> <to>')`.
- `classifyToolError` (`src/farmbench/tools/tool-codes.ts:1090`) returns `{code: error.code, harness: false}` for `FarmBenchError`, `VALIDATION_ERROR, harness: false` for `FarmBenchValidationError`, and `HARNESS_ERROR, harness: true` for any other throw.
- `invokeToolDispatch` catches handler errors, calls `classifyToolError`, pushes a harness fault only when `classified.harness`, and returns a rejected envelope (`src/farmbench/runner/dispatcher.ts:1598-1620`).
- Handler-local guards return structured refusals before the engine is called: `resume_work_order` requires `isPaused(order)` (`registry/scheduler.ts:1317`, `carry-over.ts:338`), `activate_work_order` handles terminal/unknown ids through `activateOperationWorkOrder` (`registry-work-order-activation.ts:180-184`), `delegate_work_order` returns `WORK_ORDER_NOT_QUEUED` for a terminal order (`delegation.ts:864`).

## Runtime evidence (`probes/probe-lifecycle.seed1.ts`, `probe-vocabulary.seed1.ts`)

On a `complete` order, through the dispatcher:

| Attempt | Code | `harness` | State unchanged |
|---|---|---|---|
| `resume_work_order` | `VALIDATION_ERROR` | false | yes |
| `activate_work_order` (same machine) | `MACHINE_OUT_OF_SERVICE` | false | yes |
| `activate_work_order` (other machine) | `IMPLEMENT_INCOMPATIBLE` / `MACHINE_OUT_OF_SERVICE` | false | yes |
| `pause_work_order` | `LIMIT_REACHED` | false | yes |
| `cancel_work_order` | `LIMIT_REACHED` | false | yes |
| `cancel_work_order` again on a `cancelled` order | `LIMIT_REACHED` | false | yes |
| `start_work_order` with `operation: "plow"` | `VALIDATION_ERROR` | false | yes |

`session.harnessErrors` stayed `0` for the whole probe. `reorder_work_order` and `set_resume_conditions` on the terminal order returned `OK` — those are mutation (not transition) leaks, recorded as F-04.

## The `TypeError` seam (confirmed at engine level, latent at tool level)

`probes/probe-vocabulary.seed1.ts` `engineGuardSeam` calls the exported helpers directly:

- `completeWorkOrder({progressPct: 50})` → `TypeError` → `classifyToolError` → `HARNESS_ERROR, harness: true`
- `resumeWorkOrder(completeOrder)` → `TypeError` → `HARNESS_ERROR`
- `advanceWorkOrder(completeOrder)` → `TypeError` → `HARNESS_ERROR`
- `pauseWorkOrder` / `cancelWorkOrder` / `reserveWorkOrder` on the same order → `LIMIT_REACHED, harness: false`

These `TypeError` paths are **not reachable through the dispatcher today**: `resume_work_order` pre-checks `isPaused`; `activateOperationWorkOrder` only calls `resumeWorkOrder` for paused statuses; `runScheduler` filters `status === 'active'` before `advanceWorkOrder`; and there is no `complete_work_order` tool. They remain a latent harness-fault trap for any new tool that forwards an order id without the same pre-checks (F-02).

A second ordering flaw: `activateOperationWorkOrder` checks machine serviceability before the status guard, so a terminal order plus a broken machine reports `MACHINE_OUT_OF_SERVICE` rather than "terminal" (F-09).

## Verdict

**Yes at the public tool surface for seed 1** — off-list transitions are cleanly refused with registered domain codes and leave state byte-identical. The engine helpers would produce harness faults if reached directly, and terminal precedence is wrong in `activate_work_order`.

## Fixes

- Convert the three status-precondition `TypeError`s to `FarmBenchError` — F-02.
- Check terminal status first in `activateOperationWorkOrder` — F-09.

