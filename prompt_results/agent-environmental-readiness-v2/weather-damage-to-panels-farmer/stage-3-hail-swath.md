# Stage 3 — Hail swath (panel-damage farmer)

Verdict: **Crops only** (`F-02`).

## What works

- **[S]** `weather.ts#hailSwathIntensity:1287` places a seeded band with defined width/offset and returns 0 outside / 0–1 inside; `#hailDamageForField:1332` multiplies regional intensity by swath intensity and a field risk multiplier (`lat.md/weather.md#Field weather`).
- **[S]** The crop path consumes both helpers on the agronomy tick (`agronomy.ts:1185-1201`).

## What is broken / missing for an AI agent

- **[S]** `F-02`: no code path feeds swath intensity to a structure/energy site. `events.ts:818-825` calls `applyStructureWeatherDamage` without `fieldId`/`structureIds`, so `infrastructure-assets.ts:1029-1041` damages **every** structure with one event-wide severity. Panels on an unhit field lose the same condition as panels in the swath.

## Fix

For each energy site, derive swath intensity from the site's `fieldId`, pass filtered `structureIds` plus per-site severity to `applyStructureWeatherDamage`, and assert that an unhit field's panels keep full condition.

## Evidence

[S] `src/farmbench/engine/weather.ts:1287,1332`, `src/farmbench/engine/agronomy.ts:1185-1201`, `src/farmbench/engine/events.ts:818-825`, `src/farmbench/engine/infrastructure-assets.ts:1001-1056`, `lat.md/weather.md#Field weather`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Crops only (`F-02`)** against current source: stage 'Hail swath'. Governing symbols re-verified in `src/`: `COLD_STORE_FLOOD_DAMAGE_FACTOR`, `COLD_STORE_FLOOD_PROTECTION_FACTOR`, `fieldInfrastructureServiceFactor`. Leading caveat: [High] the hail swath reaches crops but not panels, and fire damage still bypasses the canonical resale write.
