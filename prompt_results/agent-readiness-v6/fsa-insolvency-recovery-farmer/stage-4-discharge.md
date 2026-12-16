# Stage 4 - Discharge

Verdict: **Fully functional**.

Goal: `debtDischarge` clears eligible debt once and the ledger balances.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Engine | `debtDischarge` (`src/farmbench/engine/fsa.ts:227`) - qualifying debt discharged, remaining never negative | source-verified |
| Consumer | `insolvencyRecovery` (`:257`) composes discharge with liquidation. | source-verified |
| Ledger | `terminalSettlementPayout` builds balanced entries; a `postLedgerEntry` posting is rejected unless debits equal credits | source-verified |
| Invariant | ledger balances and cash equals `finance.cashCents` after any posting | source-verified |
| Once | the season stamp plus manifest once-key mean a second posting cannot collect again | source-verified |

## Gate Results

All applicable gates pass: discharge is a pure derivation and any posting is balanced and once.

No findings at this stage.
