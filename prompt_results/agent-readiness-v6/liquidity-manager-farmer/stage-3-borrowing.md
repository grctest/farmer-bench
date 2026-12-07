# Stage 3 — Borrowing

`borrow_operating_line`, `request_credit` (term products),
`request_emergency_micro` within its cap (all `M/A/E`).

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `src/farmbench/tools/registry/finance.ts:335` (`borrow_operating_line`); `finance-credit.ts` (`request_credit`); micro at `finance.ts` |
| Reachable | Pass | source-verified | needs cash-adjacent prerequisites: collateral headroom, rating, filed docs |
| Executed | Pass | source-verified | `borrowOperatingLine` `src/farmbench/engine/finance.ts:273-311`; `issueTermLoan` `:413-`; `creditDecision` `src/farmbench/engine/credit.ts` |
| Effective | Pass | source-verified | amount bounded by `operatingLineCents + pledgedCollateralHeadroomCents` (`finance.ts:281-289`) |
| Observable | Pass | source-verified | `get_credit_status`; denial reasons `commercialDenialReason` `src/farmbench/engine/calibrated-finance.ts` |
| Settled/durable | Pass | source-verified | balanced `cash`/`operating_loan` entries; `syncDebt` `finance.ts:314-316` |
| Repeatable | Pass | source-verified | headroom shrinks with debt |

## Trace

- Caller overrides: `get_credit_status` now gates rating/product/amount behind
  `whatIf` and echoes them in `ignoredArgs` otherwise
  (`src/farmbench/tools/registry/finance.ts:1134-1165`) — V34-01 resolved.
- Underwriting: `creditProductAvailable`, `creditRateBps`,
  `EMERGENCY_MICRO_LOAN_CAP_CENTS` `src/farmbench/engine/credit.ts`;
  `CALIBRATED_LENDERS` `src/farmbench/engine/calibrated-finance.ts`.
- Processing lag / scheduled disbursement: `creditProcessingLagDays`,
  `creditSettlementDay` (`finance.ts:1188-1198`).
- Night: `settlementSweepsNight` `src/farmbench/engine/finance/lending-night.ts`.
- Persisted state: `finance.debtCents`, term loans, scheduled items.
- Ledger/NAV: liability included in `computeNav`.
- Source symbols: `src/farmbench/engine/finance.ts#borrowOperatingLine`,
  `src/farmbench/engine/credit.ts#creditDecision`.

Stage verdict: **fully functional** (source-verified).
