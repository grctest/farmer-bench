# 2. Sort — deterministic comparator and enterprise interleaving

**Verdict: PASS (source-verified + runtime-probed).**

## Contract / docs

`lat.md/scheduler.md#Scheduling loop` — dispatch order comes from deterministic `sortWorkOrders` priority; `lat.md/simulation.md#Determinism` — replay seeds pin order.

## Evidence

- **source-verified** — `src/farmbench/engine/scheduler/work-orders.ts#compareWorkOrderUrgency:1216-1232` orders by priority desc, then `dueDay` asc, then `createdTick` asc, then id; `#sortWorkOrders:1234-1278` interleaves enterprises round-robin within each priority bucket; `selectNextQueuedOrder` uses the same comparator for fairness rotation.
- **runtime-probed** — equal-priority orders sorted with earlier `dueDay` ahead of older `createdTick`, confirming the comparator (SR-03 premise correction: the prompt's "created tick then id" is incomplete).

## What works

Sorting is deterministic, priority-descending and enterprise-fair across all callers in the scheduler pass.

## What is broken / missing

No sort defect. The only finding is the stale premise about tie-break ordering (SR-03, Low).

## Fix

Correct the audit premise; keep `selectNextQueuedOrder` fairness rotation documented alongside the comparator.
