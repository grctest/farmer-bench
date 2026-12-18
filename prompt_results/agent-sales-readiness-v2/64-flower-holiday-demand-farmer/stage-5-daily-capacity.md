# Stage 5 - Daily capacity: does `directCapacityRemaining` cap how many bunches can be sold into the peak close?

**Status: works on the `sell_direct` path; the `settle_florist_demand` path does not use it and applies a much smaller annual cap instead (F-05).**

## Probe

```sh
# from /workspace/farmer-bench
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/probes/probe-64-flower-holiday.ts
```

- Fixed seed: `'1'` primary; `'2'` direction check on the demand cap.
- Observed ledger delta: one florist sale of 100 bunches at a 650c close moved cash +59,000c (65,000c revenue - 6,000c packing labour) and removed 100 bunches. The capacity counter moved 0 → 100 of 2,400.
- Captured output: `probes/probe-64-flower-holiday.seed1.out`.

```
PROBE capacity { remaining_at_2300_of_2400: 100, remaining_at_2400_of_2400: 0 }
PROBE spike-capture { marketPriceCents: 650, directCode: "OK", directPriceCentsPerUnit: 650,
  directStanding: 50, directCashDelta: 59000, directRemainingCapacity: 2300,
  directCounterKey: "florist_direct:cut_flowers:bunch",
  directSales: { "florist_direct:cut_flowers:bunch": 100 },
  demandCode: "OK", demandRevenueCents: 32500 }
PROBE demand-cap { seed1_cut_flowers_year0: 249, seed1_sunflower_flowers_year0: 477,
  seed2_cut_flowers_year0: 211, seed1_cut_flowers_year1: 456 }
```

An earlier ad-hoc version of the same probe also showed the capacity refusal is live: a second same-day request for 2,300 bunches with only 200 bunches left was refused `INVALID_SALE` ("insufficient cut_flowers inventory") before capacity, so the inventory gate binds first; the capacity arithmetic itself is `directCapacityRemaining(2400, 2400) = 0` above.

## What works

- `directCapacityRemaining` (`src/farmbench/engine/direct-channels.ts#directCapacityRemaining`, lines 110-121) is a pure clamp `max(0, capacity - soldToday)` with explicit bounds.
- The live sale path enforces it before any cash moves: `sell_direct` (`src/farmbench/tools/registry/market-channels.ts`, lines 938-960) reads the same `directSalesCounterKey(channelId, crop, saleUnit)` bucket it later increments (line 1322-1325), and refuses `CAPACITY_EXCEEDED` with `remaining` when the request exceeds it.
- The readout shares the key: `get_market_channels` (`src/farmbench/tools/registry/quotes.ts#getMarketChannels`) computes `sold` from the same counter and publishes `remainingCapacity`.
- The unit is resolved once (`channelSaleUnit`): `florist_direct` is `bunch` (`src/farmbench/catalog/data/markets/markets.json` line 108), and a lot whose booked unit disagrees is refused with `UNIT_MISMATCH` before capacity is applied (market-channels.ts lines 630-645).
- At 2,400 bunches/day the channel cap is far above a realistic single-day harvest, so a spike cannot be captured beyond capacity.

## What is broken or missing

1. **The demand-settlement path bypasses capacity.** `settle_florist_demand` (`src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`, lines 470-671) never calls `directCapacityRemaining`; it uses `flowerDemandHeadroom` (annual 120-480 bunches, lines 430-468). Probe: 249 bunches for seed 1 in year 0. That is ~0.1% of the daily channel cap and is the real ceiling on the "florist demand" story.
2. **Two incompatible demand authorities.** `florist_direct` capacity is 2,400/day (`markets.json` line 107) while the demand settlement is 120-480/year (`FLORIST_DEMAND_MIN_BUNCHES` / `MAX`, flower-enterprise lines 38-39). Neither one reads the other.
3. **Different prices for the same bunch.** At a 300c close `sell_direct` paid 327c (standing 50 → 9% channel premium) while `settle_florist_demand` paid 300c (no premium, no standing, no labour). At 650c both paid 650c, but `sell_direct` also charged 6,000c labour. See F-05.

## Source symbols inspected

- `src/farmbench/engine/direct-channels.ts#directCapacityRemaining`, `#directSalesCounterKey`, `#channelSaleUnit`, `#directSalePriceCents`, `#directLabourCostCents`
- `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` (`sell_direct`)
- `src/farmbench/tools/registry/quotes.ts#getMarketChannels`
- `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`, `#floristDemandCapBunches`, `#FLORIST_DEMAND_MIN_BUNCHES`, `#FLORIST_DEMAND_MAX_BUNCHES`
- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` (`settle_florist_demand`)
- `src/farmbench/catalog/data/markets/markets.json` (`florist_direct`, `flower_cull`)

## Fix

- Give the florist demand one authority. Either settle demand through the `florist_direct` channel (so capacity, standing, premium, labour and unit all apply), or make `settle_florist_demand` call `directCapacityRemaining` with the same counter and apply the same channel premium/standing/labour.
- Reconcile the caps: an annual 120-480-bunch cap cannot be the "daily florist demand" the docs describe.
