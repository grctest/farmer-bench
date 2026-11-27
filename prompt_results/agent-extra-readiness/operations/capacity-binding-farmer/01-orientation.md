# 1. Orientation — capacity visible before ordering

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/engine/observe.ts:1717-1724` — `Observation.capacity` with `machineSlots`, `crewSlots`, `active`, `queued`, `paused`.
- `src/farmbench/engine/observe-views.ts:3080` — capacity derived from `capacityResourcesForState`.

## What works

- The agent can see slots and queue depth before placing an order.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

