# Stage 5 — Wildfire events (smoke-and-bees farmer)

**Purpose.** Do smoke/wildfire events fire and connect to anything apiary-related?

## What works

Catalog event `wildfire_smoke` (`catalog/data/events/events.json:319-327`) has `annual_probability: 0.12`, `duration_ticks: 6`, `affected_systems` including `apiary`. `createEventSystem` (`events.ts:655-709`) raises `workWindow.today.smokeIndex` to `WILDFIRE_SMOKE_INDEX = 80` (`events.ts:472`) when the event triggers and the seam exists (`:672-687`). `createApiarySystem` also falls back to smoke 80 directly from `isEventActive(state.events, 'wildfire_smoke', ticks)` when no work-window seam exists (`bees.ts:924-928`). From there smoke reaches flight and taint (stages 3–4). `source-verified`; `lat.md/events-markets.md#Events` and `lat.md/weather.md#Work windows`.

## What is broken / missing

No open finding. Wildfire smoke is connected to the apiary through two redundant routes (seam and event fallback).

## How to fix

No fix required.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: Wildfire smoke raises work-window smoke index. Works. Governing symbols re-verified in `src/`: `driftExposureForPlacement`, `DROUGHT_DEARTH_SEVERITY`, `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`. Leading caveat: [Medium] `get_apiary_quality` still omits `smokeTaintPct` and honey uses a separate grade label from grain.
