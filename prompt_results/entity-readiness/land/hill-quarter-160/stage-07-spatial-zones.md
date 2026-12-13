# Stage 7 - Spatial zones and per-zone truth

**Stage question:** Are zones validated, committed and observable under realism_v1, and bit-identical when absent?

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
| Bounds | `#FIELD_ZONES_MIN`, `#FIELD_ZONES_MAX`, `#ZONE_YIELD_POTENTIAL_MIN`, `#ZONE_YIELD_POTENTIAL_MAX`, `#ZONE_ACRES_TOLERANCE` | source-verified | confirmed |
| Builders | `#buildFieldZonesFromSamples`, `#buildFieldZonesFromPlan` | source-verified | confirmed |
| Roll-up / yield | `#rollupZoneScalars`, `#fieldZonesYieldFactor` | source-verified | confirmed |
| Zone NAV | `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` | source-verified | confirmed |
| Zone briefing | `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` | source-verified | confirmed |

## Trace

Acquired quarter → zones → per-zone commits → roll-up → NAV → briefing.
