# Orientation

Does `buildObservation` show honey grade, buyer standing, capacity bands and sale terms before a sale?

## What the agent gets today

- `get_observation` returns a sales slice built by [`observe-views.ts`](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:2529). The honey facts live in `sales.credentials` (`honeyGrade`, `honeyBuyerPremiumPct`, `honeyCapacity`, `honeyGrades`).
- `credentials` is the **last** entry in `SALES_SLICE_PRUNE_ORDER` ([`observe-views-slices.ts:119-137`](/workspace/farmer-bench/src/farmbench/engine/observe-views-slices.ts:119)) and the whole sales slice is capped at `SALES_SLICE_CHAR_BUDGET` 900 ([`observe-views-slices.ts:116`](/workspace/farmer-bench/src/farmbench/engine/observe-views-slices.ts:116)). The budget is already exceeded by `saleableLots` + `gradeDiscountLadder` + `assetSales` + `elevator`, so `credentials` is always deleted.
- Probe (seed 1): with an established colony and an empty inventory, `get_observation` sales keys were exactly `["saleableLots","gradeDiscountLadder","assetSales","elevator"]` and `credentials` was `null`. With a harvested 220 lb honey lot the same four keys appeared and `credentials` was still `null`.
- The honey row in `saleableLots` is crop-oriented: [`observe-views.ts:1636`](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:1636) reads `market.pricesCents[lot.productId]`, which is undefined for `honey_extracted`, then computes `netQuoteCentsPerUnit = Math.max(1, ...)` ([`observe-views.ts:1645`](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:1645)). Probe: harvested grade-A lot reported `basePriceCentsPerUnit: 0`, `netQuoteCentsPerUnit: 1`, `spotQuoteCentsPerUnit: 0`, `gradeDiscountRate: 0` while `sell_product` actually paid 500c/lb.
- There is no `buyerChannelCapacityLb` derived from the band; the sliced `honeyCapacity` hard-codes `DEFAULT_BUYER_CHANNEL_LB` 500 ([`observe-views.ts:2558`](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:2558)) while the sale charges 100/500/2000 by band.
- `saleableLots` also sorts by id and slices at `SALES_SLICE_LIMIT` 4; a honey lot can be dropped when other lots sort first.

## What does work (read-only tools)

- `get_apiary_quality` ([`foundation.ts:832`](/workspace/farmer-bench/src/farmbench/tools/registry/foundation.ts:832)) returns `honeyGrade`, `honeyMoisturePct`, `honeyFloralPurityPct`, `buyerStanding` and `extraction`, but not the channel cap or a sale quote. After harvest its `buyerStanding` shrinks to `{score, band}` and drops `premiumPct` (probe `quality` vs `preferredMismatch`).
- `manage_bees action=standing` ([`registry-livestock-bees-actions.ts:1670`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1670)) returns the state-derived `score`, `band`, `premiumPct` and `standingAdjustedQuoteCents`, but does not report the band's `channelCapacityLb` and can disagree with the persisted band the sale actually uses.
- `manage_bees action=inspect`/`get_apiary_quality` never surface a "sell honey via `sell_product`" enabling hint or the traceability requirement; the sale fails later with `TRACEABILITY_INCOMPLETE`.

## Verdict

**Broken for an AI agent.** Pre-sale orientation cannot see grade, standing band, channel capacity or honey sale terms in the main observation, and the one quote it does show is wrong by ~500×.

## Fix

1. In [`observe-views.ts:1636`](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:1636) resolve livestock/honey base price through `livestockProductBaseQuoteCents`/the product catalog instead of `market.pricesCents`, and quote the grade-adjusted, band-adjusted honey price.
2. Add a compact honey-buyer row (`grade`, `band`, `premiumPct`, `channelCapacityLb`, `saleableLb`) to `SALES_SLICE_FLOOR` or before `gradeDiscountLadder` in the prune order so it survives the 900-char budget.
3. Publish the same band-derived `channelCapacityLb` in `get_apiary_quality` and `honeyCapacity`, and add a `sell_product`/`manage_bees action=harvest` enabling hint.
4. Raise/restructure the budget so `credentials` is not always the first casualty, and rank saleable lots by persona-critical sale readiness rather than raw id.
