# 4. Legal transitions

**Verdict: PASS (source-verified).**

## Contract / docs

`lat.md/scheduler.md#Work orders` — each documented operation moves an order along a permitted edge.

## Evidence

- **source-verified** — `src/farmbench/engine/scheduler/work-orders.ts#ALLOWED:457-476` defines legal edges: `proposed → reserved/queued/cancelled`, `reserved → active/queued/cancelled`, `active → queued/paused_*/complete/cancelled/failed`, paused states → active/cancelled/failed, terminal states → `[]`.
- **source-verified** — `#reserveWorkOrder:616`, `#activateWorkOrder:630`, `#queueWorkOrder:651`, `#pauseWorkOrder:667`, `#cancelWorkOrder:721`, `#completeWorkOrder:1201` each call `assertTransition` to enforce the edge.

## What works

Every legal status change goes through one comparator; terminal immutability is encoded in the empty lists.

## What is broken / missing

No legal-transition defect.

## Fix

None for this stage.
