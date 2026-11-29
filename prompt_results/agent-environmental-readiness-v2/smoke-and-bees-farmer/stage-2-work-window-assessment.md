# Stage 2 — Work-window assessment (smoke-and-bees farmer)

**Purpose.** Does smoke actually flag a day as restricted (`workWindowForDay`, `assessWorkWindow`, `SMOKE_RESTRICT_INDEX`)?

## What works

`SMOKE_RESTRICT_INDEX = 55` (`work-windows.ts:14`); `workWindowForDay` derives a seeded `smokeIndex` (0–100) on the `weather.ops` stream (`:52-79`). `assessWorkWindow` maps smoke ≥55 → `closed`, ≥35 → `marginal`, else `open`, and sets codes `SMOKE_RESTRICTED`/`OK` plus `LIGHTNING_WINDOW`/`TRAFFICABILITY` for spray/harvest/outdoor (`:124-202`). `workWindowGate` returns the canonical code and enabling tool (`:209-227`). `enableWorkWindows`/`advanceWorkWindowNight` seed and refresh the cache (`:85-121`); the climate system enables it with the run seed (`weather.ts:1098-1106`). `lat.md/weather.md#Work windows`.

## What is broken / missing

No open finding. Smoke flags are computed and consumed by both work gating and the apiary (stage 3).

## How to fix

No fix required.
