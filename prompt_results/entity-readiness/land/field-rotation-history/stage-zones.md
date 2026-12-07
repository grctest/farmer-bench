# Stage 7: Spatial zones and per-zone truth

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Validate zones | `field-zones.ts` `assertFieldZones` (called `494`) | source-verified |
| Bounds | `FIELD_ZONES_MIN`/`MAX` (1–6), `ZONE_YIELD_POTENTIAL_MIN/MAX` (0–200), `ZONE_ACRES_TOLERANCE` (0.01) | source-verified |
| Build from samples/plan | `buildFieldZonesFromSamples`/`buildFieldZonesFromPlan` (`field-zones.ts:483-493`) | source-verified |
| Commit zones | `field-zones.ts:465-527` `createFieldZones` (single writer of `zones`, `zoneSoils`, `zoneHistories`) | source-verified |
| Rollup | `field-zones.ts` `rollupZoneScalars` | source-verified |
| Yield factor | `field-zones.ts` `fieldZonesYieldFactor` | source-verified |
| Zone NAV | `realism/zone-nav.ts:21` `zoneCropValues` → `scoring.ts:1197` | source-verified |
| Zone observation | `realism/zone-observation.ts:36` `zoneBriefingAlerts` → `observe-views.ts:3390` | source-verified |
| Reader tool | `advanced-systems.ts:2229,2249` `get_zones` → `describeFieldZones` (`field-zones.ts:530`) | source-verified |

Zones are bounded by `assertFieldZones`, persisted in `FieldState`, reach NAV via
`zoneCropValues`, and are observable through `get_zones` and `zoneBriefingAlerts`.
Whether `zoneBriefingAlerts` is gated to `realism_v1` and whether absent zone
keys stay bit-identical under `standard` was not exhaustively re-derived in this
pass; `crop-zone-commit.ts:204` comments indicate the standard path is untouched
when zones are null.

Stage 7 verdict: **fully functional** for zone creation, NAV and observation
wiring (source-verified); bit-identity under `standard` not re-probed.
