# Stage 1 - Identity and terms

Verdict: **Partial** (source-verified). The published terms are engine constants and persisted state, not caller labels, but `get_credit_status` does not publish the line's own live rate.

## Claims

| Claim | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Prime 8.0% | `src/farmbench/engine/credit.ts#DEFAULT_PRIME_PCT = 8.0` | source-verified | Pass |
| Rating spreads | `#creditRateSpreadPct` (A 2.5 / B 4.0 / C 6.0 points over prime) | source-verified | Pass |
| Emergency micro cap 500,000c | `#EMERGENCY_MICRO_LOAN_CAP_CENTS = 500_000`; `#emergencyMicroLoanDrawCents` | source-verified | Pass |
| Emergency micro 8% per 10 days | `#EMERGENCY_MICRO_PERIOD_PCT = 0.08`, `#EMERGENCY_MICRO_PERIOD_DAYS = 10` | source-verified | Pass |
| Line cap is persisted state | `state.finance.operatingLineCents` (opening `src/farmbench/engine/scenario.ts#OPERATING_LINE_CENTS = 5_000_000`) | source-verified | Pass |
| Status publishes prime and line shape | `src/farmbench/tools/registry/finance.ts#get_credit_status`: `primePct`, `operatingLine`, `outstandingDebtCents`, `availableLineCents`, `lenderStandingScore/Factor` | source-verified | Pass |
| Status publishes the line's live rate | `get_credit_status` computes `rateBps` for `authoritativeProduct` (`equipment_term` unless a commercial denial is on record), not for the operating line; `get_lender_status` does publish an `operating_line` rate, but the rate the Night actually charges (with step-up and standing) lives only in `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` | source-verified | **Fail** |
| Caller rate/tenor args are not authoritative | `#CREDIT_RATE_TENOR_ARG_KEYS` ignored and echoed | source-verified | Pass |

## Trace

`get_credit_status` (`financeToolEntries`, domain `finance`, phase `*`) ->
persisted applications/funds/rating -> `creditDecision` and `creditRateBps` -> response. The line's actual accrual rate is assembled in `interestAccrualNight` from `DEFAULT_PRIME_PCT + (spread + stepUp + packageSpread) * standingFactor`.

## Gaps

- `OL-1` (Medium): the line's borrowing rate is hidden from the status read.
