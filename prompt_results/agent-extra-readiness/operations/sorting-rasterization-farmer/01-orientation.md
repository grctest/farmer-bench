# 1. Orientation — queues, priorities, cellM and zone progress

**Verdict: PASS (source-verified).**

## Contract / docs

`lat.md/scheduler.md#Scheduling loop` — orders are sorted, preempted and dispatched each pass; `lat.md/spatial-internals.md#Cell addressing and hashing` — canonical cell grid underpins mask rasterization.

## Evidence

- **source-verified** — `src/farmbench/engine/observe.ts#buildObservation` exposes queued work orders and `workOrderIds`; `src/farmbench/engine/scheduler/work-orders.ts#WorkOrderState` carries `priority`, `coverage.cellM` (1/5/10), `zoneProgress` and `doneRuns`.
- **source-verified** — `src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder:792` derives a square grid from `acres` at `cellM`, returning null over the cell cap.

## What works

The agent can see queued orders, priorities, coverage resolution and per-zone progress before a scheduling pass.

## What is broken / missing

No orientation defect for this lens.

## Fix

None for this stage.
