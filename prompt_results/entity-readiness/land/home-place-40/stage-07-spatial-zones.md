# Stage 7 - Spatial zones and per-zone truth

**Stage question:** Are zones validated, committed and observable under realism_v1, and bit-identical when absent under standard?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Zone validation | `src/farmbench/engine/field-zones.ts#assertFieldZones` | source-verified | confirmed |
| Bounds 1-6 zones | `#FIELD_ZONES_MIN`, `#FIELD_ZONES_MAX` | source-verified | confirmed |
| Yield potential 0-200 | `#ZONE_YIELD_POTENTIAL_MIN`, `#ZONE_YIELD_POTENTIAL_MAX` | source-verified | confirmed |
| Acres tolerance 0.01 | `#ZONE_ACRES_TOLERANCE` | source-verified | confirmed |
| Builders | `#buildFieldZonesFromSamples`, `#buildFieldZonesFromPlan` | source-verified | confirmed |
| Roll-up | `#rollupZoneScalars` | source-verified | confirmed |
| Yield factor | `#fieldZonesYieldFactor` | source-verified | confirmed |
| Zone histories | `zoneHistories` (state seam) | source-verified | confirmed |
| Zone NAV | `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` | source-verified | confirmed |
| Zone briefing alerts | `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` | source-verified | confirmed |
| Opening zones are materialised | `src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField` | source-verified | confirmed |
| Standard bit-identical when absent | optional `zones` key; absent path unchanged | source-verified | confirmed |

## Trace

Opening scenario builds two strip zones with distinct per-zone soils → zone work commits per zone → `rollupZoneScalars` and `fieldZonesYieldFactor` price heterogeneity → `zoneCropValues` adds zone lots to NAV → `zoneBriefingAlerts` surfaces the next zone action under realism_v1.
