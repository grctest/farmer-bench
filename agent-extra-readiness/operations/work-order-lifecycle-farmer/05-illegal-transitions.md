# Stage 5 — Illegal transitions

## Question

Are off-list transitions refused as domain errors rather than crashes?

## Intended contract (docs)

`lat.md/error-model.md#Error taxonomy` (lines 9–11) states errors are typed by origin so callers can distinguish agent mistakes, domain rejections, provider failures, and harness faults. `#Tool result codes` (lines 15–19) says thrown errors are mapped onto codes with a harness flag, and `#Harness faults` (41–43) says harness faults are programming failures that must fail the attempt. `lat.md/testing-readiness.md#Guard coverage` (line 11) explicitly flags that "invalid work-order transitions are classified as harness faults" as an unguarded gate.

## What works

- One tool already does it right. `registry-work-order-activation.ts#activateOperationWorkOrder:725-810` wraps `reserveWorkOrder`/`activateWorkOrder`/`resumeWorkOrder` in `try/catch` and returns `VALIDATION_ERROR` with the reason. Probe2: `activate_work_order` on a cancelled order returned a clean code; probe3: `activate_work_order` on a `complete` order returned `VALIDATION_ERROR {reason:"invalid work order transition: complete -> reserved"}` with **zero** harness errors.
- `resume_work_order` pre-validates with `isPaused(order)` (`registry/scheduler.ts:1012-1018`) and returns `VALIDATION_ERROR "order is not paused"` for terminal orders — probe2/probe3 confirmed clean results.
- The dispatcher never aborts a run on a thrown handler error; it returns a rejected envelope (`dispatcher.ts:1319-1335`), so the fault is observable rather than fatal.

## What is broken or missing for an AI agent

- **`pause_work_order` and `cancel_work_order` let `assertTransition`'s `TypeError` escape.** `work-orders.ts#assertTransition:1281-1287` throws `new TypeError("invalid work order transition: …")`. `pauseWorkOrder` (540) and `cancelWorkOrder` (585) call it. The handlers at `registry/scheduler.ts#pause_work_order:313-319` and `#cancel_work_order:359` call those functions with **no try/catch**. The dispatcher catch (`dispatcher.ts:1319-1323`) calls `classifyToolError`, whose final branch (`tool-codes.ts:555-568`) maps any stray `TypeError` to `HARNESS_ERROR` with `harness:true` and calls `pushHarnessError`.
- Seed-1 evidence: probe2 `cancel_work_order` on an already-`cancelled` order → `{code:"HARNESS_ERROR", data:{message:"invalid work order transition: cancelled -> cancelled", harness:true}}`, `harnessErrors:1`; `pause_work_order` on a fresh `proposed` order → `HARNESS_ERROR "invalid work order transition: proposed -> paused_operator"`, `harnessErrors:2`. Probe3 reproduced `pause` and `cancel` on a `complete` order as `HARNESS_ERROR` with the same shape.
- Impact: an agent legitimately probing the transition graph is penalized as if it had a programming fault. These faults flow into attempt manifests as diagnostic evidence (`lat.md/runner-internals.md#Failure evidence`), contradicting `lat.md/error-model.md#Error taxonomy` and confirming the `lat.md/testing-readiness.md#Guard coverage` warning.

## Fix

1. Add a stable domain code `INVALID_WORK_ORDER_TRANSITION` to `tool-codes.ts#DOMAIN_REJECTION_CODES` and wrap both handler bodies (`registry/scheduler.ts:313-319`, `:359`) in `try/catch` returning that code with the transition message — mirroring the existing `activateOperationWorkOrder` pattern.
2. Alternatively, export a non-throwing `canTransition(order, next)` from `work-orders.ts` and have both handlers pre-check, returning `VALIDATION_ERROR {from,to}` before calling the mutator.
3. Add regression tests asserting `ok:false`, non-harness code, and `session.harnessErrors.length === 0` for `proposed→paused_operator`, `cancelled→cancelled`, and `complete→cancelled`.

## Evidence citations

`src/farmbench/engine/scheduler/work-orders.ts#assertTransition:1281-1287`, `#pauseWorkOrder:527-550`, `#cancelWorkOrder:581-593`; `src/farmbench/tools/registry/scheduler.ts:313-319,359`; `src/farmbench/tools/tool-codes.ts#classifyToolError:555-568`, `#DOMAIN_REJECTION_CODES:424`; `src/farmbench/runner/dispatcher.ts:1319-1335`; `src/farmbench/tools/registry-work-order-activation.ts:725-810`; probe2 `cancelTwice`/`pauseProposed`/`harnessMessages`; probe3 `pauseDone`/`cancelDone`.
