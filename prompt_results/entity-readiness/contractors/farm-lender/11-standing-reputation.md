# 11 — Standing and reputation

Verdict: **Partially functional**. The four-band standing surface responds to real events (breach, package completeness, rating), and lender reputation moves the operating-line rate through a live factor. But the band terms only differentiate `RESTRICTED`, and a denial (authoritative or advisory) has no standing effect.

## Evidence matrix

| Check | Symbol / source | Result | Evidence |
|---|---|---|---|
| Four bands | `lender.ts#LenderStandingBand` STRONG/STABLE/WATCH/RESTRICTED | present | source-verified |
| Band derivation | `lenderStandingBand({openBreaches, packageComplete, rating})` | breach → RESTRICTED; D → RESTRICTED; incomplete → WATCH; A/B → STRONG; C → STABLE | source-verified |
| Band consumed by terms | `operatingLineLimit(..., band)` with `LENDER_BAND_TERMS` | STRONG/STABLE/WATCH identical (1/0); RESTRICTED 0.8/1 | source-verified |
| Band in readouts | `get_lender_status` (`standingBand`, `recorded.standingBand`), `file_lender_package` (`standingBand`) | yes | source-verified |
| Reputation score | `getReputationScore(state, LENDER_REPUTATION_KEY = 'lender')` | default neutral (50) | source-verified |
| Reputation → rate | `lenderStandingTermFactor` = 2 − `reputationTermsMultiplier(score)`; used in `operatingLineRateBps` and `issueTermLoan` | yes | source-verified |
| Positive event | full operating-line repayment → `adjustReputation(..., +3, ...)`, once per year (`lender_repaid_full:<year>`) | live | source-verified |
| Negative events | loan-holder default → `recordLoanDefaultConsequences` (−25/−30) and rating step-down; returned payment downgrades rating | live | source-verified |
| Denial standing effect | `record_credit_denial` and adverse `request_credit` | none (advisory; no rating/reputation change) | source-verified |
| Band cosmetics | WATCH is computed for an incomplete package, which already affects terms separately | no independent term effect | source-verified |

## Trace

- **Tool.** `get_lender_status` returns `standingBand`, `rating`, `recorded`, `enforcementActive`, `pledgedCollateral`, `payoffReadyIds`, `releasedLienIds`. `get_credit_status` returns `lenderStandingScore` and `lenderStandingFactor`.
- **Engine.** `lenderStandingBand` is pure over persisted inputs. `lenderStandingTermFactor` reads the `lender` counterparty's reputation score; `operatingLineRateBps` scales the spread term by it.
- **Events.** `recordLoanDefaultConsequences` (default) applies `applyCreditRatingEvent(state,'defaulted_loan')` and `recordDefaultReputation`. `recordOperatingLinePayoffCredit` applies +3. `record_returned_payment` applies `applyReturnedPaymentEvent` (rating down) but no reputation.
- **Observation.** Band surfaced in `get_lender_status`; `enforcementActive` is true when breached, open breaches or `defaultedLoanId`.
- **Ledger/NAV.** Reputation has no direct ledger posting; it changes the rate on future accrual and term issuance.
- **Invariants.** Reputation scores are bounded 0..100 by `adjustReputation`; standing reload round-trip is covered by `assertStandingReloadRoundTrip` (per `lat.md/invariants.md`).

## Notes

- The band is a cosmetic label for STRONG/STABLE/WATCH; only RESTRICTED moves terms. If the benchmark expects four distinct pricing bands, the table must be differentiated.
- An adverse denial does not reduce lender standing. If the audit expectation is that "a denial has a live standing effect", this is a gap; if the design wants denials advisory, the prompt should not require it.
