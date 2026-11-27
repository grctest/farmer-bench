# Stage 1: orientation

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| History and zone reads | get_field_status include_zones, get_zone_detail, get_crop_guide, get_observation | observabilityToolEntries; `*`; single registrations | `buildZoneAlerts` (zone-observability.ts:484) and `projectWeedSeedbank` read | None | field/zone history bounded to four seasons | alerts with enabling tools | n/a | observabilityToolEntries, buildZoneAlerts | source-verified |
| Years-since history visible | get_field_status | `yearsSinceHistoryCrop` defined in field-history.ts:73, internal caller only | `rotationAcceptance` consumer in crop-zones.ts | n/a | no mutation | advisory acceptance readout | n/a | yearsSinceHistoryCrop, rotationAcceptance | source-verified |
| Pagination | get_fields, get_zone_detail | observe group cursor/limit cap 200 | `paginate` helper | n/a | n/a | nextCursor | n/a | observeToolEntries | source-verified |

## Complete source trace

Field/zone history reads are live and bounded to the last four seasons (`lat.md/land-water.md:53`). `get_crop_guide` publishes stage aliases from the catalog. The history helpers are pure and advisory: `yearsSinceHistoryCrop` has only an internal caller and `rotationAcceptance` is a pure penalty readout with no planting gate (R-01). Pagination is capped at 200 by the observe group.

## Stage findings

- R-01: acceptance is not a gate.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
