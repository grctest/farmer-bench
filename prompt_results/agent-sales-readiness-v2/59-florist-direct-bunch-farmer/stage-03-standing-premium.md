# Stage 3 - Standing premium: does standing scale the realized bunch price?

## Probe

Command (not run in this source-only batch): seed 1, set the florist standing via real sales, then `sell_direct` a florist bunch at standing 70 vs 100 and diff the per-unit price. No observed delta is claimed.

## Source inspected

- `directPremiumPct(headline, standing) = headline * clamp(standing,0,100)/100` (`engine/direct-channels.ts:92-98`).
- `directSalePriceCents(base, headline, standing) = round(base * (1 + directPremiumPct/100))` (`:101-112`).
- Florist (non-livestock) sale: `market-channels.ts:1189-1195` calls `directSalePriceCents(basePrice, channelPremiumPct(channel.price_premium_pct), standing)`, where `standing = getBuyerStanding(state, channelId).score` (`:962-968`).
- `channelPremiumPct` clamps the catalog percent to 0..200 (`direct-channels.ts:213-215`).

## Assessment

Works on the flower path: the florist bunch price is engine-derived and standing-scaled, and the settled price is handed to `settledLotPriceCents` (comment at `market-channels.ts:1200-1206` says standing is applied once).

Cross-cutting inconsistency (F3, medium): the livestock-product branch (`market-channels.ts:1025-1035`) applies `channelPremiumPct` directly as a post-hoc `channelRevenue = baseRevenue * (1 + premiumPct/100)` and never calls `directPremiumPct`, so standing does not scale the realized premium for livestock products. Fix: use the same `directSalePriceCents`/`directPremiumPct` authority in both branches.

Runtime: not re-probed.
