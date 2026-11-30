# Stage 3 — Smoke gating

**Verdict: Spray/harvest gated; outdoor work orders are not.**

## Design intent

`lat.md/weather.md#Work windows` says the same consolidated gate applies across outdoor work; the persona tests one smoke gate across spray, harvest and crew tasks.

## What works

- [source-verified] `workWindowGate(state, operation, trafficable)` (`engine/work-windows.ts:209-227`) refuses spray/harvest with `SMOKE_RESTRICTED` when smoke >= 55, returning canonical code, enabling tool, day and restart delay.
- [source-verified] `fieldWorkToolEntries` (`tools/registry/field-work.ts:150-171`) refuses closed spray/harvest with `WORK_WINDOW_CLOSED` and an enabling tool; `registry-work-orders.ts:415-424` gates spray/harvest order creation similarly.

## What is broken or missing for the agent

- [source-verified] `registry-work-orders.ts:415` sets `windowOperation = operation === 'spray' || operation === 'harvest' ? operation : undefined`, so a new outdoor/crew order is created with code `OK` on a smoke-closed day (H1). The `outdoor` verdict is only consumed by advisory reads (`tools/registry/info-advice.ts:109`, `scheduler.ts:1358,1426`).
- [source-verified] `trafficOverride` is passed to the gate at `registry-work-orders.ts:422`; if extended to outdoor, it must stay scoped to trafficability and not override smoke.

## How to fix

- Map crew/outdoor operations to `workWindowGate(state, 'outdoor', ...)` at order creation and keep `trafficOverride` trafficability-only.

## Renewal (current source)

Stage is partial: spray/harvest creation is gated (`registry-work-orders.ts:449-457`), but `workWindowGateForOrder` (`work-windows.ts:238`) has no caller and outdoor/crew orders bypass the smoke gate (F1).
