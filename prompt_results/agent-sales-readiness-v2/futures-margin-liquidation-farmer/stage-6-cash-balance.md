# Stage 6 — Cash balance — futures-margin-liquidation farmer

**Status: WORKS — balanced postings and a real NAV margin bucket.**

## What works
- `futuresSettlementEntries` (`engine/market-system.ts:918-960`) returns `cash debit = max(0, margin + P&L)`, `margin credit`, and either `other_income credit` (profit) or `marketing debit` + `accounts_payable credit` (loss beyond margin). Probes for both directions balance. (**source-verified** + **runtime-probed**)
- All posting sites resync `finance.cashCents` from `accountBalanceCents(ledger,'cash')` (`:1000-1012`, `:1498-1510`). (**source-verified**)
- `futuresMarginAssetCents` feeds `engine/scoring.ts#computeNav` as a par asset (`scoring.ts:591,623,675`), so margin is not lost from NAV. (**source-verified**)
- Design anchor: `lat.md/finance.md`, `lat.md/finance-night.md`. (**source-verified**)

## Broken / missing
- The prompt names `createFinanceSystem` as the receiver of margin/P&L entries; in current source `market-system.ts` posts directly to the ledger and there is no named finance-system pass. Ledger balance is preserved, but the architecture claim is not literal. (**source-verified**)

## Fix
- Document the ledger as the single posting authority (preferred), or add a thin named finance hook that forwards the entries without re-posting them.

## Evidence
- `engine/market-system.ts#futuresSettlementEntries`, `#enforceFuturesMaintenance`, `#settleExpiredFutures`; `engine/scoring.ts#computeNav` margin bucket; `engine/finance-system.ts#createFinanceSystem` (no market-entry pass, source-verified search).
