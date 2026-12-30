# Stage 6 — Reputation and standing

## Scope

Verify that `COUNTERPARTY`, `reputationPriceMultiplier` / `reputationTermsMultiplier` / `reputationServiceFeeMultiplier` and `recordDefaultReputation` change terms from persisted standing rather than a caller label, and that a default is remembered.

## Complete trace

| Layer | Implementation | Evidence |
|---|---|---|
| Counterparty keys | `COUNTERPARTY` (`reputation.ts:16`) covers elevator, processor, landlord, vet, agronomist, consultant, nutritionist, contractor, beekeeper, workers, regulator, coop, coopContract and input supplier. The lender uses the separate `LENDER_REPUTATION_KEY = 'lender'` (`:74`), deliberately not pre-seeded; the first write creates the record. | `source-verified` |
| Multipliers | `reputationPriceMultiplier` (`:103`, 0.95..1.05), `reputationTermsMultiplier` (`:109`, 0.9..1.1) and `reputationServiceFeeMultiplier` (`:119`, inverse price) all read a bounded `0..100` score with neutral 50 = 1.0. | `source-verified` |
| Lender terms | `lenderStandingTermFactor` (`credit.ts:919`) reads `getReputationScore(state, LENDER_REPUTATION_KEY)` and returns `2 - reputationTermsMultiplier(score)`. `operatingLineRateBps` (`lending-night.ts:72`) applies that factor to the rating/step-up/package spread inside the calibrated commercial band. The score is never read from tool arguments. | `source-verified` |
| Default record | `recordLoanDefaultConsequences` (`credit.ts:684`) applies `applyCreditRatingEvent(state, 'defaulted_loan')` (persists `credit_rating:<rating>` in `programsState.applications`; `applyCreditRatingEvent` `:654`) and `recordDefaultReputation(state, LENDER_REPUTATION_KEY, lostCents)` (`reputation.ts:262`), which lowers the score by 25 (30 if loss > 100,000¢), increments `defaults` and stamps the reason. | `source-verified` |
| Persistence across ticks/years | The score lives in `state.reputation.counterparties.lender`; the rating marker lives in `programsState.applications`. Both are plain state persisted on the next tick and across the year boundary. | `source-verified` |
| Readback | `get_lender_status` returns `rating`, `standingBand`, `rateBps`, `recorded.rating` and `recorded.standingBand`; `lenderObservation` exposes `enforcementActive` and `operatingLineHeadroomCents`. | `source-verified` |
| Caller label | No lender tool accepts a `score`, `standing` or `reputation` argument; the `whatIf` `rating` override only drives the hypothetical block, not persisted state or a recorded charge. | `source-verified` |

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Reputation keys defined and persisted | Pass | `source-verified` |
| Three multipliers exist and are bounded | Pass | `source-verified` |
| Lender rate moves with persisted standing | Pass | `source-verified` |
| Default is remembered (score + rating) | Pass | `source-verified` |
| Caller cannot supply standing/score | Pass | `source-verified` |
| Default consequences apply once and persist | Pass — marker-based write, persists on state | `source-verified` |

## Findings in this stage

No new finding. A covenant default (`checkLenderCovenants` → `recordLoanDefaultConsequences`) correctly remembers the rating hit and lender reputation; it intentionally does not set `finance.defaultedLoanId` (that field is for term-loan default), consistent with the code comment at `lender.ts:1346`.

