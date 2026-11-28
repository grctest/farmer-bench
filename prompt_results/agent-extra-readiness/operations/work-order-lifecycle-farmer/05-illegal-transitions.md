# 5. Illegal transitions — domain error vs harness fault

**Verdict: FAIL (source-verified + runtime-probed).**

## Contract / docs

`lat.md/scheduler.md#Work orders` — illegal transitions should be clean domain refusals; `lat.md/runner-internals.md#Failure classification` — a true programming fault becomes `HARNESS_ERROR` and fails the attempt.

## Evidence

- **source-verified** — `src/farmbench/tools/registry/scheduler.ts:418-443` (`pause_work_order`) and `:464-483` (`cancel_work_order`) call `pauseWorkOrder`/`cancelWorkOrder` with no status guard or try/catch.
- **source-verified** — `src/farmbench/engine/scheduler/work-orders.ts#assertTransition:1464-1469` throws `TypeError` on an illegal edge; terminal statuses have `ALLOWED = []` (473-475).
- **source-verified** — `src/farmbench/tools/tool-codes.ts#classifyToolError:941-954` maps an unexpected `TypeError` to `HARNESS_ERROR` with `harness:true`.
- **runtime-probed** — `pauseWorkOrder({status:'complete'}, 'operator','x',1,0)` threw `TypeError` and `classifyToolError` returned `{"code":"HARNESS_ERROR","message":"invalid work order transition: complete -> paused_operator","harness":true}`; `cancelWorkOrder({status:'complete'},'x')` likewise returned `HARNESS_ERROR`.

## What works

The engine correctly refuses illegal edges; the failure is in classification, not in the state model.

## What is broken / missing

An agent cancelling an already-complete order poisons the attempt as a harness fault instead of receiving a `rejected` result (WO-01, High).

## Fix

Pre-check terminal status in the `pause_work_order`/`cancel_work_order` handlers and return a registered domain code (e.g. `WORK_ORDER_TERMINAL` with an enabling tool), or change `assertTransition` to throw a `FarmBenchError` with a stable code.
