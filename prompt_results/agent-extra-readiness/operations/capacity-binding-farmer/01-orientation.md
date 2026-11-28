# 1. Orientation — capacity visible before ordering

**Verdict: PASS (source-verified).**

## Contract / docs

`lat.md/scheduler.md#Capacity` — crew, machines and trucks bound how much work a phase can absorb; `lat.md/tools.md#Observations` — `buildObservation` exposes `capacity`.

## Evidence

- **source-verified** — `src/farmbench/engine/observe.ts#buildObservation` projects a `capacity` slice; `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:193` is the live derivation used by `src/farmbench/engine/scheduler/index.ts:620,1854` and `get_action_capacity`.

## What works

The agent can see available capacity before placing an order, from the same derivation the scheduler uses.

## What is broken / missing

No orientation defect for this lens.

## Fix

None for this stage.
