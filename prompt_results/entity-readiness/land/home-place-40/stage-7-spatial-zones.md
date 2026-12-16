# Stage 7 — Spatial zones and per-zone truth (`home_place_40`)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Bounds | `FIELD_ZONES_MIN = 1`, `FIELD_ZONES_MAX = 6`, `ZONE_YIELD_POTENTIAL_MIN = 0`/`MAX = 200`, `ZONE_ACRES_TOLERANCE = 0.01`, asserted by `assertFieldZones` | Pass |
| Builders | `buildFieldZonesFromSamples`, `buildFieldZonesFromPlan` | Pass |
| Yield effect | `fieldZonesYieldFactor`, `rollupZoneScalars` | Pass |
| Zone history | `zoneHistories`, `zoneHistoryKey`, `rotationPenaltyForZonedStore` | Pass |
| Zone NAV | `realism/zone-nav.ts#zoneCropValues` | Pass |
| Observation | `realism/zone-observation.ts#zoneBriefingAlerts` under `realism_v1` | Pass |
| Standard determinism | Absent zone keys leave standard runs byte-identical | Pass (documented) |

Trace: `src/farmbench/engine/field-zones.ts`, `field-history.ts`, `realism/zone-*`. No finding beyond the L-04 history lag.
