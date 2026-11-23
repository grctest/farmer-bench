# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence of correct zone reads, or is the mechanic cosmetic?

## Intended contract (docs)

`lat.md/engine-support.md#Zones and spatial readers`: zone fan-out, pagination and spatial health readers "connect realism data to reports." `lat.md/spatial-realism.md#Field zones`: zone crop lifecycle runs at the same per-phase GDD cadence as field stands, so "realism-zone crops develop between planting and harvest." `lat.md/validity-evidence.md#Baselines`: evidence must be collected artifacts, not prose. The audit lens asks for an *observable effect*, not just a published helper.

## What works

- A `--seed 1` realism_v1 year (10 m grid to keep the run tractable) advanced the full horizon via `advanceSessionPhase`: `final clock {"yearIndex":1,"day":1,"phase":"morning","ticks":1460}` — exactly `TICKS_PER_CROP_YEAR`. The realism zone `F-001:Z-01` survived all 1460 ticks. A standard run reached the identical clock.
- Correct zone reads are observable when the state is made non-empty: the `get_zone_alerts` walk returned 60/60 unique alerts (stage 5), and the zoned-plant settlement produced a `ZONE_COMPLETE` alert with a full cause chain in `Observation.alerts` (stage 7). `zoneGrowingLines`, `lotNavLines`, `livestockNavLines`, `zoneCropValues`, `sensorScopeNote`, `criticalWakeAlerts`, `shouldWakeEarlyForAlerts`, `quietDayHint` all have live callers (grep of `src/`), so the helpers the docs name are not dead code.
- The NAV breakdown path is live and reconciles: `get_nav_breakdown` returns `totalCents` from `computeDetailedNav` plus zone/lot/head lines (observability.ts:814-866).

## What is broken or missing for an AI agent

- **A no-action 365-day realism year is completely silent on zones.** Probe (37 `buildObservation` samples across the year): `zoneAlertObs=0`, `ZONE_COMPLETE=0`, `ZONE_STRESS=0`, `PEN_HEALTH=0`, `WITHDRAWAL=0`, `workOrders=0`. The standard run is identical in this respect. Zone observability is *purely reactive*: nothing in the normal realism tick derives a zone alert from the grid or zone crop state, so a season that does not explicitly create zoned work orders or write zone stress fields exhibits no zone evidence at all. An agent that simply "runs the farm" gets no zone signal to act on.
- **The realism-only zone crop lifecycle does not feed the alert source.** `advanceAllZones` grows zone stands and `zoneCropValues` values them for NAV (scoring.ts:719), but `buildZoneAlerts` never reads zone stand stress/moisture/yield divergence. The two realism subsystems are connected to NAV but not to the alert/paging observability surface.
- **The one zone signal a normal run could produce is crash-bound.** The only public path that produced a zone alert in a full play-through (zoned `plant_field`, stage 7) is the same path that aborts the tick for a plausible `seed_units` input (F1). With correct seed units it works; with a mistaken-but-accepted input it ends the year early.

## Fix

1. Add a zone-derived alert source to `buildZoneAlerts` from realism truth that a normal year populates — e.g. `gridMoistureMean` deficit vs zone threshold, `zone.yieldPotentialPct` below field mean, or zone stand GDD lag — returning `[]` when `field.zones` is absent so standard stays byte-identical.
2. Wire `advanceAllZones`/spatial grid tick to write the `pestLevel`, `diseaseLevel` or `sprayDamage` fields that `buildZoneAlerts:459-479` already reads, so the documented stress alert is reachable in play.
3. Fix F1 so the agent's first zoned action cannot abort the season; then add a `--seed 1` regression that a zoned plant followed by settlement yields a `ZONE_COMPLETE` alert without throwing.

## Evidence citations

`lat.md/engine-support.md#Zones and spatial readers:49-53`; `lat.md/spatial-realism.md#Field zones:7-11`; `src/farmbench/engine/zone-observability.ts#buildZoneAlerts:420-548`; `src/farmbench/engine/scoring.ts:719`; `src/farmbench/engine/observe.ts#buildObservation:935,1338`; `--seed 1` probe fields: `YEAR realism_v1 obsCalls=37 zoneAlertObs=0 … workOrders=0`, `YEAR standard …`, `ZONE_COMPLETE appeared at tick 1`.
