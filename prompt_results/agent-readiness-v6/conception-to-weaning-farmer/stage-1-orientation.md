# Stage 1: orientation

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Herd reads | get_herd_status, get_observation, manage_livestock action=inspect | foundation.ts read, observe.ts:0, livestock tool group | `buildObservation` live in 3 modules; `manageLivestock` routes inspect with no herdId | n/a | herd seam; `assertLivestock` | alerts with enabling tools | n/a | livestockToolEntries, buildObservation | source-verified |
| Detail reads | growth_curve, reserves | foundation.ts reads detail helpers | `weightAtAgeKg`, `reserveQualityReport` | n/a | no mutation | cohort paging capped | n/a | livestock-depth.ts, livestock-reserves.ts | source-verified |
| Livestock-only availability | manage_livestock, sell_product | `availableToolsForState` hides nine names until `hasDomain(livestock)` | Registry predicate, not a caller label | n/a | herd existence | hint on hidden tools | n/a | registry.ts#availableToolsForState | source-verified |

## Complete source trace

`get_herd_status` is a foundation placeholder backed by a live engine reader, and `manage_livestock action=inspect` returns all herds when no herdId is supplied (`lat.md/tool-plumbing.md:15`). `growth_curve` and `reserves` are read-only projections of `weightAtAgeKg`/`reserveQualityReport`. Livestock mutation tools appear only after a herd exists, so a crop-only farm cannot forge a breeding call. Cohort/individual paging caps are documented in `lat.md/nutrient-herd-detail.md`.

## Stage findings

- No additional stage-specific finding beyond the ranked list.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
