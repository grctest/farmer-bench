# Stage 1 — Orientation (trafficability farmer)

Verdict: **Works.**

## What works

- **[S]** `get_field_status` exposes field soil state, and `get_machinery_status` exposes wear/fuel; `lat.md/crops.md` documents soil moisture/trafficability, `lat.md/machinery-labor.md#Machinery wear` documents wear and breakdown.
- **[S]** The observation layer publishes `mudWorkHours` plus an enabling alert, so the agent can see that muddy work occurred.

## What is broken / missing for an AI agent

- **[S]** The live reason (`frozen`/`saturated`/`trafficable`) from `soil.ts#soilTrafficabilityReason:462` is not published on the field status row; the agent sees a cached `trafficable` boolean (`F-02`).
- **[S]** No applied fuel/wear uplift is published on completed work orders (`F-04`).

## Fix

Publish `trafficabilityReason`, `appliedWearMultiplier` and `appliedFuelUplift` in field/machinery status.

## Evidence

[S] `src/farmbench/engine/soil.ts:462-472`, `src/farmbench/engine/machinery.ts:136-175`, `lat.md/crops.md`, `lat.md/machinery-labor.md#Machinery wear`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: stage 'Orientation'. Governing symbols re-verified in `src/`: `workWindowOperationForOrder`, `COLD_WEAR_MULTIPLIER`, `coverFractionForField`. Leading caveat: [High] `createWorkOrder` still maps only spray/harvest and the scheduler gates on the cached boolean.
