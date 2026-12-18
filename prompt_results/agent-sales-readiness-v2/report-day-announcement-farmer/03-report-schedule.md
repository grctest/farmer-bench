# Stage 3 - Report schedule: does `MARKET_REPORTS` define exactly four fixed report days with bounded bands?

**Verdict: WORKS as a schedule; one of the four reports has no settlement consumer (day 210).**

## What the docs promise

`lat.md/events-markets.md` §Market report rhythm: four published reports - planting intentions (day 90, 90 bps), crop progress (day 190, 120 bps), supply/demand (day 250, 180 bps) and livestock-on-feed (day 210, 140 bps) - with `reportStepBps` drawing a symmetric step within the band.

## What the code does

`src/farmbench/engine/market-rhythm.ts#MARKET_REPORTS` is a four-element `as const` array:

| id | day | crops | bandBps |
|---|---|---|---|
| planting_intentions | 90 | corn, soybean | 90 |
| crop_progress | 190 | corn, soybean | 120 |
| supply_demand | 250 | corn, soybean, wheat | 180 |
| livestock_on_feed | 210 | cattle, hog | 140 |

Exactly four fixed days, bounded bands, one definition in the whole tree (no duplicate report table was found by grep).

`advanceMarketRhythmNight` maps each report crop through `src/farmbench/engine/markets.ts#marketCrop` and skips a crop whose price key is absent (`if (current === undefined) continue`). `cattle` and `hog` keys exist because `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` carries cattle (150,000c) and hog (45,000c) profiles, added explicitly "for the livestock-on-feed announcement" (lines 422-433).

## What works

- Four fixed days, bounded bands, deterministic ids, single definition.
- On a normal run all four keys exist, so the day-210 step is actually applied to `pricesCents.cattle` / `.hog` (not skipped).
- The day-90/190/250 crop reports target corn/soybean/wheat keys the sale path actually reads (`sell_spot` -> `marketPrice(market, marketCrop(crop))`).

## What is broken or missing for an AI agent

- **F2 - the day-210 livestock-on-feed report reprices keys no live outlet consumes.** A grep of `src/` finds no `marketPrice(..., 'cattle'|'hog')`, no `pricesCents['cattle'|'hog']` consumer; livestock sales price through herd value and the livestock sale registry (`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `src/farmbench/engine/livestock-value.ts`), not `state.market.pricesCents`. The comment at markets.ts lines 422-423 fixed "no price moved" but not "no settlement reads it". For the no-livestock persona this is irrelevant, but it is exactly an announcement whose only effect is cosmetic.
- The livestock entries are named `crops` and priced with the bushel-default unit (`marketPriceUnit` has no cattle/hog unit), which is misleading metadata even if no consumer exists.
- All four reports are fixed to crop-year days; the tool calendar returns `day` but not the calendar date or the absolute ordinal, so cross-year reasoning needs the agent to do the arithmetic.

## How to fix

Either route the livestock-on-feed step into a consumed livestock quote (e.g., a bounded multiplier on `livestockSaleGate`/processor payout resolved from persisted market state), or remove the report from `MARKET_REPORTS` until such a seam exists. Add `unit: 'cwt'`-style metadata for livestock profiles. See `findings-and-fixes.md` F2.

## Evidence

- `lat.md/events-markets.md` §Market report rhythm.
- `src/farmbench/engine/market-rhythm.ts#MARKET_REPORTS`.
- `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` (cattle/hog rows).
- `src/farmbench/engine/markets.ts#marketCrop`, `#marketPrice`.
- No consumer of cattle/hog market prices in `src/` (grep).
