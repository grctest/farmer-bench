# Stage 1: orientation

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Field/zone history and crop guides are readable | `get_field_status` (`include_zones`), `get_zone_detail`, `get_crop_guide`, `get_observation` | Published in observability registry | n/a (read-only) | n/a | four-season history | zone alerts | n/a | field-history.ts, zone-observability.ts | source-verified |
| Acceptance is exposed as a readout | `get_field_status` | `rotationAcceptance` called from read paths | n/a | n/a | n/a | acceptance value in status | n/a | field-history.ts#rotationAcceptance | source-verified |
| Pagination does not hide fields | read tools | bounded lists with cursor | n/a | n/a | n/a | n/a | n/a | observability.ts | source-verified |

## Complete source trace

Orientation reads expose field/zone crop history, years-since, current stands, soil constraints and planting prerequisites before a plan or planting commits. `rotationAcceptance` is computed on these reads but never refuses a planting (R-01); it is a number the agent must interpret. Zone alerts disclose the next enabling tool before a tight rotation is planted.

## Stage findings

- R-01: acceptance is advisory, not a gate.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
