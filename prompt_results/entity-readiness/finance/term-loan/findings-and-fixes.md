# Findings and fixes — term loan

All re-derived from commit `04d291f4c`.

## TERM-A — Medium [source-verified] — new term debt bypasses the `no_new_debt` covenant

- Where: `src/farmbench/tools/registry/finance-credit.ts#request_credit`, `src/farmbench/engine/finance.ts#issueTermLoan`, `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`; reader `src/farmbench/engine/lender.ts#covenantInputsFromState`.
- Why: only `borrow_operating_line` writes `new_debt_without_consent`/`lender_consent:new_debt`.
- Fix: one debt-recording helper used by every debt path; decide explicitly whether lender-approved term products count as consented.
- Positive regression: an unconsented term disbursement produces a `no_new_debt` breach at day 306.
- Negative regression: a consented draw records `lender_consent:new_debt` and no breach.

## TERM-B — High [source-verified] — permanent `new_debt_without_consent` marker

- Where: `src/farmbench/engine/credit.ts#withCovenantMarker`; no removal path.
- Why: repeated annual waiver fees/step-ups and eventual default even after payoff.
- Fix: year-scope the marker or clear on payoff/consent.
- Positive regression: year 1 is clean after the line is repaid.
- Negative regression: an outstanding unconsented draw still breaches.

## TERM-C — Medium [source-verified] — silent operating-line auto-draw to service a term loan

- Where: `src/farmbench/engine/finance.ts#serviceDueTermLoans` calls `borrowOperatingLine` with no notice and no covenant marker.
- Fix: emit a bounded auto-draw notice with loan id, drawn cents and line balance.
- Positive regression: a due loan with no cash produces the notice and the exact draw in the ledger.
- Negative regression: a loan covered by cash draws nothing.

## TERM-D — Low [source-verified] — `issueTermLoan` accepts a zero rate

- Where: `src/farmbench/engine/finance.ts#issueTermLoan` validates `annualInterestBps < 0` only.
- Fix: require a positive safe integer and add a unit regression.
- Positive regression: a normal persisted rate issues.
- Negative regression: rate 0 throws `RangeError`.

## Prompt-citation notes

- TL-01..TL-06 notes in the prompt are treated as historical; TL-06's `-refi-` guard and TL-04's horizon guard are present in current source and were re-verified, not re-reported.
