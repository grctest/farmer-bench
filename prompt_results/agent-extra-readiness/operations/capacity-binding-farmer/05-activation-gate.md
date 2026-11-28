# 5. Activation gate — slot before spend

**Verdict: PARTIAL (source-verified).**

## Contract / docs

`lat.md/tool-domains.md#Work-order tools` — `maybeActivateCropWorkOrder` binds a runnable machine/operator or annotates the result when it cannot; `lat.md/scheduler.md#Crew capacity caveat`.

## Evidence

- **source-verified** — `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder:1021-1040` checks bound machine/operator counts against resources; on capacity pressure it queues the order but returns `code:'OK'` with `data.queuedReason:'phase_capacity'` (CB-03 residue).
- **source-verified** — `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder:2167-2181` now returns `code:'QUEUED'` with `queuedReason` on pure capacity failure (part of CB-03 fixed).

## What works

Activation requires a bound slot before seed deduction; the zero-productive-hours case is guarded (1016-1025) so a free machine/operator is not falsely queued.

## What is broken / missing

The two activation paths disagree on the envelope code: one returns `QUEUED`, the other `OK`+`queuedReason`. An agent may read the latter as success.

## Fix

Return the registered `QUEUED` code consistently from `activateOperationWorkOrder`, keeping `queuedReason` and `enablingTool:'end_phase'` for detail.
