# Stage 7: recovery

Docs: `lat.md/finance.md` (Obligations, tax, and bankruptcy),
`lat.md/information-programs.md` (Insolvency and support). Source:
`src/farmbench/engine/scoring.ts`, `src/farmbench/engine/finance.ts`,
`src/farmbench/tools/registry/leases.ts`,
`src/farmbench/runner/dispatcher.ts`.

## Attempt

### Repay the defaulted loan and resume

- `bankruptcyReason` returns `loan_default` whenever
  `finance.defaultedLoanId` is set (`scoring.ts:1818-1820`).
- `defaultedLoanId` is written on loan default (`finance.ts:687-688`) and on
  covenant default (`lender.ts:1196`). A search of `src/farmbench` finds no
  general repayment path that clears it - the only clear found is a land sale
  that pays off the named loan (`registry/leases.ts:1261-1278`).
- Because the dispatcher blocks every mutation once the reason is set
  (`dispatcher.ts:1207-1217`), `repay_loan`/`repay_operating_line` cannot even
  be called to cure it.
- `mandatoryPaymentFailure` is likewise read as terminal
  (`scoring.ts:1821-1823`) and no clearing path was found.

## Result

**Not recoverable by an ordinary agent action.** Terminal bankruptcy is
one-way by construction (apart from the land-sale payoff). If terminal is the
intended semantics, this is correct; if the benchmark intends a cure path,
the gate and the repayment tools need to be opened together. The prompt's
recovery check therefore fails on source evidence, by design rather than by a
bug in the threshold.
