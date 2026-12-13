# Stage 4 - Labour

Is `directLabourCostCents` deducted as a real cost of packing and delivery?

## What works

- `directLabourCostCents(minutesPerUnit, quantity, hourlyCents)` is a validated
  pure helper (`src/farmbench/engine/direct-channels.ts:129-144`) at
  `DIRECT_LABOUR_CENTS_PER_HOUR = 1800` (`direct-channels.ts:12`).
- Both direct branches call it before settlement and refuse with
  `INSUFFICIENT_FUNDS` when cash cannot cover it
  (`src/farmbench/tools/registry/market-channels.ts:977-989` livestock,
  `1244-1256` crop).
- After settlement the cost is posted as a real ledger entry
  `debit labor / credit cash` and `finance.cashCents` is re-derived from the
  ledger (`market-channels.ts:1062-1088` livestock, `1279-1305` crop). The
  success payload reports `labourCents` and `revenueCents` net of labour
  (`market-channels.ts:1133-1136`).
- Labour only binds when the channel declares
  `labour_minutes_per_unit`; `direct_csa` 1.5, `florist_direct` 2, `oil_crush`
  0.02, `food_hub` 0.25 (`markets.json:93,110,143,170`).

## What is broken or missing

- **The cost is not priced anywhere before the sale.** No read tool returns
  `labourCents` for a proposed sale; `get_market_channels` echoes only
  `labour_minutes_per_unit` (`quotes.ts:344`). An agent cannot compare channels
  on net premium without doing the arithmetic itself.
- **`direct_local` charges no labour** (`markets.json:64-74` has no
  `labour_minutes_per_unit`), so the no-premium channel is also
  labour-free - a plausible but undisclosed asymmetry.
- **Labour is not capacity-aware.** The cost is computed from the requested
  quantity, not from actually packed units, so a partial fill or a lot-driven
  sale (`sellSpotLot` may pay fewer units through scale shrink) still charges
  for the full quantity. The crop path calls
  `directLabourCostCents(labourMinutes, quantity)` at
  `market-channels.ts:1245` before `sellSpotLot` and never reconciles against
  `sale.paidQuantity` (`markets.ts:940-1000` returns `paidQuantity`).
- **No labour capacity/crew gate.** Packing labour is pure cash; it consumes no
  crew hours and cannot fail for lack of workers, unlike field work orders.

## How to fix

1. Publish `labourCents` and `netPremiumPct` in `get_market_channels` for a
   reference quantity, or add `quote_direct_sale`.
2. Reconcile labour after settlement:
   `labourCents = directLabourCostCents(minutes, sale.paidQuantity)` and post
   the difference, instead of charging the pre-sale `quantity`.
3. If packing is meant to consume crew time, route it through the labour
   scheduler or document explicitly that it is cash-only.
