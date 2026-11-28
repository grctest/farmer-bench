# Stage 4: diversity

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Diversity index is published | `get_field_status`, observation | `rotationDiversityIndex` live | n/a | n/a | n/a | readout | n/a | field-history.ts#rotationDiversityIndex | source-verified |
| Only external consumer is the persona-lens harness | n/a | `lifecycle-drivers-environmental.ts:1659` proxy | counterfactual transform only | n/a | n/a | n/a | no dedicated NAV credit | lifecycle-drivers-environmental.ts | source-verified |
| Monoculture vs multi-field differ on the index | read tools | pure computation | n/a | n/a | n/a | 0 vs positive | n/a | field-history.ts | source-verified |

## Complete source trace

`rotationDiversityIndex` computes a bounded index across recorded field histories and is published in status reads. Its only external caller is the v6 persona-lens harness, which labels it a proxy and applies a counterfactual transform rather than a settlement credit (R-03). Maximising diversity therefore moves a readout, not a priced agronomic variable on its own.

## Stage findings

- R-03: diversity is a proxy readout, not a settlement path.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
