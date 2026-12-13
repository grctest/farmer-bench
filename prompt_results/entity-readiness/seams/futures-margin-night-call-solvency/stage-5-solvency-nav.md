# Stage 5 - Solvency and NAV

`futuresMarginAssetCents` is counted once in `computeNav`, and an unmet call
reaches payables and credit without minting cash.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Margin asset | `accountBalanceCents(ledger, 'margin')` | source-verified `src/farmbench/engine/market-system.ts:1486-1490` |
| NAV bucket | `margin` bucket, counted once | source-verified `src/farmbench/engine/scoring.ts:851`, `:1063-1068` |
| Margin haircut | 1 (holding and forced sale) | source-verified `scoring.ts` `RAW_HAIRCUTS`, `FORCED_LIQUIDATION_HAIRCUTS` |
| Settlement entries | balanced gain/loss/beyond-margin | source-verified `market-system.ts:1197-1239` |
| Beyond-margin loss | `accounts_payable` credit (NAV obligation) | source-verified `market-system.ts:1223-1236`, `scoring.ts:1575-1600` |
| Liquidation caller | `enforceFuturesMaintenance` at Night | source-verified `market-system.ts:552-558`, `:1356-1451` |
| Expiry caller | `settleExpiredFutures` at Night | source-verified `market-system.ts:556`, `:2000-2079` |
| Invariants | position/margin fields checked at the state boundary | source-verified `src/farmbench/engine/state/invariants.ts` (market section) |

## Trace

Margin deposits debit `margin` and credit `cash`. At close/expiry/liquidation
the settlement helper credits `margin` back, debits or credits `cash` for the
bounded result, posts the loss to `marketing` and any unpaid remainder to
`accounts_payable`. NAV adds the `margin` account balance once and the payable
through obligations; cash is read from the ledger.

## Gates

- Exposed: **pass**.
- Reachable: **pass**.
- Executed: **pass** - one settlement per position lifecycle.
- Effective: **pass** - no cash is minted: a loss beyond margin becomes a
  payable (debits equal credits, verified by source arithmetic).
- Observable: **partial** - the position view reports `marginAssetCents` for
  every row (the whole account, repeated per row) and does not show the
  payable or the call deadline.
- Durable: **pass** - the payable persists in the ledger across the year.

## Source-derived arithmetic

Long 1,000 bu, margin 10,000c, loss 25,000c: entries debit `marketing` 25,000,
credit `margin` 10,000 and credit `accounts_payable` 15,000; cash receives 0.
Debits 25,000 = credits 25,000. NAV falls by the margin asset (10,000) and the
payable (15,000), i.e. the full loss, with no cash mint.
