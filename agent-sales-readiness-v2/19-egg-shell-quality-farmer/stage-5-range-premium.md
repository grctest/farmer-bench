# Stage 5 — Range premium

`RANGE_EGG_PREMIUM_PCT` is a calibrated-looking 20% range bonus that is consumed only by a comparison fixture used in tests. It has no effect on any live sale.

## What works

- `RANGE_EGG_PREMIUM_PCT = 0.2` is published at `grazing.ts:99` alongside other grazing constants (`PADDOCK_REST_DAYS_REQUIRED`, `RANGE_FEED_UPLIFT`), and is applied at `grazing.ts:920` to the range leg's `eggBase` when building a range-vs-confined comparison. [[lat.md/livestock-systems#Housing and grazing]]
- The fixture `runHousingPairFixture` (`grazing.ts:802`) is a real, deterministic function that models egg dozens, feed, veterinary and ventilation costs for both housing legs; its outputs are asserted in `tests/unit/engine/housing-grazing.test.ts:313,366`.

## What is broken or missing for an AI agent

- **No production caller of `runHousingPairFixture`**: the complete caller list is `grazing.ts:802` (definition) plus `tests/unit/engine/housing-grazing.test.ts:28,313,366,524`. The 20% premium is therefore test-only (F-02).
- The live egg sale computes housing effects only through `welfareHousingPoints` (`livestock-welfare.ts:108`) and ignores range/confinement entirely (`registry-livestock-sales.ts:701-709`).
- No observation or tool publishes the range premium as an achievable price lever, so an agent cannot discover the gap from the tool surface.

## How to fix

Apply `RANGE_EGG_PREMIUM_PCT` to the egg leg of `sellLivestockProduct` when the herd's housing kind is `freerange`/`pasture` (deduplicated with the housing-guide premium fix from stage 4), and add a seed-1 range-vs-confined cash counterfactual.

## Evidence

- `src/farmbench/engine/grazing.ts:99,802,920`; `tests/unit/engine/housing-grazing.test.ts:313,366`; `engine/livestock-welfare.ts:108`; `tools/livestock/registry-livestock-sales.ts:701-709`.
- Probe unavailable (F-07). [[lat.md/community-welfare#Housing and pasture]]
