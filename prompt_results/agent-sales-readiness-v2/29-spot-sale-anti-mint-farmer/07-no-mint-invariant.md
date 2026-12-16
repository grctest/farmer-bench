# Stage 7 — No-mint invariant

Question: compare cash, receivables, inventory and NAV; is there any transition where cash appears
without a matching asset leaving?

## What works

- **source-verified** `sellSpotLot` consumes the lot (`consumeInventoryQuantity(farm.inventory,
  lotId, quantity)`, `markets.ts:1050`) and posts a balanced entry: proceeds account debit
  (`cash` or `receivables`) equal to `revenueCents`, optional `storage` debit for drying, and a
  `crop_sales` credit for `grossRevenueCents` (`markets.ts:1052-1085`). `postLedgerEntry` rejects an
  unbalanced entry (`lat.md/finance.md#Ledger`).
- **source-verified** Cash is set from `farm.finance.cashCents + revenueCents` and then the ledger is
  the authority on later reads; there is no path that raises cash without the matching ledger debit.
- **source-verified** Friction posts its own balanced `marketing`/`cash` entry, so it only removes cash.
- **source-verified** The livestock product path removes animals/lot value before posting, and a caller price is refused.
- **source-verified** The drying path can make `revenueCents` negative only when `settlementAccount` is
  cash? No: `revenueCents = gross - dryingFee` and for receivables a negative is refused
  (`markets.ts:1046-1048`); for cash a negative revenue would *credit* cash, which is a charge, not a
  mint.

## What is broken

Nothing found in the audited paths. The residual is the pre-existing `counterpartySalePriceCents`
duplication (stage 4), which does not mint because the live path applies the multiplier once.
