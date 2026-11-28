# 6. Queue path — holds place without seed spend

**Verdict: PASS (source-verified; stale premise resolved).**

## Contract / docs

`lat.md/scheduler.md#Carry-over and resume` — paused/queued orders carry forward with bounded auto-cancel and explicit resume rules.

## Evidence

- **source-verified** — `src/farmbench/tools/registry-work-order-planting.ts#isBoundWorkOrder:93-97` requires `code==='OK'` and status `active`/`reserved`; inventory consumption and cash posting run only when bound (1259,1273,1552).
- **source-verified** — `queueWorkOrder` records `queuedReason:'phase_capacity'` so the scheduler can bind a freed slot later.

## What works

A `QUEUED` order holds its place without spending seed; charge waits for scheduler promotion that binds a machine/operator.

## What is broken / missing

The prompt's suspected "QUEUED order spends seed before a slot exists" seam is stale (CB-04 resolved). No defect.

## Fix

Correct the audit premise; keep the bound-status gate covered by a regression test.
