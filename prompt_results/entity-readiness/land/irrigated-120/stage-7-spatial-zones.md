# Stage 7 — Spatial zones and per-zone truth

**Stage verdict: Fully functional (technical).** Zone bounds, atomic zone writers, zone yield potential, zone histories, zonal NAV and zone briefing alerts are live; standard states stay bit-identical when zone keys are absent.

## Persona / evidence

Seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days. Source-verified; no runtime probe.

## Complete trace

- **Public tools:** `get_field_status` with `include_zones` publishes `zoneId/acres/cropId/yieldPotentialPct`; `get_zone_detail`, `variable_rate`, `create_*_work_order` zoned variants; `get_grid_status` (grid geometry only).
- **Registration / availability:** `field-zones.ts` writers called from tools; `zone-fanout.ts#parseZoneScope` normalizes `scope: all|zoneId|zones|zone_ids`; whole-field verbs on heterogeneous fields fan out with `MIXED_FIELD_USE_ZONE_TOOL`.
- **Engine / constants:** `field-zones.ts#FIELD_ZONES_MIN = 1`, `#FIELD_ZONES_MAX = 6`, `#ZONE_YIELD_POTENTIAL_MIN = 0`, `#ZONE_YIELD_POTENTIAL_MAX = 200`, `#ZONE_ACRES_TOLERANCE = 0.01` (31–41); `assertFieldZones` (73) validates count/bounds/acreage; `buildFieldZonesFromSamples`/`buildFieldZonesFromPlan` and `rollupZoneScalars` (254) aggregate; `createFieldZones` (atomic writer, 460–521) writes `zones`, `zoneSoils`, `zoneHistories`; `fieldZonesYieldFactor` (175) feeds the read-side zone view (554) while each zoned stand's `yieldPotentialPerAcre` embeds its zone potential at `plantZone`.
- **Scheduler / Night:** `crop-zones.ts#plantZone/#advanceAllZones/#harvestZone` run the zone lifecycle on the agronomy tick with the shared kill gates; `scheduler/zone-commit.ts#applyZoneCompletion` commits proportional effects and is idempotent; D/E-gated ops record coverage truth.
- **Persisted state / invariants:** `FieldState.zones`, `zoneSoils`, `zoneHistories`, `gridRef`; `assertAdvancedSystemsState` (`invariants-advanced-systems.ts:334–353`) validates 1..6 zones, 0..200 yield potential and row-spacing/population bounds; `assertFieldZones` is writer-level.
- **Observation / NAV:** `realism/zone-observation.ts#zoneBriefingAlerts` (45) is called by `observe-views.ts:5034`, flattening cause chains into alerts with enabling tools; `criticalWakeAlerts`/`quietDayHint` gate multi-day sleep. `realism/zone-nav.ts#zoneCropValues` (17) is called by `scoring.ts#cropAssetValues` (1469), summing non-failed zone stands with no double count; returns `null` when no zone stands so `standard` NAV is byte-identical. `zoneBriefingAlerts` is under the `realism_v1` mode; absent zone keys stay neutral under `standard`.

## Evidence matrix

| Claim | Source | Class |
|---|---|---|
| Zone bounds and atomic writer | `field-zones.ts#FIELD_ZONES_*/#ZONE_*_TOLERANCE/#assertFieldZones/#createFieldZones` | source-verified |
| Zone yield factor and zone histories reach state | `field-zones.ts:175,554`; `field-history.ts#withFieldZoneHistories` | source-verified |
| Zone NAV roll-up wired and null-safe | `realism/zone-nav.ts#zoneCropValues`; `scoring.ts:1469` | source-verified |
| Zone alerts published under realism | `realism/zone-observation.ts#zoneBriefingAlerts`; `observe-views.ts:5034` | source-verified |

**Findings:** none specific to this stage.
