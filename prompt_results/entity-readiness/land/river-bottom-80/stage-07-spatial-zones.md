# Stage 7 - Spatial zones and per-zone truth

**Stage question:** Are zones validated, committed and observable under realism_v1, and absent keys bit-identical under standard?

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
| Validation | `src/farmbench/engine/field-zones.ts#assertFieldZones` | source-verified | confirmed |
| Bounds 1-6, 0-200, 0.01 acres | `#FIELD_ZONES_MIN`, `#FIELD_ZONES_MAX`, `#ZONE_YIELD_POTENTIAL_MIN`, `#ZONE_YIELD_POTENTIAL_MAX`, `#ZONE_ACRES_TOLERANCE` | source-verified | confirmed |
| Builders | `#buildFieldZonesFromSamples`, `#buildFieldZonesFromPlan` | source-verified | confirmed |
| Roll-up and yield factor | `#rollupZoneScalars`, `#fieldZonesYieldFactor` | source-verified | confirmed |
| Zone histories | `zoneHistories` | source-verified | confirmed |
| Zone NAV | `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` | source-verified | confirmed |
| Zone briefing | `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` | source-verified | confirmed |
| Standard bit-identical | optional zone keys | source-verified | confirmed |

## Trace

Acquired field → zones built from samples/plan → per-zone commits → roll-up → zone lots in NAV → briefing alerts.
