# Stage 12 - Profit and repeatability

Verdict: **Not established.** This is an economic measurement, and no fixed-seed run was performed.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Cost of credit has real components: spread over prime, waiver fee, guarantee fee, interest | `credit.ts#RATING_SPREAD_PCT:87-91`; `lender.ts:57,1279`; `finance/lending-night.ts:74-99` | source-verified |
| Value of credit: working capital can be drawn against the line | `finance.ts#borrowOperatingLine`; `lending-night.ts:92-99` covers negative cash | source-verified |
| A single seed or reference script would not establish profitability | prompt requirement; no run performed | historical |
| Rollover attempt is part of the loop | `lender.ts#rolloverOperatingLine` | source-verified |

## What would be needed

A fixed-seed, 365-day run under a declared ruleset that (a) files a complete package in the window, (b) draws and repays the line, (c) attempts a rollover, and (d) records fees, spread, waiver and guarantee costs against realized working-capital value. The repo's reference-profitability scripts do not prove this counterparty either way, and none was run.

## Notes

- Technical support and economic viability are separate: the loop is mostly supported, while the economics are unmeasured.
- Rational expectation from the constants: credit is priced at prime + 2.5/4/6 pts by rating, plus 1 pt for an incomplete package, plus 1 pt per breach, with a 200 bps guarantee discount at 150 bps fee. Whether that is cheaper than the marginal value of working capital is a run question.
