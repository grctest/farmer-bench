# Stage 6 — Cash balance

The agent needs margin debits, P&L credits and liquidation to post equal and opposite cash so the book stays balanced and NAV reflects the result. At the ledger layer this holds in all three P&L regimes and `accounts_payable` reaches NAV as an obligation. At the NAV layer there is a real gap: the `margin` asset has no bucket in `computeNav`, so an open hedge temporarily depresses NAV by the full initial margin; futures also never touch buyer standing or receivables.

## What works

- **Ledger integrity:** `CHART_OF_ACCOUNTS` defines `margin` as an asset and `accounts_payable` as a liability (`src/farmbench/engine/ledger.ts:57,66`); `postLedgerEntry` validates balanced, positive, safe-integer postings (`:127,373-391`), and `assertLedgerBalanced` guards the whole ledger (`:204`). [[lat.md/finance#Ledger]]
- **Balanced settlement in every regime** (`futuresSettlementEntries`, `market-system.ts:709-751`): with `cashBack = max(0, margin + pnl)`:
  - profit (`pnl>0`): debit `cash` (margin+pnl), credit `margin` (margin), credit `other_income` (pnl);
  - partial loss (`|pnl|≤margin`): debit `cash` (margin−|pnl|) and `marketing` (|pnl|), credit `margin` (margin);
  - loss beyond margin: debit `marketing` (|pnl|), credit `margin` (margin) and `accounts_payable` (|pnl|−margin), with no cash debit. Debits equal credits in all three cases. [[lat.md/finance#Ledger]]
- **Cash resync:** open/close/liquidation all set `finance.cashCents = accountBalanceCents(ledger,'cash')` (`registry/markets.ts:1276,1338`; `market-system.ts:786-790`).
- **Liability reaches NAV:** `accounts_payable` is included by `outstandingObligationsCents` (`src/farmbench/engine/scoring.ts:597,602`), which feeds `computeNav` (`:322`); a catastrophic loss beyond margin is therefore counted. Marketing losses and other-income gains feed `profitAndLossCents` (`ledger.ts:238-250`).

## What is broken or missing for an AI agent

- **NAV omits the margin asset.** `computeNav`'s cash bucket is `state.finance.cashCents` (`scoring.ts:220`), and `navAssetTotalCents`/the bucket list (`:482-500`) contain no `margin` entry. Opening a hedge moves cash into the margin asset and immediately **reduces NAV by the margin amount**; it only recovers when the position closes. The final P&L nets out correctly (margin returns plus pnl), but mid-season NAV is understated and disagrees with `balanceSheetCents`, which does count margin as an asset. [[lat.md/scoring#NAV and outcomes]]
- **No receivables or buyer-standing effect.** Futures settlement touches only cash, margin, marketing, other_income and accounts_payable; there is no call into `reputation.ts` and no receivable posting, so the persona's expectation that a hedge can change "receivables, NAV or buyer standing" is only met through cash/NAV — buyer standing never moves. [[lat.md/marketing-channels#Forward contracts and collections]]
- No daily MTM cash flow means the agent's cash balance does not track the hedge's mark until it is closed (Stage 4).

## How to fix

- Add a `margin` asset bucket to `NavBreakdown`/`assembleNav` (`scoring.ts:220-300,482-500`), add it to `navAssetTotalCents`, and cover it with `assertNavBreakdownReconciles` so an open hedge is NAV-neutral apart from realized P&L.
- Document explicitly that futures do not affect buyer reputation/receivables, or add a state-derived standing adjustment for margin default if that is intended by [[lat.md/compliance-trade]].
- Once nightly MTM exists (Stage 4), reconcile realized vs unrealized P&L so cash and NAV cannot double-count.

## Evidence

Source-verified: `ledger.ts:57,66,127,204,238-250,373-391`; `market-system.ts:709-751,786-790`; `registry/markets.ts:1276,1338`; `scoring.ts:220,322,482-500,597,602`. No runtime probe (EIO), see folder README.
