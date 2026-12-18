# Stage 11 - Standing and reputation

**Contract:** the STRONG/STABLE/WATCH/RESTRICTED bands respond to package completeness, covenant results and payment behaviour, and counterparty standing moves price/terms through published bands; a letter or denial has a live standing effect; no cosmetic band drifts from real state.

**Verdict:** Partial.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Band inputs | `src/farmbench/engine/lender.ts#lenderStandingBand` reads `openBreaches`, `packageComplete`, `rating` - all state-derived, recomputed per call, never persisted | source-verified |
| Band responds to package completeness | incomplete package -> WATCH | source-verified |
| Band responds to covenant results | any open breach -> RESTRICTED | source-verified |
| Band responds to payment behaviour | only through the rating (`record_returned_payment`, `recordLoanDefaultConsequences`); the lender reputation score is not a band input | source-verified |
| Band moves terms | only RESTRICTED changes limit/spread (`LENDER_BAND_TERMS`); STRONG/STABLE/WATCH are term-identical | source-verified |
| Reputation moves terms | `lenderStandingTermFactor` multiplies line and term-loan rates; lender reputation starts neutral 50 and moves on default (`recordDefaultReputation`, -25/-30) | source-verified |
| Reputation can move upward | no caller credits lender reputation (sales to `'lender'` never occur) | source-verified |
| Letter/denial has a live effect | `record_credit_denial` is advisory (`ADVISORY_ONLY`); an adverse commercial `request_credit` writes `commercial_denial:<product>` which unlocks government direct, but moves no standing | source-verified |
| No cosmetic drift | the band is a pure function of state - it cannot drift; the risk is the opposite, that three of four bands are cosmetic | source-verified |
| Separate identity spaces | band (package/breach/rating), reputation key `'lender'`, advice source `farm_lender`, catalog id - no binding | source-verified |

## Trace

- **Public tool/action and exact schema:** `get_lender_status` (band, rating, guarantee), `get_credit_status`, `get_reputation` (`counterpartyId`).
- **Registration and availability predicate:** unconditional; reads are phase `*`.
- **Handler:** `finance.ts#get_lender_status`, `#get_credit_status`.
- **Engine mutation:** `lenderStandingBand`, `lenderReadoutExtras`, `lenderStandingTermFactor`, `adjustReputation`.
- **Scheduler/Night caller:** `interestAccrualNight` (standing factor), `serviceDueTermLoans`/`checkLenderCovenants` (reputation on default).
- **Persisted state and invariants:** `reputation.counterparties.lender`; `credit_rating:*` markers; band not persisted.
- **Observation/alert:** band in `get_lender_status`; `lenderObservation.enforcementActive`; no dedicated standing notice.
- **Ledger/NAV settlement:** rate effect only.
- **Exact source symbol:** `src/farmbench/engine/lender.ts#lenderStandingBand`, `LENDER_BAND_TERMS`; `src/farmbench/engine/reputation.ts#reputationTermsMultiplier`.
- **Evidence class:** source-verified.

## Assessment

The band is honest - derived, never stored, so it cannot drift - but it is mostly cosmetic: only RESTRICTED changes terms, and a D rating with a complete package is classified STABLE at filing. The persisted lender reputation is a second, independent standing that does move rates, but it can only fall (defaults), never rise. The `farm_lender` advice source is a third identity with no binding to either. A denial or a covenant letter moves the rating or markers but not the reputation; there is no single counterparty standing an agent can reason about.

## Findings

- LEND-11 (three bands term-identical; D never RESTRICTED), LEND-18 (no rating/reputation recovery), LEND-A1 (advice source identity).
