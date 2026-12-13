# Stage 7 - Spatial zones and per-zone truth

**Stage question:** Can `dads_place_240` commit a 1-6 zone layout, have it validated and persisted, and does per-zone truth reach yield, NAV and observation?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Zone tool commits a 1..6 zone layout from samples or a plan | `src/farmbench/tools/registry/advanced-systems.ts` (`define_management_zones`, 2470-2579); `src/farmbench/engine/field-zones.ts#createFieldZones` (465-527) | source-verified | confirmed |
| Constants: min 1, max 6, yield potential 0..200, acres tolerance 0.01 | `#FIELD_ZONES_MIN` (31), `#FIELD_ZONES_MAX` (34), `#ZONE_YIELD_POTENTIAL_MIN/MAX` (36-38), `#ZONE_ACRES_TOLERANCE` (40) | source-verified | confirmed |
| Validation rejects bad ids, duplicate zones, bad drainage class, acres over field | `#assertFieldZones` (72-171) | source-verified | confirmed |
| Builders from samples and from plan | `#buildFieldZonesFromSamples` (314-363), `#buildFieldZonesFromPlan` (381-399) | source-verified | confirmed |
| Roll-ups: yield factor, scalar roll-up | `#fieldZonesYieldFactor` (174-189), `#rollupZoneScalars` (253-295) | source-verified | confirmed |
| Zone histories are seeded/merged and bounded | `#createFieldZones` (504-517); `src/farmbench/engine/field-history.ts#withFieldZoneHistories` (425-455) | source-verified | confirmed |
| Zone stands value the growing book in scoring | `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` (20-73); caller `src/farmbench/engine/scoring.ts` (1498) | source-verified | confirmed |
| Zone briefing alerts reach observation with cause chains and guidance | `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` (40-58); `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` (544+); caller `src/farmbench/engine/observe-views.ts` (4384) | source-verified | confirmed |
| `get_field_status` publishes zone rows and `get_management_zones` is a paged reader | `observability.ts#getFieldStatus` (525, 551-559); `advanced-systems.ts` (2585-2600) | source-verified | confirmed |
| Single-ruleset reality: `RulesetId = 'realism_v1'`; the "bit-identical under standard" claim is historical | `src/farmbench/engine/state/advanced-systems-state.ts#RulesetId` (18); `README.md` "Single mode only" | source-verified | noted |

## Trace

`define_management_zones{fieldId:'F-00x', plan:[...]}` → `parseZoneDefinitions` → `buildFieldZonesFromPlan` → `assertFieldZones` → `createFieldZones` writes `zones`, `zoneSoils`, `zoneHistories` atomically → agronomy per-zone work → `zoneCropValues` in NAV → `buildZoneAlerts` → `zoneBriefingAlerts` → observation; `get_field_status` with `include_zones` shows the rows.

## Gaps

- None for dads. The `standard` ruleset comparison in the prompt is historical: the repo now has a single `realism_v1` ruleset, so there is no alternate ruleset to prove bit-identity against.
