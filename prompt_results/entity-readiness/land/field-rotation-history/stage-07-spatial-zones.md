# Stage 7 - Spatial zones and per-zone truth

**Stage question:** Are zone layouts committed, do `zoneHistories` mirror into field history, and do zone stands reach NAV and zone briefings?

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
| Zone commit bounds and validator | `src/farmbench/engine/field-zones.ts#FIELD_ZONES_MIN/MAX` (31-34), `#ZONE_YIELD_POTENTIAL_MIN/MAX` (36-38), `#ZONE_ACRES_TOLERANCE` (40), `#assertFieldZones` (72-171), `#createFieldZones` (465-527) | source-verified | confirmed |
| Builders from samples/plan | `#buildFieldZonesFromSamples` (314), `#buildFieldZonesFromPlan` (381) | source-verified | confirmed |
| Zone histories are seeded at commit and mirrored at harvest | `#createFieldZones` (504-517); `src/farmbench/engine/crop-zone-commit.ts` (1104-1108) | source-verified | confirmed |
| Zone stands value NAV without whole-field double count | `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` (20-73); `scoring.ts` (1498-1516) | source-verified | confirmed |
| Zone briefings reach observation | `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` (40-58); `observe-views.ts` (4384) | source-verified | confirmed |
| Opening fields carry two-strip zones with distinct zone soils | `src/farmbench/engine/scenario.ts#attachRealismZonesToField` (418-443), opening attach (735) | source-verified | confirmed |
| Single ruleset: `RulesetId = 'realism_v1'`; the standard bit-identity requirement is historical | `src/farmbench/engine/state/advanced-systems-state.ts#RulesetId` (18); `README.md` | source-verified | noted |

## Trace

`define_management_zones` → zones/zoneSoils/zoneHistories → zone work orders → zone harvest mirror → merged field history → zoned rotation penalty and NAV.

## Gaps

- None for this entity. The prompt's `standard` comparison cannot be re-proved under the single-ruleset repo; zone-less fields still take legacy branches.
