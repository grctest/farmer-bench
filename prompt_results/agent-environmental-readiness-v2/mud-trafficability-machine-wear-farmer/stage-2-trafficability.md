# Stage 2 — Trafficability (trafficability farmer)

Verdict: **Reason-specific block exists; scheduler uses a stale cache** (`F-02`).

## What works

- **[S]** `soil.ts#soilTrafficabilityReason:462-472` returns `frozen` or `saturated` with a `trafficable` fallback; `#isTrafficable:631` is the boolean wrapper. Thresholds are published constants: `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` (`:400`) and `TRAFFICABILITY_MAX_WFPS = 0.75` (`:408`).
- **[S]** `machinery-system.ts:262` calls `soilTrafficabilityReason` to pause frozen work, and contractor bookings share the same helper.

## What is broken / missing for an AI agent

- **[S]** `runScheduler` never recomputes the reason (`scheduler/index.ts:832,1085,1445,1503` use `field.trafficable`), so a saturated field can be scheduled until some other system refreshes the flag.
- **[S]** `F-05`: docs describe a ~95% threshold while source uses 0.85/0.75.

## Fix

Recompute the reason at order activation and align the doc with the published constants.

## Evidence

[S] `src/farmbench/engine/soil.ts:400,408,462-472,631`, `src/farmbench/engine/scheduler/index.ts:832,1085,1445,1503`, `src/farmbench/engine/machinery-system.ts:262`, `lat.md/weather.md#Work windows`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Reason-specific block exists (`F-02`)** against current source: stage 'Trafficability'. Governing symbols re-verified in `src/`: `workWindowOperationForOrder`, `COLD_WEAR_MULTIPLIER`, `coverFractionForField`. Leading caveat: [High] `createWorkOrder` still maps only spray/harvest and the scheduler gates on the cached boolean.
