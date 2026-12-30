# Stage 4 — Standing interaction

**Status: works on `sell_direct`; dead/missing on the dedicated `settle_florist_demand` path.**

- Probe: `bun .../probes/probe-flower-grade-premium.ts 1` (and seed 2).
- Observed ledger deltas:
  - first `florist_a` 100 at standing 50 → 709 c/bunch, revenue 70900, **cash +64900**;
  - later `florist_a` at standing 53 → 712 c/bunch → **cash +32600** for 50.
  - `get_market_channels`: `headlinePremiumPct 18`, `effectivePremiumPct 9`,
    `buyerStanding 50` before any sale.
  - `settle_florist_demand` on a pure `florist_c` lot: 507 c/bunch (650×0.78) with **no
    standing or channel premium**; `sell_direct` on the same stored grade pays 553 at
    standing 50.
- Symbols inspected: `src/farmbench/engine/direct-channels.ts#directPremiumPct`,
  `#directSalePriceCents`, `#clampStanding`, `#directStandingDelta`;
  `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`, `#recordBuyerSale`,
  `#buyerStandingBlock`; `src/farmbench/engine/apiary-quality.ts#buyerStandingPriceMultiplier`
  (nearest standing-to-price owner, live in `bees.ts:2539` and used only by honey);
  `src/farmbench/tools/registry/market-channels.ts` (`sell_direct` around line 1293);
  `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (line 478).

## What works

`sell_direct` builds `channelPrice = directSalePriceCents(basePrice, headlinePremiumPct,
standing)`, which scales the 18% headline by `standing/100` (`directPremiumPct`). That
price is handed to `settledLotPriceCents` as `marketPriceCentsPerUnit`, so the florist
grade haircut (`qualityAdjustedPriceCents`) is applied after standing — both reach
cash. The standing delta is written to `counterpartyStanding[channelId]` and the sale is
recorded through `recordBuyerSale`; the next read reflects the new standing.

## Gaps

1. **Standing not read on the dedicated florist path.** `settleFloristDemand` uses
   `marketPriceForLot(market, {unit:'bunch'})` with **no standing, no 18% channel
   premium and no labour**, and never calls `recordBuyerSale`/`directStandingDelta`.
   Same stored `florist_c` lot → 507 c/bunch vs 553 c/bunch via `sell_direct`.
2. **No on-time bonus is reachable for direct bunch sales.** `directDeliveryOutcome`
   only awards `deliveredOnTime: true` when a `kind:'delivery'` scheduled booking exists
   for the channel; the only delivery-booking tools (`schedule_delivery`,
   `logistics.ts:1371`) are bushel-based elevator bookings. Every `sell_direct` bunch
   sale therefore computes `directStandingDelta(true, false) = -2` (probe: standing
   50 → nextStanding 48 on each sale). The documented "+2 on-time" cannot be earned.
3. **No pre-sale combined quote.** `get_market_channels` shows the standing-scaled
   premium and `get_quality_schedule` shows the haircut, but nothing exposes the combined
   grade×standing bunch price before settlement.
