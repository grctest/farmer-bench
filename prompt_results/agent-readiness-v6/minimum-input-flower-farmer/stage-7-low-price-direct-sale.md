# Stage 7 — Low-price direct sale

**Verdict: fully functional.** Direct and cull channels price by standing and catalog, reject caller prices, gate capacity/standing, and post cash once.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `sell_direct`, `sell_product`, `get_market_channels`, `get_market_standing` | source-verified |
| Reachable | pass | flower lot in `bunch`, channel capacity, buyer standing | source-verified |
| Executed | pass | `marketChannelsToolEntries` (`market-channels.ts:466`), `settledLotPriceCents` (`market-sale-paths.ts`) | source-verified |
| Effective | pass | `florist_direct` +18% headline scaled by standing, 2,400 bunches/day; `flower_cull` -60% for cull; `oil_crush` refuses bunches; caller price/grade ignored | source-verified |
| Observable | pass | `directPremiumPct`, `directCapacityRemaining`, `floristDemandCapBunches`, `flowerDemandHeadroom`, standing block | source-verified |
| Settled/durable | pass | cash or receivable posted once; inventory consumed once | source-verified |

## Trace

- Engine: `directPremiumPct`, `directSalePriceCents` (`direct-channels.ts:96`), `directCapacityRemaining` (110), `buyerStandingBlock` (`buyer-standing.ts`), `settledLotPriceCents` (`market-sale-paths.ts`), `floristDemandCapBunches` (`flower-enterprise.ts:430`).
- Persisted state: `soldToday`, standing, inventory.
- Observation: market channels and standing.
- Ledger/NAV: cash/receivable, inventory removal.
- Symbols: `FLORIST_DEMAND_MIN_BUNCHES`, `FLORIST_DEMAND_MAX_BUNCHES`.

## Notes

The low-price strategy is supported: cull and low-grade bunches can be sold through the cull channel or at a standing-scaled direct premium. The margin comparison against a high-input baseline cannot be made without a fixed-seed run.
