# 05 — Friction

**Stage question:** trace `spotSaleFrictionCents`; are fees deducted from
proceeds rather than merely displayed?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed` (`run/probe-anti-mint-loop.ts`, `--seed 1`)

## What works

`spotSaleFrictionCents` (`src/farmbench/engine/transaction-friction.ts:307`)
returns `{spreadCents, feeCents, slippageCents, totalCents}` using
`SPOT_SALE_FEE_BPS = 20` (`:283`) and `SPOT_SALE_SLIPPAGE_BPS = 5` (`:289`).
`spreadCents` is `bidAskSpreadCents(bid, ask) * quantity`; `sell_spot` passes
`bidUnitCents: effectivePrice, askUnitCents: effectivePrice` (the settled quote
on both sides), so the spread is `0` and the friction is a fee + slippage on
notional.

The deduction is a real ledger posting, not a display field:

1. `sellSpotLot` posts cash/revenue.
2. `recordBuyerSale` records standing.
3. `spotSaleFrictionCents` is computed (`markets-tool-sell-spot.ts:795`).
4. A ledger entry debits `marketing` and credits `cash` for
   `friction.totalCents` (`:805-825`), and `finance.cashCents` is recomputed from
   the ledger with `accountBalanceCents`.

Seed-1 numbers (`ENGINE_QUOTE_SALE`):

- `paidQuantity = 2483.125`, `effectivePrice = 460`,
  `revenueCents = 1,134,738`.
- `feeCents = 2,269`, `slippageCents = 571`, `spreadCents = 0`,
  `totalCents = 2,840`.
- `netRevenueCents = 1,131,898 = 1,134,738 − 2,840`.
- Observed `cashDelta = 1,131,898` — the fee really left cash.

The same helper is also applied on the product-sale path
(`src/farmbench/tools/registry/markets.ts:1555`) and on Night limit fills
(`src/farmbench/engine/market-system.ts:2031`), so there is one friction
authority.

## What is broken or worth noting

- Friction is charged *after* `recordBuyerSale`, so buyer standing grows on the
  gross revenue rather than net proceeds. This is consistent with
  `recordBuyerSale(state, destination, result.revenueCents)` and does not mint
  cash; it is a calibration note, not a defect.
- No caller argument can waive friction: `INPUT` keys are not read by
  `spotSaleFrictionCents`, and the call has no override parameter.

## Bottom line

Fees are genuinely deducted from cash, and the reconciliation is exact to the
cent on seed 1.

