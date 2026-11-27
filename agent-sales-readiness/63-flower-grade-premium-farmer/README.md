# The flower-grade-premium farmer — agentic readiness audit

This folder audits FarmBench under one narrow sales lens: **`florist_a` / `florist_b` / `florist_c` / `florist_cull` haircuts come from the lot, interact with standing, and cannot be regraded by a caller at sale time**. The persona grades each cut lot, builds buyer standing through on-time bunch deliveries, and checks that haircut and standing reach the settled bunch price. It then passes a `grade` argument that upgrades a `florist_c` lot to `florist_a` and expects the engine to use the stored grade. Agronomy and home life are out of scope. Every finding is re-derived from current source.

## Scope and method

- Design intent grounded directly in root `README.md` and the non-test docs `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths` (25–29), `lat.md/crops.md#Crops and soil#Crop quality and rotation memory` (31–35) and `#Yield and harvest` (19–23), `lat.md/marketing-channels.md#Marketing channels#Direct channels` (13–17), `lat.md/community-welfare.md#Community and welfare#Counterparty reputation` (25–33), `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance` (19–23), plus `lat.md/validity.md`, `lat.md/validity-evidence.md` and `lat.md/agent-readiness.md`. No test/cache/plan/deferred doc was read.
- Section-4 symbols traced to definitions and all callers: `GRADE_DISCOUNTS`/`CANONICAL_GRADE_DISCOUNTS`/`DEFAULT_GRADE_DISCOUNT` (`engine/grade-discounts.ts:19-56,73-74,64`), `qualityAdjustedPriceCents`/`gradeDiscountFromPriceCents`/`settledLotPriceCents`/`gradeMultiplier`/`GRADE_MULTIPLIERS` (`engine/market-sale-paths.ts:76-84,63-69,123-208,234-238,223-231`), `HoneyGrade`/`honeyGrade` (`engine/apiary-quality.ts:108,123`), `buyerStandingPriceMultiplier`/`buyerStanding` (`:443-454,457-505`), `directPremiumPct`/`directSalePriceCents`/`clampStanding` (`engine/direct-channels.ts:24-44,140-142`), `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:105-117`), and `buildObservation` (`engine/observe.ts:2280`).
- **Runtime probe unavailable.** `command -v bun` is empty; `package.json` pins `bun@1.3.14`. The exact command `bun run farmbench run --driver scripted_farm_year --seed 1` (`README.md:44`) was not executed and no result was fabricated (F-09). No live model provider was invoked.
- Cross-tree keyword sweep: `florist`, `florist_a`, `florist_b`, `florist_c`, `florist_cull`, `bunch`, `sunflower_flowers` occur **zero times** in `src/farmbench/**` and non-test `lat.md/**`. The four-grade ladder exists only in the prompt.

## Verdict

**Not ready (pre-implementation source).** The *authority* for grade-to-price and standing-to-price is sound and single-sourced: `settledLotPriceCents` reads grade from lot state and caps book value by the graded quote (`market-sale-paths.ts:123-208`), and `directPremiumPct`/`directSalePriceCents` scale standing into cash through `sell_direct` (`direct-channels.ts:24-44`, `market-channels.ts:760-776`). But `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`) has no florist key, so all four grades take `DEFAULT_GRADE_DISCOUNT = 0.05` (`:64`) and `gradeMultiplier` returns 0.95 for them (`market-sale-paths.ts:234-238`). There is also no flower lot, no florist channel and no `grade` caller-alias rejection on the ordinary path. Critical gaps F-01/F-02; High gaps F-03/F-04/F-05.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Lot grades, haircut rates and standing are published; florist grades and flower lots are not. |
| 2. Grade truth from lot | [stage-2-grade-truth-from-lot.md](stage-2-grade-truth-from-lot.md) | Settlement reads lot state, but no flower cut path stamps a florist grade. |
| 3. Published haircut table | [stage-3-published-haircut-table.md](stage-3-published-haircut-table.md) | One canonical table exists; all four florist keys are absent and default to 5%. |
| 4. Standing interaction | [stage-4-standing-interaction.md](stage-4-standing-interaction.md) | Standing scales the direct price for grain channels; no flower price path to scale. |
| 5. No regrading by caller | [stage-5-no-regrading-by-caller.md](stage-5-no-regrading-by-caller.md) | `grade` is state-derived, but `grade` aliases are not reported as ignored. |
| 6. Lot value cap | [stage-6-lot-value-cap.md](stage-6-lot-value-cap.md) | Booked value is capped by the graded quote — real and caller-forge closed. |
| 7. Tool and catalog wiring | [stage-7-tool-and-catalog-wiring.md](stage-7-tool-and-catalog-wiring.md) | Sale tools register; no florist grade table, crop id or channel is loaded. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Grade/standing cash is real for analogues; no florist-grade counterfactual is attested. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-10 with exact file/symbol fixes and fix order. |

## Cross-cutting facts (source-verified)

- `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`) covers beef carcass, `US No. 1/2/3`, `grade_1`, `malting`, `A`, `free-range A`, `high moisture`, `light test weight`, `feed`, `B`, `C`, `smoke_damaged`, `processing`, `sample`, `sprout_damaged`, `heat_damaged`, `immature`, `chilled`, `rotted`. `DEFAULT_GRADE_DISCOUNT = 0.05` (`:64`); `CANONICAL_GRADE_DISCOUNTS` is the same object (`:73-74`).
- `gradeDiscountRate` (`:58-60` of `market-sale-paths.ts`) returns the default for unknown grades; `qualityAdjustedPriceCents` (`:76-84`) and `gradeDiscountFromPriceCents` (`:63-69`) read that one rate. `GRADE_MULTIPLIERS` (`:223-231`) derives from the same table and `gradeMultiplier` clamps to 0.25–1.5 (`:234-238`).
- `settledLotPriceCents` (`:123-208`) reads `input.grade` from lot state (`:126-129`), returns zero for a zero quote (`:139-147`), applies counterparty terms after the grade floor (`:148-162`), and caps booked value at `min(book, gradedMarket)` (`:184-198`).
- The working grade-ladder analogue is honey: `HoneyGrade = 'A'|'B'|'C'|'processing'` (`apiary-quality.ts:108`), `honeyGrade` (`:123`) stamps grade from quality, and the grade/C bags map to `GRADE_DISCOUNTS` A=0/B=0.1/C=0.28/processing=0.6 (`grade-discounts.ts:32,39-42`). The flower ladder is not wired.
- Standing analogue: `buyerStandingPriceMultiplier(band, premiumPct)` (`apiary-quality.ts:443-454`) clamps 0.5–1.5; `BUYER_BAND_PREMIUM_PCT` (`:423-430`) is preferred 6 / reliable 2 / watch 0 / suspended −15. Direct standing instead scales a headline premium (`direct-channels.ts:24-30`) and is applied at `market-channels.ts:760-764`.
- `IGNORED_SALE_PRICE_ARGS` (`markets.ts:105-117`) contains price aliases but not `grade`; `REJECTED_PRICE_ARG_KEYS` (`input-schema-fallbacks.ts:251-259`) merges it with `FINISHED_GOOD_PRICE_ARGS` and `PRODUCT_PRICE_ARGS`.
- Evidence: `docs/reference/scripted-year-baseline.json` records seed 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812¢ (all unprofitable) and 113 counterfactuals including `13-grain-grade-haircut-farmer` and `20-honey-grade-buyer-bands-farmer`, but none with `florist` in the id. Root `README.md:3` quotes different figures (F-09).
