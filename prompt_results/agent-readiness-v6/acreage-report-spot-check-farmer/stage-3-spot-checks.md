# Stage 3: spot checks

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Spot-check evidence is state-derived | payment day | `fsaPlantedAcresForCrop` from standing/history/base | n/a | Night settlement | crop state | n/a | n/a | programs.ts#fsaPlantedAcresForCrop | source-verified |
| 5% tolerance and over/under-filing codes | payment day | `acreageSpotCheck`, `FSA_ACREAGE_SPOT_TOLERANCE_PCT` | withholds payment | Night | notice | withheld notice | no payment | programs.ts#acreageSpotCheck | source-verified |
| Preview verdict at filing is absent | `file_acreage_report` | no `previewVerdict` returned | n/a | n/a | n/a | n/a | n/a | A-03 | source-verified |
| Lease/base-acre fallback supports truthful filing | engine | base-acre fallback live | n/a | n/a | n/a | n/a | n/a | programs.ts | source-verified |

## Complete source trace

On `FSA_PAYMENT_DAY`, the spot check compares filed acres against `fsaPlantedAcresForCrop` from standing crop, current-year field history or base-acre fallback, applies the 5% tolerance, and withholds payment with a notice on a breach. The math is live and deterministic. The filing tool itself offers no preview verdict (A-03), so an agent cannot see the likely withhold until payment day.

## Stage findings

- A-03: no filing-time preview verdict.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
