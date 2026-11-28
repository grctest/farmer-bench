# Stage 2 — Trafficability

Question: is fieldwork genuinely blocked when soil is saturated or frozen?

## Design intent

`lat.md/crops.md` defines trafficability from available water and frozen ground.

## What works (source-verified)

- `soil.ts#soilTrafficabilityReason` (`:462-472`) returns `frozen` when `temperatureC < 2`, `saturated` when available-water fraction ≥ 0.85 (`:400`) or WFPS ≥ 0.75 (`:408`), else `trafficable`. Contractor bookings share the gate.

## What is broken / missing for an AI agent

- **F-02:** `runScheduler` does not call this helper; it trusts `field.trafficable` (`:827`). The live reason only reaches a separate frozen pause in `machinery-system.ts:262`, so a freshly saturated field can still be scheduled until the boolean is refreshed.

## How to fix

Recompute the reason from live soil at activation (with flood/drainage reopen) and treat the boolean as a cache.
