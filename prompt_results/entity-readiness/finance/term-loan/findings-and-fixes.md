# Findings and fixes — `term loan`
Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead or materially misleading; Medium = partial mechanic/hidden state/material friction; Low = localized schema/doc drift.
## Open findings
### TL-01 — Medium — Caller-forged filing flags in `get_credit_status`

- **Finding:** `tools/registry/finance.ts:991-998` accepts the five filing/rate flags from args outside `whatIf`, while rating/product/amount are gated; settlement derives them from state. Materially misleading observation. **source-verified.**
- **Fix (exact symbols):** Move those keys inside the `whatIf` branch and add to `ignoredArgs` otherwise (`finance.ts:965-988`).
- **Positive regression:** Recorded filings yield the recorded decision.
- **Negative regression:** Forged flags are ignored and echoed.
### TL-02 — Medium — Reputation terms multiplier not wired to term pricing

- **Finding:** `reputation.ts#reputationTermsMultiplier:112-114` has no caller in `credit.ts#creditRateBps:677-686` or `finance/lending-night.ts#interestAccrualNight:78-84`. Defaults are remembered via `applyCreditRatingEvent`/`recordLoanDefaultConsequences` but do not widen the term rate. **source-verified.**
- **Fix (exact symbols):** Apply `getReputationScore(state, LENDER_REPUTATION_KEY)` through `reputationTermsMultiplier` in term pricing, or document buyer-side-only scope.
- **Positive regression:** A default raises the next term rate.
- **Negative regression:** Neutral score keeps the published spread.
### TL-03 — Medium — Fractional amounts on shared finance surface misclassified

- **Finding:** `finance.ts#borrowOperatingLine:237` accepts any positive `amountCents`; `validateEntries` (`ledger.ts:411-415`) requires safe integers, so the `TypeError` is classified `HARNESS_ERROR`. `request_credit` itself validates integers (`finance-credit.ts:167`), so this is the shared finance surface (also OL-03). **source-verified.**
- **Fix (exact symbols):** Validate safe integer at tool and engine boundaries with `ToolInputError`.
- **Positive regression:** An integer amount posts one balanced pair.
- **Negative regression:** A fractional amount returns `VALIDATION_ERROR`.
### TL-04 — Medium — Disbursement can land beyond the scored year

- **Finding:** `tools/registry/finance-credit.ts:379-382` schedules at `day + lagDays` (up to 60) with no horizon guard. A guarantee fee can be charged now for cash that never arrives inside 365 days. **source-verified.**
- **Fix (exact symbols):** Add a horizon check returning a specific code with `disbursementDay`/`enablingTool`.
- **Positive regression:** An early request disburses in-year.
- **Negative regression:** A late request is refused with no fee.
### TL-05 — Medium — Entity economics not evidenced

- **Finding:** No seed-1 term-loan driver or published interest figure; `README.md:3-5` limits the scripted artifact to reproducibility evidence. **source-verified / committed-artifact.**
- **Fix (exact symbols):** Add driver/lens in `runner/lifecycle-drivers.ts` / `runner/scenario-library.ts` publishing recomputed cost and two-year continuity.
- **Positive regression:** Recomputed cost matches the ledger.
- **Negative regression:** A caller rate cannot alter it.
### TL-06 — Low — Refinance bypasses duplicate guard and capitalizes fee without cash leg

- **Finding:** `tools/registry/finance.ts#refinance_loan:458-489` builds `replacementId = loan.id + "-refi"` and mutates `finance.termLoans` directly instead of calling `issueTermLoan` (which validates and checks duplicate ids at `finance.ts:374-392`); the 1% fee is capitalized with no cash posting. Documented in the tool description, so no mint occurs, but a refinanced loan can be refinanced again with compounding capitalized fees. **source-verified.**
- **Fix (exact symbols):** Route through a shared validated loan-replacement helper keyed by a persisted sequence; disclose cumulative capitalized fees.
- **Positive regression:** One refinance replaces exactly one loan with a unique id and published fee.
- **Negative regression:** Repeat refinance cannot reuse an id or hide cumulative fees.

## Now-fixed / resolved items (verified against current source)

No stale finding in this pack was verified as fixed in current source: TL-01 through TL-06 remain open (see findings-and-fixes.md).

## Verified present (no finding)

`issueTermLoan` terms validation and balanced posting (`finance.ts:370-421`), `creditDecision` underwriting (`credit.ts:215-273`), nightly accrual/service/rollover (`finance/lending-night.ts:64-189`), covenant constants and lien gate (`lender.ts:22-34,66-88,661-691,795+`), default memory (`credit.ts:490-500`), ledger/invariant/scoring guards — all **source-verified**.
