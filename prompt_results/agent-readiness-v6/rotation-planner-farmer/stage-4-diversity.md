# Stage 4: diversity

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Diversity index | get_field_status | `rotationDiversityIndex` defined once | Only external caller is the v6 lens driver | No production caller | no persisted credit | readout only | proxy delta in counterfactual | field-history.ts:161, v6-remediation.md | source-verified |
| Monoculture vs multi-field | n/a | Index returns 0 for monoculture, 1 for all-distinct | `lat.md/land-water.md:53` publishes the scale | n/a | n/a | n/a | n/a | field-history.ts:161 | source-verified |
| Zone diversity | get_zone_detail | No separate zone diversity writer | Zone penalty reaches quality through `zonedRotationPenaltyFactor` | agronomy daily tick | zone history | n/a | quality effect | field-history.ts:474 | source-verified |

## Complete source trace

`rotationDiversityIndex` is live only in the fixed-seed lens harness, and `lat.md/v6-remediation.md` explicitly marks rotation diversity `proxy: true`: the lane transforms crop yield rather than crediting a new NAV bucket. Zone diversity is not a separate mechanic; the per-zone penalty folds into daily quality via `zonedRotationPenaltyFactor` (agronomy.ts). Monoculture versus multi-field therefore changes an advisory index and (through interval penalties) quality, not a dedicated diversity credit (R-03).

## Stage findings

- R-03: diversity is advisory/proxy by design.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
