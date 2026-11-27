# Stage 3: instruction quality

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Instruction text scored | spray_field ticket | `scoreSprayTicketInstruction` exposed from spray-ticket-terms.ts | Called by `sprayTicketDriftMultiplier` internally | n/a | no persisted grade field named by prompt | n/a | n/a | spray-ticket-terms.ts:125,148 | source-verified |
| Completeness drives drift factor | spray_field | `sprayTicketCompleteness` over precision fields | `sprayTicketDriftMultiplier` called by crop-operations.ts:851 | Completion pass | spray effect data | n/a | drift efficacy/cash | spray-ticket-terms.ts:65,148, crop-operations.ts:851 | source-verified |
| Drift factor is a live consumer | spray_field | n/a | `applySprayTicketDriftTerm`/`sprayTicketDriftMultiplier` used in settlement | Completion | no advisory-only storage | n/a | priced drift | spray-ticket-terms.ts:167, crop-operations.ts:851 | source-verified |

## Complete source trace

The prompt asks whether a stored grade without a live consumer is a finding. Source shows the opposite: the grade is not persisted as a stand-alone field but is recomputed from work-order effect data by `sprayTicketDriftMultiplier`, which has a live caller in `crop-operations.ts`. `scoreSprayTicketInstruction` and `sprayTicketReworkHours` are called only inside `spray-ticket-terms.ts`, so wording quality remains advisory while completeness is the priced signal (T-03). The 0.5/0.75 factors are published in `lat.md/compliance-trade.md`.

## Stage findings

- T-03: wording quality is advisory by design; do not claim a cash effect.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
