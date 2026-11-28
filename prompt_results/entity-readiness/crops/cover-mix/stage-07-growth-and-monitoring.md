# Stage 7 — Growth and monitoring

## Claim under audit

Verify biomass stand advance and get_field_status publishes biomass/N-credit potential.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_field_status` / `get_intercrop_status` |
| Registration + availability predicate | observability registry |
| Handler | phenology.ts#advanceStandDayWithClimate; crop-operations.ts#coverMixBiomassKgHa |
| Engine mutation | Stand gddAccrued/forageKgHa mutate |
| Scheduler / Night caller | Night tick advances stand |
| Persisted state + invariants | Stand biomass; intercrop state |
| Observation / alert | get_intercrop_status publishes ageDays/forageKgHa/eligibility |
| Ledger / NAV settlement | No ledger until termination |
| Exact source symbols | phenology.ts; intercropping.ts:124-182; crop-zones.ts:145 (750) |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Stand advances on 750 GDD | crop-zones.ts:145 | source-verified | PASS |
| 2 | Biomass gates N credit | crop-operations.ts:1094-1111 | source-verified | PASS |
| 3 | Observation publishes biomass + next tool | intercropping.ts:159-177 | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 7 verdict: growth and biomass observation are live.
