# Stage 1 - Orientation: can the agent see the seeded price path, the evening close and the holiday pulse days before selling?

**Status: works for the price path and close; the holiday-pulse days are not exposed as holiday days, and a held flower lot crashes the sales observation (F-01).**

## Probe

```sh
# from /workspace/farmer-bench
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/probes/probe-64-flower-holiday.ts
```

- Fixed seed: `'1'` (primary), `'2'` (direction check), literal in the probe.
- Observed ledger delta: none - this stage only reads. The observed state values are the market path and the observation result.
- Captured output: `probes/probe-64-flower-holiday.seed1.out`.

Observed (seed 1):

```
PROBE market-path { day1: 664, day45: 658, day93: 661, day204: 621, day250: 574,
                    maxDay: 28, maxPrice: 710, minDay: 255, minPrice: 559,
                    day45RankAmong365: 130, seed2: { day45: 661, day250: 572 } }
PROBE observation { id: "L-000-FLOWER", ok: false, code: "VALIDATION_ERROR",
  message: "NON_BUSHEL_LOT: cut_flowers is a bunch lot; bushel-only outlets cannot settle bunches" }
PROBE observation { id: "L-FLOWER-PROBE", ok: true, salesKeys: null }
```

## What works

- `get_market_prices` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`, entry at line 890) returns the whole persisted `MarketState`: `pricesCents`, `priceProfiles`, `lastClose`, `closeHistory`, `basePricesCents`, `spikeMultiplier` and `priceProvenance`. An agent can read the current evening close and the realized path before selling.
- `get_market_channels` (`src/farmbench/tools/registry/quotes.ts#getMarketChannels`) publishes the florist channel with `saleUnit: "bunch"`, the live `soldToday`, `remainingCapacity` and `enablingTool: "sell_direct"` from the same `directSalesCounterKey` bucket the sale increments.
- `get_flower_enterprise_budget` (`src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`, order 136.5) publishes the demand cap, settled bunches, headroom, cull share and the two enabling tools.

## What is broken or missing

1. **Holiday-pulse days are not observable as holiday days.** `MarketState.priceProfiles` carries only `preHarvestPeakDay` / `harvestPeakDay` (`src/farmbench/engine/markets.ts#MarketPriceProfile`). For `cut_flowers` those are 45 and 250 (`DEFAULT_PRICE_PROFILES`), which are April 14 and November 5 - outside the June-September cut window (days 93-204). Nothing labels a day as a holiday or a demand window. The only holiday text is a source comment at `markets.ts:435`.
2. **The sales observation cannot represent a held flower lot (F-01).** `buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, line 1248) maps every saleable lot through `spotQuoteForLot(state, lot.id)` (line 1315) with `allowOrnamental` defaulting to false, and `spotQuoteForLot` throws on a flower lot (`src/farmbench/engine/markets.ts#spotQuoteForLot` lines 856-861 via `market-sale-paths.ts#bushelOnlyLotBlock`). The call is reached unconditionally from `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation` line 4013 → `observe-views.ts` line 5338). With the flower lot id `L-FLOWER-PROBE` (outside the 4-lot `SALES_SLICE_LIMIT`) the lot is silently omitted and `sales` is pruned to `undefined`; with `L-000-FLOWER` the whole observation throws.
3. **Every saleable lot is advertised with `enablingTool: 'sell_spot'`** (`observe-views.ts` line 1363), even flower bunches whose only outlets are `sell_direct` and the florist demand settlement. That is a wrong enabling tool, not just a missing one.

## Source symbols inspected

- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, `#spotQuoteForLot` call site, `#SALES_SLICE_LIMIT`
- `src/farmbench/engine/markets.ts#spotQuoteForLot`, `#marketPriceUnit`, `#MarketPriceProfile`
- `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock`
- `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_market_prices`)
- `src/farmbench/tools/registry/quotes.ts#getMarketChannels`
- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` (`get_flower_enterprise_budget`)
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` / `#REJECTED_PRICE_ARG_KEYS`

## Fix

- In `buildSalesObservationSlices`, branch on `isFlowerLot(lot)`: resolve the outlet through `flowerCoolingGate` plus the florist channel (or `marketPriceForLot` with the `bunch` unit), set `enablingTool: 'sell_direct'`, and never call the bushel-only `spotQuoteForLot` for an ornamental lot. Add the flower row before the slice cap so it cannot be silently dropped.
- Publish an explicit holiday-demand calendar row (crop, window start/end day, demand multiplier, price multiplier) and surface it in `get_market_prices` / `get_flower_enterprise_budget`; see F-03.
