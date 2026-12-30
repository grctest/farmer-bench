# Stage 7 — Spatial zones and per-zone truth

**Verdict: Functional at source level (runtime not re-probed).** Zones, per-zone soils and per-zone histories are single-writer, bounded, validated and reach yield and NAV; zone history is observable via `get_management_zones` and the observation, though `zoneBriefingAlerts` carries no history alert.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Zone bounds/constants | `field-zones.ts#FIELD_ZONES_MIN:31`, `#FIELD_ZONES_MAX:34`, `#ZONE_YIELD_POTENTIAL_MIN:36`, `#ZONE_YIELD_POTENTIAL_MAX:38`, `#ZONE_ACRES_TOLERANCE:41` | source-verified |
| Validator | `field-zones.ts#assertFieldZones:73-172` | source-verified |
| Builders | `field-zones.ts#buildFieldZonesFromSamples:315`, `#buildFieldZonesFromPlan:382` | source-verified |
| Roll-up and yield factor | `field-zones.ts#rollupZoneScalars:254`, `#fieldZonesYieldFactor:175` | source-verified |
| Single writer commits zones + zone soils + zone histories | `field-zones.ts#createFieldZones:463-520` (calls `withFieldZoneHistories`) | source-verified |
| Opening zones materialized | `scenario.ts:725-741` (`buildOpeningStripZonesForField`), `assertFieldZones` at `:238,290,350,402` | source-verified |
| Zone NAV | `realism/zone-nav.ts#zoneCropValues:17`; `scoring.ts:1586` (`cropAssetValues`) | source-verified |
| Zone briefing alerts | `realism/zone-observation.ts#zoneBriefingAlerts:53`; wired at `observe-views.ts:7597`; no history/rotation alert type in `zone-observability.ts` | source-verified |
| Absent-zone bit-identity | `fieldZonesYieldFactor` returns 1 for empty; `zonedRotationPenaltyFactor` returns 1 with no zones; `zoneCropValues` returns null with no zone stands; zone mirrors guard `zones.length === 0` | source-verified |
| Zone history observable | `get_management_zones` spreads `zone` incl. `priorCropHistory` (`field-zones.ts:552-558`); observation projects `source.zoneHistories[zone.id]` (`observe.ts:6192-6204`) | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public tools | `define_management_zones` (management_zones, `*`), `get_management_zones`, `get_zone_detail`, `get_field_status` (`include_zones` default true) |
| Handler | `advanced-systems.ts:2852` (`createFieldZones`) |
| Engine | `assertFieldZones`, `fieldZonesYieldFactor`, `rollupZoneScalars`, `withFieldZoneHistories`, `zoneCropValues` |
| Persisted state | `field.zones`, `field.zoneSoils`, `field.zoneHistories`, `field.gridRef` |
| Scheduler/Night | `scheduler/index.ts` zoned `applyZoneDECommit` |
| Invariants | `assertFieldZones`; `assertHistoryAndGradedLots` zone-series order/dedup/cap |
| Observation | observation zone rows include `history`; `get_management_zones` includes `priorCropHistory` |
| Ledger/NAV | `zoneCropValues` summed per zone in `cropAssetValues`; no double-count with field stand |
| Findings | FH-10 (`get_field_status.include_zones` schema gap); no history alert in `zoneBriefingAlerts` (observation note) |

## Notes

- `zoneBriefingAlerts` exists and is called, but `buildZoneAlerts` has no crop-history/rotation alert; per-zone history is still visible through `get_management_zones` and the observation field zone slice.
- The default opening always carries zones, so the "absent zone keys stay bit-identical under standard" claim can only be exercised by legacy/hand-built states. Note a docs drift: `lat.md/tests/unit-engine.md` still says `standard` emits no zones key, while `scenario.ts:463-478` now documents zones as unconditional for every opening.
