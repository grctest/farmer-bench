# Stage 7 - Completion

Does `completeWorkOrder` settle exactly once and fix the order as terminal?

## What works

- `completeWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:1482-1492`) requires `progressPct >= 100`, is idempotent for an already-complete order (`if (order.status === 'complete') return order`), asserts the `ALLOWED` edge, and releases both bindings while retaining `lastMachineId`.
- It is the normal completion path: `advanceWorkOrder` calls it when coverage completes on both the legacy path (`:1184`) and the zoned path (`:1320`), and the verification tool path calls it after an explicitly activated verify order (`src/farmbench/tools/registry/scheduler.ts:828-882`).
- Completion settlement in the scheduler runs once per progressed completed order: `recordCompletedWorkOrder` (`src/farmbench/engine/operations-log.ts:153-165`, deduped by order id + action), fuel/wear posting, `applyFieldOperationCompletion`, then crop completion (`src/farmbench/engine/scheduler/index.ts:2461-2620`). A terminal order is never dispatched again, so the hooks are not repeated by the scheduler.

## What is broken or missing

- **`FB-03-01` (Medium): completion is not the single settlement path.** At least four sites assign terminal/queued status directly:
  1. `createWinteriseIrrigationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:2403-2416`): with no machine/operator, the freshly created `proposed` order is rewritten to `status: 'complete', progressPct: 100` and stamped via `applyWinteriseCompletion`, without `assertTransition` (proposed -> complete is not an `ALLOWED` edge) or `completeWorkOrder`.
  2. Tile-repair completion (`src/farmbench/tools/registry/infrastructure.ts:1053-1066`): the bound non-terminal order is rewritten to `complete` with manual binding release, bypassing the helper.
  3. Fish-harvest settlement (`src/farmbench/engine/animal-enterprises.ts:1357-1359`): the order is mapped to `status: 'complete'` directly.
  4. `requeueBlockedWorkOrder` (`src/farmbench/engine/scheduler/index.ts:2008-2040`): an order is rewritten to `queued` (after possibly being `complete`) and its operations-log entry is deleted, with no recorded transition and no progress reset.
- Because the paths write status literals, the guarantees attached to the helper (terminal guard, binding release, idempotent settlement bookkeeping) are only as good as each hand-written site. The bypasses do perform their own settlement, but an audit cannot rely on one authority, and a reopened order (site 4) can be dispatched again with progress already at 100%.

## How to fix

- Route every terminal write through `completeWorkOrder`/`cancelWorkOrder`/`failWorkOrder`, or add an explicit `reopenWorkOrder` transition to `ALLOWED` for the bale-block case that records the reversal and resets progress/coverage.
- Add a code-level guard (lint or a registry invariant) that `status: 'complete'` appears only inside `completeWorkOrder`.

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:1184,1320,1482-1492`; `src/farmbench/tools/registry-work-orders.ts:2403-2416`; `src/farmbench/tools/registry/infrastructure.ts:1053-1066`; `src/farmbench/engine/animal-enterprises.ts:1357-1359`; `src/farmbench/engine/scheduler/index.ts:2008-2040,2461-2620`; `src/farmbench/engine/operations-log.ts:153-165`; `src/farmbench/tools/registry/scheduler.ts:828-882`.
- `lat.md/scheduler.md#Work orders`.
- Runtime: not re-probed.
