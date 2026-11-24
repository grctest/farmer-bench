# Stage 6 — Year-end (v4)

**Works.** A full 365-day run advances 1460 ticks with invariants passing and a balanced ledger; `buildFinancialReport` supplies the measured income base used by `taxElectionState` (`engine/tax.ts:61-80`). A day-365 extension memo is recorded when income exceeds the threshold and no return is filed (`postYearEndTaxExtension`, `engine/tax.ts:347-389`).

**Still open (TAX-10).** `closePeriod` (`engine/ledger.ts:338`) and `trialBalanceCents` (`:260`) still have no callers; no balance-sheet/cash-flow tool is exposed (`buildBalanceSheetReport` is called only by `engine/farm-plan.ts:188`). The return is therefore not closed into the statements by a public action. **Fix:** call `closePeriod` at the day-365 sweep and add read tools. Source-verified, runtime not re-probed.
