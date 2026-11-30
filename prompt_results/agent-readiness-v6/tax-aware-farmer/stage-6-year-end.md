# Stage 6 — Year-end — tax-aware farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Evidence class |
|---|---|---|---|
| `get_financial_report`, `close_period`, `get_balance_sheet`, `get_cash_flow_statement` | `tools/registry/finance-tax.ts:308,366,385`; `tools/registry/finance.ts` | `engine/ledger.ts#closePeriod/#trialBalanceCents/#profitAndLossCents/#balanceSheetCents/#cashFlowCents`, `engine/financial-report.ts#buildFinancialReport/#buildBalanceSheetReport/#buildCashFlowReport` | source-verified |

## Complete trace

The public report is backed by real period-close and statement helpers, and the day-365 finance order is preserved. The prior TAX-03 "statement helpers have no live caller" gap is **FIXED**. No stage-6 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`, `src/farmbench/engine/tax.ts#recordedTaxElectionAssetClass`. Historical stage analysis above is retained; no runtime probe was run.
