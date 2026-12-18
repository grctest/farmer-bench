# Stage 6 — Cash balance

Do margin debits, P&L credits and liquidation post equal and opposite cash so NAV stays
balanced?

## What the docs promise

`lat.md/finance.md#Ledger`: every money movement is a balanced posting against the chart
of accounts; a posting that does not balance is rejected outright. `lat.md/events-markets.md`:
cash returns `max(0, margin + P&L)`, losses debit marketing, and any loss beyond posted
margin becomes an accounts-payable obligation, "so an adverse hedge cannot throw an
unbalanced-ledger error".

## The helper

`src/farmbench/engine/market-system.ts#futuresSettlementEntries(marginCents, pnlCents)`:

| Case | Debits | Credits |
|---|---|---|
| `pnl > 0` | cash `margin + pnl` | margin `margin`; other_income `pnl` |
| `pnl = 0`, margin > 0 | cash `margin` | margin `margin` |
| `pnl < 0`, `margin + pnl ≥ 0` | cash `margin + pnl`; marketing `−pnl` | margin `margin` |
| `pnl < 0`, `margin + pnl < 0` | marketing `−pnl` | margin `margin`; accounts_payable `−pnl − margin` |

Every row sums debits to credits, and `postLedgerEntry` enforces it
(`src/farmbench/engine/ledger.ts#postLedgerEntry`). `margin` is a real asset account
(`CHART_OF_ACCOUNTS`, `ledger.ts` line 66), so its balance is a NAV bucket
(`scoring.ts#rawNavSums`, line 819).

## Probe

Seed 1, long 100 bu, crash: at the liquidation Night the posting was

```
marketing debit 45,200  |  margin credit 4,016  |  accounts_payable credit 41,184
cash unchanged 9,995,979 | margin account 0     | AP 41,184
```

The ledger was balanced (`assertLedgerBalanced`), cash never went negative, and the
position was removed. Expiry and voluntary close use the same helper, so the posting
shape is identical. A committed
unit test (`tests/unit/engine/enh-futures-settlement-integrity.test.ts`) asserts
`margin account == Σ position.marginCents` around open and after liquidation; it was not
run here (operator constraint).

## What works

- All settlement paths (close, expiry, liquidation, roll) go through the one balanced
  helper; no path posts a one-sided entry.
- A loss beyond margin is carried as AP, not negative cash, so bankruptcy accounting
  stays intact.
- Margin is released exactly once per position; liquidation removes the position, so a
  replayed Night has nothing left to post (source-verified; the committed test asserts
  the replay case but was not run here).

## What is broken

1. **Exchange fees are asymmetric.** Open, close and roll call `postExchangeFee`; expiry
   settlement and forced liquidation do not. Probe: a same-day expiry returned exactly
   the posted margin (cash +4,000c, margin 4,000→0, no fee), while a voluntary close of
   the same size paid a fee. An agent can avoid the close fee by letting the position
   expire or be liquidated. (F18.)
2. **Id collisions suppress fees.** The fee once-key embeds the position id. In the seed-1
   probe, reopening after a close reused `FUT-0-1-002`, so the third open charged no fee
   (cash fell 1,876c = margin only). (F2.)
3. **One `margin` account serves futures and options.** `open_option` debits the same
   account (`advanced-systems.ts`, lines 1203–1218), so the NAV bucket labelled "Futures
   margin" (`scoring.ts` line 82) includes option margin. Not double counted, but the
   label and the audit bucket are broader than their name. (F19.)
4. **No invariant reconciles the account to positions.** The margin account could drift
   from `Σ position.marginCents` without any check; the committed test does this
   reconciliation manually but the engine's invariant hub does not. (F12.)
5. **NAV stays at par.** The balanced posting is correct, but the asset is marked at par
   before settlement, so NAV is not the position's equity (stage 4). (F3.)

## Fix

- Charge the exchange fee on expiry and liquidation too (or document that settlement is
  fee-free and make the tool description say so).
- Fix the position id sequence.
- Either split an `option_margin` account or rename the bucket and include both in the
  label.
- Add a margin-account invariant to `assertStateInvariants`.
- Value margin at equity (or add the unrealized bucket) in both NAV bases.
