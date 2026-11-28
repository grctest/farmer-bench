# 2. Status vocabulary — authoritative set

**Verdict: PASS (source-verified).**

## Contract / docs

`lat.md/scheduler.md#Work orders` — legal statuses and lifecycle of a work order.

## Evidence

- **source-verified** — `src/farmbench/engine/scheduler/work-orders.ts:69-80` exports `WORK_ORDER_STATUSES` (10 values: proposed, reserved, queued, active, paused_weather, paused_operator, paused_zone_blocked, complete, cancelled, failed), used by the `ALLOWED` table (457-476) and `assertTransition` (1464-1470).

## What works

One exported tuple is the authority for statuses across engine and tools; terminal states (`complete`, `cancelled`, `failed`) have empty `ALLOWED` lists.

## What is broken / missing

No status-vocabulary defect.

## Fix

None for this stage.
