# Stage 5 — Constants

**Works (source-verified).** `AUCTION_RESERVE_FRACTION = 0.85` is defined at `src/farmbench/tools/livestock/registry-livestock-depth.ts:70` and consumed at `:372-374`, where the reserve is `round(baseCentsPerHead × 0.85)`. `AUCTION_BASE_COMMISSION_BPS = 200` is defined at `src/farmbench/engine/livestock-processing.ts:39` and consumed by `auctionFeeSchedule` at `:343`; `auctionFeeSchedule` also applies a loyalty discount and premium-channel surcharge (`:344-346`). `AUCTION_YARDAGE_CENTS_PER_HEAD` is returned at `:349`. The runtime probe observed `commissionBps:200, yardageCentsPerHead:150`, matching the constants.

**Broken / missing (finding F-04, LOW).** `auctionSale` defaults commission with a literal: `const commissionBps = input.commissionBps ?? 200` (`livestock-processing.ts:482`) while the authority is `AUCTION_BASE_COMMISSION_BPS` (`:39`). The values currently agree, but the duplicate can drift silently.

**Fix.** Use `AUCTION_BASE_COMMISSION_BPS` as the default at `:482`.

Grounding: `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/design-decisions.md`.
