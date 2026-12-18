# Stage 7 — Spatial zones and per-zone truth

**Verdict: Fully functional.** Zone bounds/builders/rollups are enforced and committed to state; zonal stands reach NAV and quality; zone alerts are additive so standard runs stay bit-identical. Evidence: source-verified. Persona: seed `1`, standard ruleset with `SPATIAL_DEFAULTS` zones+grid (`realism_v1`), 365 days; runtime not re-probed.

## Complete trace

| Gate | Symbol / path | Registration | Handler → mutation | Persisted state / invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Exposed | `get_field_status` (`include_zones`), `get_grid_status`, zone planting/harvest fan-out | observability order 1.5 / grid order 1.7, phase `*` | read-only / fan-out | — | per-zone soil/stand/yield potential | — | `observability.ts:549–557`; `tool-plumbing.md#get_grid_status entry` | source-verified |
| Reachable | zone tools | field carries `zones`; `parseZoneScope` accepts `all`/`zoneId`/`zones`/`zone_ids`, unknown → `ZONE_NOT_FOUND` | — | — | mixed-field notice `MIXED_FIELD_USE_ZONE_TOOL` | — | `lat.md/engine-support.md#Zones and spatial readers`; `zone-fanout.ts` | source-verified |
| Executed | `assertFieldZones` | loader + per-tick invariant | bounds check before state write | rejects bad plans | — | — | `field-zones.ts:73`; `lat.md/spatial-realism.md#Field zones` | source-verified |
| Executed | `buildFieldZonesFromSamples` / `buildFieldZonesFromPlan` | zone creation | build zone geometry/soil | `field.zones`, `zoneSoils` | — | — | `field-zones.ts:315,382` | source-verified |
| Executed | `createFieldZones` | single atomic writer | writes `zones`, `zoneSoils`, `zoneHistories` together | atomic on rejection | — | — | `field-zones.ts:463,502` | source-verified |
| Effective | `rollupZoneScalars`, `fieldZonesYieldFactor` | createFieldZones | `yieldFactor` persisted from zones | zone yield potential | — | yield/quality | `field-zones.ts:175,254,554` | source-verified |
| Effective | `zoneHistories` keyed `fieldId:zoneId`, last 4 seasons | zone commit | merge into field history (latest year wins) | persisted | — | — | `field-history.ts:347,497,593`; `field-zones.ts:502` | source-verified |
| Settled / NAV | `realism/zone-nav.ts#zoneCropValues` → `scoring.ts#cropAssetValues` | scoring | values live zone stands; returns null when no zone stands → field-stand fallback, no double count | zonal growing book | — | NAV once per zone | `scoring.ts:38,1469`; `zone-nav.ts:17` | source-verified |
| Observable | `realism/zone-observation.ts#zoneBriefingAlerts` | `observe-views.ts:5034` | flat cause chains into briefing lines with enabling tools | read-only | zone alerts in observation | none | `zone-observation.ts:45–69` | source-verified |
| Durable | standard runs bit-identical | — | module returns empty slices when zones absent | absent zone keys omitted | — | neutral | `zone-observation.ts:1–5`; `lat.md/spatial-realism.md` | source-verified |

## Evidence matrix

| Claim | Source | Class | Verdict |
|---|---|---|---|
| `assertFieldZones`, `FIELD_ZONES_MIN=1`, `MAX=6`, `ZONE_YIELD_POTENTIAL_MIN=0`, `MAX=200`, `ZONE_ACRES_TOLERANCE=0.01` | `field-zones.ts:31–41,73` | source-verified | Pass |
| `buildFieldZonesFromSamples` / `buildFieldZonesFromPlan` / `rollupZoneScalars` live | `field-zones.ts:254,315,382` | source-verified | Pass |
| `fieldZonesYieldFactor` committed to state | `field-zones.ts:175,554` | source-verified | Pass |
| `zoneHistories` committed | `field-history.ts:593`; `field-zones.ts:502`; `crop-zone-commit.ts:251` | source-verified | Pass |
| `zoneCropValues` reaches NAV | `scoring.ts:1469` | source-verified | Pass |
| `zoneBriefingAlerts` observable under `realism_v1` | `zone-observation.ts:45`; `observe-views.ts:5034` | source-verified | Pass |
| Absent zone keys bit-identical under `standard` | `zone-observation.ts:1–5` (empty slices), `lat.md/spatial-realism.md:5` | source-verified | Pass |

## Findings

- None in this stage. (L-04 concerns the *history mirror*, tracked in stage 6; it does not negate zone-state truth. RES-FATE-01 is a cover-termination helper drift, not a zone defect.)

## Resolved since prior audit

- Zoned stands now reach NAV and quality via `zoneCropValues` (`scoring.ts#cropAssetValues`), and `zoneStandPlanterParity`-style helpers are no longer relied on for the NAV path; no field-zone blocker to re-report.
- Standard/realism hash parity is preserved by additive, empty-when-absent zone projections (`lat.md/spatial-realism.md`).
