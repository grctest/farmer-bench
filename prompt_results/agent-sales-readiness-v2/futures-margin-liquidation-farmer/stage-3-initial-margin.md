# Stage 3 — Initial margin — futures-margin-liquidation farmer

**Status: WORKS — 8% is debited on open.**

## What works
- `buy_futures` computes `notional = quantityBu × entryPrice`, `marginCents = max(1, round(notional × FUTURES_INITIAL_MARGIN_RATE))`, refuses when cash is short, and posts a balanced ledger entry (`margin` debit / `cash` credit) with cash resync (`tools/registry/markets.ts:898-963`). (**source-verified**)
- The position stores the same `marginCents` that settlement later releases. (**source-verified**)
- Design anchor: `lat.md/events-markets.md#Contracts and futures` (initial margin 8%). (**source-verified**)

## Broken / missing
- No functional gap. Caller-supplied price keys are not read; `buy_futures` derives entry from the engine term structure (stage 7). (**source-verified**)

## Fix
- None required; preserve when fixing the mark-consistency defect (F-01).

## Evidence
- `tools/registry/markets.ts#buy_futures` → `engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE`, `engine/ledger.ts#postLedgerEntry`.
