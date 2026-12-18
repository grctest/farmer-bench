# Stage 3 - Holiday pulse: does `seasonalMarketFactor` place a flower-specific holiday pulse into the quoted close?

**Status: advisory-only. The flower profile carries no holiday demand pulse; it carries the generic grain-shaped seasonal factor, whose peaks fall outside the cut-flower season. The prompt-64 counterfactual is a corn-price proxy.**

## Probe

```sh
# from /workspace/farmer-bench
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/probes/probe-64-flower-holiday.ts
```

- Fixed seed: `'1'` primary; `'2'` direction check.
- Observed ledger delta: none - price factor only. Observed state values below.
- Captured output: `probes/probe-64-flower-holiday.seed1.out`.

```
PROBE seasonal-factor {
  cutFlowersProfile: { basePriceCents: 650, preHarvestPeakDay: 45, harvestPeakDay: 250, unit: "bunch" },
  day45: 1.039994863446881,
  day93: 1.0226387526457048,
  day204: 0.9558739590723263,
  day250: 0.900071926666474,
}
PROBE market-path { day45: 658, day45RankAmong365: 130, maxDay: 28, maxPrice: 710 }
PROBE demand-cap { seed1_cut_flowers_year0: 249, seed1_cut_flowers_year1: 456,
  note: "signature has no day parameter: one draw per crop per year" }
```

## What works

- `seasonalMarketFactor` (`src/farmbench/engine/markets.ts#seasonalMarketFactor`, lines 541-565) is a real multiplier consumed by `stepMarketPrices` (lines 614, 630) and `futuresQuoteCents`. The flower quote does move with it.
- The profile exists for both flower ids (`DEFAULT_PRICE_PROFILES`, lines 437-448) with `unit: "bunch"`.

## What is broken or missing (F-03)

1. **There is no holiday-specific mechanic.** The factor is `1 + 0.04*preHarvestPulse - 0.10*harvestPulse`, with Gaussian widths 45 and 36 days (`markets.ts` lines 555-564; `PRE_HARVEST_PREMIUM`/`HARVEST_DISCOUNT` at 479-480). It is the same shape for corn, cattle and flowers. No code, catalog row or tool knows a holiday date; the only mention is the comment at `markets.ts:435` ("the pre-harvest peak carries the gift-holiday demand pulse").
2. **The flower peaks are out of season.** The crop year runs March-February (`src/farmbench/core/calendar.ts#runDayFromCalendarDate`). Day 45 is April 14 and day 250 is November 5, while `cut_flowers` cut windows are June 1-September 20 (days 93-204 in `src/farmbench/catalog/data/crops/cut_flowers.json`). Day 45 falls inside the April-May planting window, months before the first possible cut; the day-250 "harvest peak" is a 10% discount after the last cut. During the actual cut season the factor runs from +2.3% (day 93) to -4.4% (day 204).
3. **It is not observable as a spike.** Under seed 1, day 45 is 658c, ranking 130th of 365; the maximum is 710c on day 28. Seed 2 gives 661c on day 45. The seeded noise dominates the 4% target.
4. **Quantity does not respond.** `floristDemandCapBunches` (`src/farmbench/engine/flower-enterprise.ts#floristDemandCapBunches`, lines 430-445) draws once per crop per `yearIndex` with `uniform(seed, 'marketing', yearIndex, 'florist-demand:<crop>', 0)` - the third parameter is the day slot, but it is fed `yearIndex`, and there is no day or price parameter at all. Probe: 249 bunches (seed 1, year 0), 456 (year 1), 211 (seed 2). A holiday cannot raise demand.
5. **The prompt-64 evidence lane prices corn, not flowers.** `FLOWER_SALES_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts`, lines 1552-1610) builds `64-flower-holiday-demand-farmer` with `marketLens(...)`, and `marketLens` (lines 718-740) stocks a `corn` lot and reprices the `corn` market key at 650 vs 300. The `proxy` flag is honest, but the lane proves nothing about flowers, a pulse, capacity or perishability.
6. **No market report covers flowers.** `MARKET_REPORTS` (`src/farmbench/engine/market-rhythm.ts`, lines 21-36) lists only corn/soybean/wheat/cattle/hog, so the "opt-in notice cadence around a price move" never decorates a flower quote.

## Source symbols inspected

- `src/farmbench/engine/markets.ts#seasonalMarketFactor`, `#DEFAULT_PRICE_PROFILES`, `#PRE_HARVEST_PREMIUM` / `#HARVEST_DISCOUNT` (module constants), `#stepMarketPrices`
- `src/farmbench/engine/flower-enterprise.ts#floristDemandCapBunches`
- `src/farmbench/runner/lifecycle-drivers-environmental.ts#FLOWER_SALES_LENSES`, `#marketLens`, `#proxyLens`
- `src/farmbench/engine/market-rhythm.ts#MARKET_REPORTS`
- `src/farmbench/core/calendar.ts#runDayFromCalendarDate`
- `src/farmbench/catalog/data/crops/cut_flowers.json` (`cutting.windows`)

## Fix

- Add a catalog-backed holiday demand calendar (for example `catalog/data/markets/holiday-demand.json`): `{ cropId, windowStartDay, windowEndDay, priceMultiplier, demandMultiplier }`, validated and hashed with the bundle. Valentine's (day 351) and Mother's Day (day 71) are the canonical flower windows; if the cut windows stay June-September the pulse must be paired with a greenhouse/forced-bloom path or it is unreachable.
- Consume it in `floristDemandCapBunches` and in the seasonal target (`seasonalMarketFactor` or a wrapper), so price and quantity move together.
- Replace the corn proxy in `FLOWER_SALES_LENSES` with a flower lot sold through `florist_direct` with a flower cooler, and assert a positive NAV delta from the holiday window versus a flat window.
- If holidays are out of scope, delete the holiday comment and rename the lens to "generic seasonal pulse" so the evidence does not claim a mechanic that does not exist.
