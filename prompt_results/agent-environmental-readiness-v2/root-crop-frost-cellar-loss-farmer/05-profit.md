# Stage 5 - Profit

Stage question: does the regraded lot settle at the lower grade through every outlet, with a fixed-seed counterfactual showing the protected lot earns more?

## What works

- One quote chain prices sales: `spotQuoteForLot` (`src/farmbench/engine/markets.ts:852-937`) calls `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:474-715`), which reads the lot grade and lot-carried quality truth.
- Grade discounts are canonical: `US No. 1` 0, `US No. 2` 0.02, `US No. 3` 0.05, `sample` 0.15 (`src/farmbench/engine/grade-discounts.ts:21-67`), applied through `qualityAdjustedPriceCents` (`src/farmbench/engine/market-sale-paths.ts:398-406`).
- The frost write-down caps payable cash: when a lot carries a booked per-unit value, the payable price is `min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` (`src/farmbench/engine/market-sale-paths.ts:683-690`), so the same lot cannot be sold at a pre-frost value.
- The written-down `valueCents` is the NAV basis: inventory value sums into net worth (`src/farmbench/engine/scoring.ts:805-810`), so frost loss reaches both cash and NAV.
- Outlets share the quote: `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:128`), `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:465`) and coop delivery via `spotQuoteForLot` (`src/farmbench/tools/registry/community.ts:663`). Potato processor/food-hub/CSA grade rows are advisory only (`src/farmbench/engine/crop-quality.ts:2429-2440`; `src/farmbench/tools/registry/markets-specialty.ts:1606-1617`) - a `sample` potato is not zero-payable at spot, it takes the 15% haircut.
- Inventory carry exists but is conditional: `INVENTORY_CARRY_RATE_PER_DAY` = 0.0001 (`src/farmbench/engine/finance-system.ts:64`) is charged at Night only while a supply shock is active (`71-78`, `83`), capped at 100,000 cents/night.

## What is broken or missing for an AI agent

- **The fixed-seed counterfactual was not run** - runtime not re-probed. Direction is source-implied: a protected lot skips the frost write (`src/farmbench/engine/crop-quality.ts:498`) and avoids the 3x `frozen` multiplier (`1443-1446`); magnitude is unmeasured.
- **The counterfactual is diluted by the event gate.** Because exposure only happens during a random `frost` event (RC-1), most seeds would show no protected-vs-unprotected difference at all, so a paired lens over a single year is likely inconclusive unless the event is staged.
- **The "protected lot earns more" claim is weakened by free claims.** An agent can record ideal cellar readings at no cost (RC-5), so the observed advantage of protection mixes a real skip with a free label; the economic meaning of paying 1,200 cents for `protect_clamp` is unclear when storing defaults to protected for free (`src/farmbench/tools/registry/storage.ts:2841-2848`).
- **A regrade needs two frost nights.** One capped 5% night does not cross the 10% grade step (RC-8), so the grade-driven cash difference is usually zero after a single event; the value write-down still cuts payable through the lot-value cap.
- **There is no paired root-storage lens.** The existing frost counterfactual lenses are standing-crop proxies (`field.cropStand yield`, `src/farmbench/runner/lifecycle-drivers-environmental.ts:854`, `1838-1857`), not stored-lot lenses.

## Verdict

Settlement is real, grade-aware and monotone; the counterfactual is unmeasured, event-diluted, and confounded by free cellar claims. No measured profit claim is made.
