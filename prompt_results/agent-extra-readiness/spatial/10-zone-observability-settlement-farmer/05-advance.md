# Stage 5 — Advance

`src/farmbench/engine/crop-zones.ts#advanceAllZones:636-641` maps `advanceZoneTick` over every zone with a stand, skipping failed/fallow zones. `[SOURCE]`

## Live caller

`src/farmbench/engine/agronomy.ts:1570` calls `advanceAllZones(field.zones, …)` for fields carrying zone stands, at the same per-phase GDD cadence as field stands. `lat.md/spatial-realism.md#Field zones:11` documents this. `[SOURCE]`

## `--seed 1` probe [RUNTIME]

`advanceAllZones(zones, {day:101, yearIndex:0, gdd:5, ...})` on the seed-1 field returned a new array with the same one zone — one advance per zone, no skip or double-step at the helper level.

## Verdict

PASS — every planted zone advances once per tick; the stale "find its live caller" question is answered by `agronomy.ts:1570`.
