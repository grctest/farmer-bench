# 3. Preemption — release and rebind

**Verdict: PASS (source-verified + runtime-probed).**

## Contract / docs

`lat.md/scheduler.md#Scheduling loop` — `preemptForHigherPriority` lets urgent work take resources without breaking scheduler invariants.

## Evidence

- **source-verified** — `src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority:1327-1360` targets `active` orders on the same machine with lower priority, calls `queueWorkOrder(..., 'preempted by higher-priority order ...')` and sets `stale:true`; the machine is released by `queueWorkOrder`. The comment explicitly avoids a paused state so work is not stranded.
- **runtime-probed** — a displaced order came back `{status:'queued', stale:true, machineId:null}` (SR-04 premise correction: the prompt's "paused, marked stale" is stale on the status point).

## What works

Lower-priority active work is paused in effect (queued+stale), the machine is released, and the scheduler can rebind it.

## What is broken / missing

No preemption defect; only the premise correction about the exact status label.

## Fix

Correct the audit premise and assert the queued+stale contract in a scheduler test.
