# Stage 3 - Pricing and settlement math

Verdict: **Partial** (source-verified). The Night rate is assembled from persisted rating, step-up, package spread and standing, in integer cents, but the manual draw and the Night auto-draw do not share one ceiling authority.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Rate from prime + spread x standing | `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`: `lineRateBps = round((DEFAULT_PRIME_PCT + (spread + stepUpPts + packageSpreadPts) * standingFactor) * 100)` | source-verified | Pass |
| Standing factor from persisted reputation | `src/farmbench/engine/credit.ts#lenderStandingTermFactor` -> `getReputationScore(state, LENDER_REPUTATION_KEY)`; neutral 50 gives 1.0 | source-verified | Pass |
| Integer-cent daily accrual | `src/farmbench/engine/finance.ts#accrueInterest`: `round(debt * bps * days / (10000*365))` | source-verified | Pass |
| Manual draw ceiling includes lender package limit | `src/farmbench/tools/registry/finance.ts#borrow_operating_line` (`lenderLineLimitCents` + headroom) | source-verified | Pass |
| Night cash-cover draw respects the same limit | `interestAccrualNight` computes `availableCreditCents = max(0, operatingLineCents - debtCents)` and calls `borrowOperatingLine`, which checks only the tier cap + headroom, not `lenderLineLimitCents` | source-verified | **Fail** |
| Rate is not caller-controlled | caller rate/tenor keys echoed in `ignoredArgs` | source-verified | Pass |

## Trace

Persisted `programsState.applications` -> `creditRatingFromApplications` -> `lenderLineSpreadPts` -> `lenderStandingTermFactor` -> `lineRateBps` -> `accrueInterest` -> `accrued_interest` liability -> `repay_operating_line` clears it first.

## Findings

- `OL-2` (Medium): two draw authorities disagree; the Night cover draw can exceed the filed package limit. See [findings-and-fixes.md](findings-and-fixes.md).
