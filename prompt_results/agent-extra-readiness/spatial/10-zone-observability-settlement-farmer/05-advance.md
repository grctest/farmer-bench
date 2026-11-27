# Stage 5 — Advance

## Question

Does `advanceAllZones` advance each planted zone once per tick, with none skipped or double-stepped?

## Intended contract (docs)

`lat.md/spatial-realism.md#Field zones` (line 11) states: "The agronomy tick calls `advanceAllZones` for fields carrying zone stands using local weather at the same per-phase GDD cadence as field stands, so realism-zone crops develop between planting and harvest." `lat.md/simulation.md#Tick ordering` (lines 13–17) fixes one canonical tick order.

## What works

- `advanceAllZones(zones, input)` is a pure `zones.map(zone => advanceZoneTick(zone, input))` (`crop-zones.ts:570-575`) — one call advances every zone exactly once, no zone is skipped by the fan-out itself.
- Probe evidence: three planted zones at gdd 0 → after one call all three at gdd 9, stage `emergence`; after a second call all three at gdd 18. No zone double-stepped and none was skipped (probe2-main `stage5_afterOneAdvance`, `stage5_afterTwoAdvances`).
- The live caller is the agronomy tick: `src/farmbench/engine/agronomy.ts:1189-1216` maps fields with zones and calls `advanceAllZones(field.zones, {day, yearIndex, phase, tMinC, tMaxC, gddScale})` at line 1207, with `localWeather = fieldWeather(...)`. This is the only production caller (grep across `src/`). The end-to-end probe shows stands reaching `emergence` after normal `end_phase` ticks (probe4-e2e-plant).
- `isZoneMature` (`crop-zones.ts:578-582`) gates harvest on `stage === 'mature' || gddAccrued >= gddTarget*0.95`; advancing is what makes that transition possible.

## What is broken or missing for an AI agent

- **The advance is invisible per zone to the agent.** GDD accumulation exists in `zone.cropStand.gddAccrued` (probe2-main shows 9/18), but `get_zone_detail` has no `gddAccrued` key and `get_observation().fields[0].zones` is null (stage 1/4). `get_field_status.zones` exposes only `{zoneId, acres, cropId, yieldPotentialPct}` — no stage or GDD. An agent cannot tell whether a zone is progressing toward maturity or whether one zone is stalled; it can only wait and try `harvest_field`.
- The field-level `gddAccrued` that *is* in `buildObservation` comes from `field.gddAccrued` (`observe-views.ts:355`), not from the zone stands advanced by this function, so the visible number is not the zone truth.

## Fix

1. Add per-zone `gddAccrued`, `gddTarget`, `stage` and `cumulativeQuality` to the `get_zone_detail` response and the observation field-zone view (stage-1 fix), sourced from `zone.cropStand`.
2. Optionally aggregate a `zoneMaturityCount` / `zonesNearMaturity` line into `buildObservation` so an agent can decide when to fan out harvest without calling `get_zone_detail` per zone.

## Evidence citations

`src/farmbench/engine/crop-zones.ts#advanceAllZones:570-575`, `#advanceZoneTick:…`, `#isZoneMature:578-582`; sole live caller `src/farmbench/engine/agronomy.ts:1189-1216` (call at 1207); observer gap `src/farmbench/tools/registry/observability.ts:365-399`, `src/farmbench/engine/observe-views.ts:348-407`; `--seed 1` probe fields `stage5_afterOneAdvance`, `stage5_afterTwoAdvances`, `stage4_zoneDetail`.
