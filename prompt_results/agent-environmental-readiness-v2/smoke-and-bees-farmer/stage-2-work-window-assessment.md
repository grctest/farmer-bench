# Stage 2 — Work-window assessment (smoke-and-bees farmer)

**Purpose.** Does smoke actually flag a day as restricted (`workWindowForDay`, `assessWorkWindow`, `SMOKE_RESTRICT_INDEX`)?

## What works

`SMOKE_RESTRICT_INDEX = 55` (`work-windows.ts:14`); `workWindowForDay` derives a seeded `smokeIndex` (0–100) on the `weather.ops` stream (`:52-79`). `assessWorkWindow` maps smoke ≥55 → `closed`, ≥35 → `marginal`, else `open`, and sets codes `SMOKE_RESTRICTED`/`OK` plus `LIGHTNING_WINDOW`/`TRAFFICABILITY` for spray/harvest/outdoor (`:124-202`). `workWindowGate` returns the canonical code and enabling tool (`:209-227`). `enableWorkWindows`/`advanceWorkWindowNight` seed and refresh the cache (`:85-121`); the climate system enables it with the run seed (`weather.ts:1098-1106`). `lat.md/weather.md#Work windows`.

## What is broken / missing

No open finding. Smoke flags are computed and consumed by both work gating and the apiary (stage 3).

## How to fix

No fix required.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: `SMOKE_RESTRICT_INDEX=55` flags closed/marginal days. Works. Governing symbols re-verified in `src/`: `driftExposureForPlacement`, `DROUGHT_DEARTH_SEVERITY`, `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`. Leading caveat: [Medium] `get_apiary_quality` still omits `smokeTaintPct` and honey uses a separate grade label from grain.
