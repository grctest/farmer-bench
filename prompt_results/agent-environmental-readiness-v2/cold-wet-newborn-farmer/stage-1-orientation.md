# Stage 1 — Orientation: rain/cold forecast, young-stock counts, bedding and brooder/creep inventory

Purpose: the agent must see exposure versus protection. **Verdict: the bedding status read is wrong by five days.**

## Design intent

`lat.md/livestock.md#Herds`:11; `lat.md/environmental-systems.md` (shelter/bedding); `lat.md/weather.md#Daily weather`:7.

## Source verification

- `foundation.ts:484,496` uses a 2-day bedding-dry window (H1) `[source-verified]`.
- Engine `BEDDING_DRY_DAYS = 7` (`livestock-husbandry.ts:661`) and observation agree at 7 (`observe-views.ts:2154-2157`) `[source-verified]`.
- Brooder/creep seams (`brooderTempC`, `creepZoneWarmed`) appear in input-schema fallbacks and observation `[source-verified]`.

## What works

`get_observation` exposes cold-wet risk, bedding status and young-stock counts with the engine's correct 7-day bedding definition.

## What is broken or missing for an AI agent

- **H1:** `get_herd_status` contradicts observation and can declare bedding dry when losses are already accruing `[source-verified]`.

## How to fix

Import `BEDDING_DRY_DAYS` in `foundation.ts`. See `findings-and-fixes.md` H1.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
