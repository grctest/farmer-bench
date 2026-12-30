# 10 — Settlement, ledger and NAV

Verdict: **Fully functional**. Premium and indemnity post once through the single ledger authority, cash is re-read from the ledger immediately, and both flow into `scoreFarmRun`/NAV at the same tick. Claim state persists across `runTick` and the year boundary without double payment (`settledYear`/`premiumBilledYearIndex`). The one caveat is the year-2 invariant failure on a *new* claim after a paid year-1 settlement (C-1), which is a durability defect rather than an accounting one.

## Evidence matrix

| Check | Symbol / file | Result | Evidence |
|---|---|---|---|
| Single ledger authority | `postLedgerEntry` (`ledger.ts:150`) | balanced posting, onceKey support | source-verified |
| Premium posting | `insuranceBillingNight` (`insurance-night.ts:62`) via `applyEffects` post | debit `insurance`, credit `cash`; sets `premiumBilledYearIndex` | source-verified |
| Indemnity posting | `insuranceSettlementNight` (`:180`) via `applyEffects` post | debit `cash`, credit `other_income`; sets `settledYear`/`settledCents` | source-verified |
| Cash re-read from ledger | `applyEffects` (`effects.ts:128`) sets `finance.cashCents = accountBalanceCents(ledger,'cash')` | same tick | source-verified |
| Prevented planting posting | `settleDuePreventedPlanting` `postLedgerEntry` with onceKey `INSURANCE-PP:` | cash/other_income | source-verified |
| Non-crop posting | `claim_non_crop_loss` `postLedgerEntry` + `accountBalanceCents` | cash/other_income | source-verified |
| Non-crop premium posting | `settleDueNonCropPremiums` `postLedgerEntry` | insurance/cash | source-verified |
| No receivables from insurance | all payouts post straight to cash; no `receivable` write in the insurance paths | `scoreFarmRun` has nothing insurance-specific to add | source-verified |
| NAV reflects cash/expense | NAV sums ledger-derived cash and equity; `scoreFarmRun` (`scoring.ts:1408`) reads `computeNav` | same tick | source-verified |
| No double premium | `premiumBilledYearIndex === clock.yearIndex` guard | one billing per year | source-verified |
| No double indemnity | `settledYear === clock.yearIndex` guard (`insurance-night.ts:196`) | one settlement per policy-year | source-verified |
| Duplicate crop policies cannot pay twice | `settledCropYears` set (`:200+`) | second policy consumed with `INSURANCE_CROP_YEAR_ONCE` | source-verified |
| PP duplicate cannot pay twice | `pp_paid:` marker + `paidClaimKeys` | drops duplicate with notice | source-verified |
| Claim state survives `runTick` | `runTick` (`tick.ts:83`) preserves `state.insurance`; invariants pass | yes | source-verified |
| Claim state survives year boundary | `advancePhase` only mutates clock; policy fields remain; invariants allow past-year values | yes | source-verified |
| Year-2 new claim state | after a paid settlement, a year-2 claim sets `claimYearIndex=1` while `settledYear=0`/`settledCents>0` | violates `assertInsuranceState` (C-1) | source-verified + handler-level corroboration |
| Scoring includes relevant assets/liabilities | no policy asset/liability bucket exists; premium is an expense, indemnity is income | consistent | source-verified |

## Trace

- **Tool/action & schema.** No settlement tool; settlement is Night-driven.
- **Handler → engine.** `insuranceSettlementNight` computes `indemnityCentsFromPolicy`, applies coverage-void, readiness, recovery-cap and fraud gates, then posts.
- **Scheduler/Night.** Order: `insuranceBillingNight` then `insuranceSettlementNight` in `createFinanceSystem`; `settleDuePreventedPlanting` and `settleDueNonCropPremiums` inside `settlementSweepsNight` (`lending-night.ts:160`).
- **Observation/alert.** `get_insurance_status` returns `settledCents`/`settledYear` on the policy and `totalPremiumCents`; `get_nav_breakdown` / observation cash reflect the postings.
- **Ledger/NAV.** `postLedgerEntry` is the only write; `finance.cashCents` is derived; NAV reads the same ledger and cash.
- **Invariants.** `assertLedgerBalanced` and `assertInsuranceState` run after every accepted tool call and every validated tick.

## Notes and gaps

- The accounting itself is sound and single-posted. The year-2 invariant failure (C-1) means the *next* claim is rejected before it can reach settlement, not that it double-pays.
- The PP settlement recompute path is bypassed for hyphenated policy ids (M-3), but the scheduled amount was computed from the same policy at filing, so no double pay results.
- The recovery-cap block (L-5) consumes the policy settlement with `settledCents=0` and no denial record; the agent sees `INSURANCE_CLAIM_BLOCKED` but cannot appeal it.
