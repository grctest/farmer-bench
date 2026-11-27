# Stage 7 — Completion

## Question

Does `completeWorkOrder` settle exactly once and fix the order as terminal?

## Intended contract (docs)

`lat.md/scheduler.md#Work orders` (line 11) names `completeWorkOrder` as the function that "closes" an order. The audit prompt sharpens this into "settle exactly once and fix the order as terminal". `lat.md/crop-operations.md#Operation handlers` (lines 43–45) says completion handlers in `crop-operations.ts` translate accepted operations into crop state changes.

## What works

- `completeWorkOrder` (`work-orders.ts:1055-1067`) is idempotent: if `status === 'complete'` it returns the same object. Probe3 `completeIdempotent.sameRef = true`. It requires `progressPct >= 100`, calls `assertTransition(order,'complete')` (rejecting `cancelled → complete`), releases both bindings, and sets `status:'complete'`. Probe3 `engineLifecycle` recorded `doneStatus:'complete'`, `doneProgress:100`, `doneMachine:null`, `doneOperator:null`.
- `advanceWorkOrder` calls `completeWorkOrder` at the 100% boundary in both the legacy and zoned paths (`work-orders.ts:822,911`), so there is a single completion choke point for progression.
- Settlement is invoked once per completion by the scheduler: `scheduler/index.ts:1239-1270` calls `applyCropWorkOrderCompletion` only when `progressed.order.status === 'complete'` and `effectData !== undefined`. A completed order is no longer active, so it is not advanced again — no double settlement in the normal path.
- Probe4b confirmed real completion through the public surface: a 5-acre till order reached `progressPct:100`, `status:'complete'` at tick 1 with no harness errors; a 40-acre row-crop order auto-resumed from breakdown and completed at tick 10.

## What is broken or missing for an AI agent

- **`completeWorkOrder` is not itself a settlement path.** It only flips status and releases bindings. Actual crop/inventory/ledger effects live in `crop-completion.ts#applyCropWorkOrderCompletion` and are gated on `effectData !== undefined`. The docs/prompt framing ("completeWorkOrder settles") is inaccurate; an agent or reviewer reading `lat.md/scheduler.md#Work orders` would conclude closure and settlement are one step when they are two, with the second conditionally skipped.
- **The terminal guarantee is breakable on the error branch.** `scheduler/index.ts#failCropSettlement:79-98` writes `status:'failed'` onto an order that is already `complete` by direct object spread, bypassing `assertTransition` (`ALLOWED.complete = []`). This is reachable when `applyCropWorkOrderCompletion` throws (line 1261 catch) or when the crops catalog is absent (line 1244), so a settled/terminal order can be silently retyped as `failed` — a post-terminal status write that no legal edge permits.
- **Settlement failure is stored only as a notice + status rewrite**, with no distinct domain result code surfaced to the agent.

## Fix

1. Make the settlement relationship explicit in code and docs: either have `completeWorkOrder` accept and apply a settlement callback, or rename/re-document it as finalization and add a `lat.md/scheduler.md` sentence naming `applyCropWorkOrderCompletion` as the settlement step.
2. Replace the direct spread in `failCropSettlement` with a guarded transition. If `complete → failed` is a legitimate recovery, add that edge to `ALLOWED.complete` and call `failWorkOrder`; otherwise keep `complete` terminal and record the settlement error as a notice/flag without changing `status`.
3. Add a regression test that a settlement throw does not move a `complete` order out of `complete` (or that it does so through `failWorkOrder` with an explicit edge), and that settlement effects post at most once.

## Evidence citations

`src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder:1055-1067`, `#advanceWorkOrder:822,911`, `#ALLOWED:340-343`; `src/farmbench/engine/scheduler/index.ts:1239-1270`, `#failCropSettlement:79-98`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:1313`; probe3 `engineLifecycle`/`completeIdempotent`; probe4b `small_utility`/`big_rowcrop`.
