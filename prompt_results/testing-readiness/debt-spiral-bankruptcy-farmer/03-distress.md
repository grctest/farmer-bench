# 03 — Distress charges

**Gate fires: YES. Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/finance.md#Credit and debt`, `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`: overdraft distress fees, interest on term versus emergency debt.

## Observed implementation

- `src/farmbench/engine/credit.ts:529-543` — `applyOverdraftDistress` only acts when `cashCents < 0` **and** `debtCents >= operatingLineCents` and `negativeCashDays >= OVERDRAFT_DISTRESS_DAYS`. It then posts a distress ledger fee (`:544+`) and the overdraft rating event, with a notice at `:590` quoting `OVERDRAFT_DISTRESS_FEE_CENTS` and "rating downgrade".
- `src/farmbench/engine/credit.ts:317-328` — `emergencyMicroLoanInterestCents(principal, periods)` returns `round(principal * EMERGENCY_MICRO_PERIOD_PCT * periods)`, with finite/non-negative validation.
- `src/farmbench/engine/finance.ts:324` — `accrueInterest`; `:232` `borrowOperatingLine`; `:370` `issueTermLoan`; `:278` `repayOperatingLine`; `:543` `serviceDueTermLoans`. `src/farmbench/engine/credit.ts:78-99` caps emergency draws so repeated micro-credit cannot compound without bound.

## Assessment

Distress charges require a sustained, line-maxed overdraft, so a transient negative balance does not trigger the rating event. Interest paths are separated by product type. No unguarded "free money" path found in source.
