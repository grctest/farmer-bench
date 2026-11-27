# Stage 3: spot checks

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Tolerance math | get_fsa_payment / Night | `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5` | `acreageSpotCheck` compares filed to `fsaPlantedAcresForCrop` | `postFsaArcPlc` at day 215 | withhold notice | verdict in readout | payment withheld | programs.ts:674,1399,1262 | source-verified |
| Evidence precedence | get_fsa_payment | `fsaPlantedAcresForCrop` uses standing crop, same-year history, then base acres | `lat.md/information-programs.md:45` documents precedence | n/a | no mutation | evidence source in notice | n/a | programs.ts:870, fsa.ts:90 | source-verified |
| Over/under and zero planted | get_fsa_payment | Spot-check code returned for failing verdict | No planted acres => `continue` with no payment | Night | n/a | `ACREAGE_SPOT_CHECK_FAILED` | no cash | programs.ts:1265 | source-verified |
| Preview vs Night parity | get_fsa_payment | Same helper in both paths | `fsaPaymentReadout` and `postFsaArcPlc` both call `acreageSpotCheck` | Night | n/a | identical verdict | n/a | fsa.ts:90, programs.ts:1262 | source-verified |

## Complete source trace

`acreageSpotCheck` is called from both the read (`fsa.ts:90`) and Night settlement (`programs.ts:1262`) with the same 5% constant, so a preview cannot disagree with the payment decision. `fsaPlantedAcresForCrop` prefers standing/history over base-acre fallback, which also lets a harvested crop pass truthfully (`lat.md/agent-readiness.md:99`). Leased acres are represented through parcel tenure, but no separate leased-acres spot-check branch exists in the source read.

## Stage findings

- No additional stage-specific finding beyond the ranked list.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
