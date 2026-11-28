# 8. Evidence that the lifecycle is live

**Verdict: PARTIAL (runtime-probed).**

## Contract / docs

`lat.md/tool-domains.md#Result codes` — handler codes resolve to `ok`/`rejected`/`error` statuses; `lat.md/runner-internals.md#Failure classification` — harness faults are retained as attempt evidence.

## Evidence

| Probe (bun, current source) | Result |
|---|---|
| `pauseWorkOrder({status:'complete'}, 'operator','x',1,0)` | threw `TypeError: invalid work order transition: complete -> paused_operator` |
| `classifyToolError` of that throw | `{"code":"HARNESS_ERROR","message":"invalid work order transition: complete -> paused_operator","harness":true}` |
| `cancelWorkOrder({status:'complete'},'x')` + classify | `HARNESS_ERROR`, `harness:true` |

- **source-verified** — the live tool chain is `registry/scheduler.ts:418-483 → work-orders.ts#assertTransition → tool-codes.ts#classifyToolError`; the full season dispatcher path was not run.

## What works

The lifecycle rules are real and the refusal is deterministic; the harness classification is observable and retained.

## What is broken / missing

The refusal is misclassified as a harness fault (WO-01). A full seed-1 create→complete→pause dispatcher trace was not captured.

## Fix

Apply the stage-5 domain-error fix, then capture a seed-1 dispatcher trace asserting the refusal code is `rejected` with `harness:false`.
