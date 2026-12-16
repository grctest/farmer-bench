# Stage 7 — Florist sale

**Verdict: fully functional.** Florist and cull channels enforce unit, grade and capacity, with caller prices ignored and one-time inventory consumption.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `sell_direct`, `sell_product`, `get_market_channels`, `get_market_standing` | source-verified |
| Reachable | pass | saleable flower lot, channel capacity, standing | source-verified |
| Executed | pass | `marketChannelsToolEntries` (`market-channels.ts:466`), `settledLotPriceCents` (`market-sale-paths.ts`) | source-verified |
| Effective | pass | `florist_direct` takes florist_a/b/c bunches with an 18% premium, 2,400 bunches/day, morning slot, 2 labour min/bunch; `flower_cull` pays -60% for cull only, 900/day; `oil_crush` refuses bunches because it is limited to `sunflower` in pounds | source-verified |
| Observable | pass | channel list, demand cap, standing block | source-verified |
| Settled/durable | pass | cash or receivable posted once; inventory consumed once; caller price/grade aliases echoed as ignored (`saleConditionProvenance` discloses cooler setpoints) | source-verified |

## Trace

- Engine: `sellSpotLot` (`markets.ts`), `settledLotPriceCents` (`market-sale-paths.ts`), `directCapacityRemaining` (`direct-channels.ts:110`), `directSalePriceCents` (96), `buyerStandingBlock` (`buyer-standing.ts`), `traceabilityComplete` (`food-safety.ts`), `floristDemandCapBunches` (`flower-enterprise.ts:430`).
- Channels: `florist_direct`, `flower_cull` (`markets.json:101+`).
- Persisted state: `soldToday` capacity, standing, inventory lots.
- Observation: florist demand headroom (`flowerDemandHeadroom`, 447).
- Ledger/NAV: cash/receivable, inventory value removed.
- Symbols: `FLORIST_DEMAND_MIN_BUNCHES` = 120, `FLORIST_DEMAND_MAX_BUNCHES` = 480.

## Notes

The unit gate is the important one: a bunch lot cannot enter a bushel elevator, futures, drying or insurance path, and an oilseed sunflower lot (pounds) cannot enter the bunch channel. Buyer standing and capacity both gate the direct sale.
