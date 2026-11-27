# Findings and fixes — `term loan`

## TL-01 — Medium — caller-forged filing flags in `get_credit_status`

- **Finding:** `src/farmbench/tools/registry/finance.ts:992-999` accepts `cashFlowProjectionFiled`, `farmPlanFiled`, `newStorage`, `promotionalRateOffered`, `downPaymentPct` from args regardless of `whatIf`, while rating/product/amount are gated (`:972-988`). Settlement derives them from state (`finance-credit.ts:196-218`), so the observation can be materially misleading.
- **Fix:** move those keys inside the `whatIf` branch and add to `ignoredArgs` otherwise (`finance.ts:965-988`).
- **Positive regression:** recorded filings yield recorded decision; **negative:** forged flags ignored.

## TL-02 — Medium — reputation terms multiplier not wired to term pricing

- **Finding:** `reputation.ts#reputationTermsMultiplier` (`:112-114`) has no caller in `credit.ts#creditRateBps` (`:677-686`) or `finance/lending-night.ts#interestAccrualNight` (`:78-84`). Defaults are remembered via `applyCreditRatingEvent`/`recordLoanDefaultConsequences` (`credit.ts:461-500`) but do not widen the rate.
- **Fix:** apply `getReputationScore(state, LENDER_REPUTATION_KEY)` through `reputationTermsMultiplier` in term pricing, or document buyer-side-only scope.
- **Positive regression:** default raises next term rate; **negative:** neutral score keeps published spread.

## TL-03 — Medium — fractional amounts on shared finance surface misclassified

- **Finding:** `finance.ts#borrowOperatingLine:237` accepts any positive `amountCents`; `validateEntries` (`ledger.ts:411-415`) requires safe integers, so the resulting `TypeError` is classified `HARNESS_ERROR`. `request_credit` itself validates integers (`finance-credit.ts:166-175`), so this is the shared finance surface (also OL-03).
- **Fix:** validate safe integer at tool and engine boundaries with `ToolInputError`.
- **Positive regression:** integer amount posts one balanced pair; **negative:** fractional amount returns `VALIDATION_ERROR`.

## TL-04 — Medium — disbursement can land beyond the scored year

- **Finding:** `finance-credit.ts:379-382` schedules at `day + lagDays` (up to 60, `credit.ts:162-175`) with no horizon guard. A guarantee fee can be charged now for cash that never arrives inside 365 days.
- **Fix:** add a horizon check returning a specific code with `disbursementDay`/`enablingTool`.
- **Positive regression:** early request disburses in-year; **negative:** late request refused with no fee.

## TL-05 — Medium — entity economics not evidenced

- **Finding:** no seed-1 term-loan driver or published interest figure; `README.md:3-5` limits the scripted artifact to reproducibility evidence.
- **Fix:** add driver/lens in `runner/lifecycle-drivers.ts` / `runner/scenario-library.ts` publishing recomputed cost and two-year continuity.
- **Positive regression:** recomputed cost matches ledger; **negative:** caller rate cannot alter it.

## TL-06 — Low — refinance bypasses duplicate guard and capitalizes fee without cash leg

- **Finding:** `tools/registry/finance.ts#refinance_loan:458-489` builds `replacementId = loan.id + '-refi'` and mutates `finance.termLoans` directly instead of calling `issueTermLoan` (which validates and checks duplicate ids at `finance.ts:374-392`); the 1% fee is capitalized into the new balance with no cash posting. The behavior is documented in the tool description, so no mint occurs, but a refinanced loan can be refinanced again with compounding capitalized fees.
- **Fix:** route through a shared validated loan-replacement helper keyed by a persisted sequence; disclose cumulative capitalized fees.
- **Positive regression:** one refinance replaces exactly one loan with a unique id and published fee; **negative:** repeat refinance cannot reuse an id or hide cumulative fees.

## Verified present (no finding)

`issueTermLoan` terms validation and balanced posting (`finance.ts:370-421`), `creditDecision` underwriting (`credit.ts:215-273`), nightly accrual/service/rollover (`finance/lending-night.ts:64-189`), covenant constants/lien gate (`lender.ts:22-34,66-88,661-691,795+`), default memory (`credit.ts:490-500`), ledger/invariant/scoring guards.
