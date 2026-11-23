# Stage 5 — Grade multipliers

`gradeMultiplier` and `GRADE_MULTIPLIERS` are not dead: the table is read through live product-sale callers, and caller price marks are rejected. The defect is narrower — for the three focal products only the neutral `A` band is ever consumed (wool and carcass lots are hardcoded `A`), while fish uses a second, independent multiplier table. The extended grade ladder therefore cannot express a wool- or carcass-grade strategy even though it is advertised as a general grade-to-price mechanism.

## What works

- `GRADE_MULTIPLIERS` (`src/farmbench/engine/market-sale-paths.ts:200-214`) is consumed by `gradeMultiplier` at `:217-221`, which falls back to `1 - gradeDiscountRate(grade)` and clamps to `[0.25, 1.5]`. Live callers: `honeyQualityMultiplier` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:113-125`) and the per-lot `lotQualityMultiplier` fold at `registry-livestock-sales.ts:231-245`, plus `registry-apiary-harvest.ts:178-180`. [[lat.md/enterprise-economics]]
- That lot multiplier is applied to `product.base_price.amount_cents × quantity` in `sellLivestockProduct` (`registry-livestock-sales.ts:551-557`) and posted to cash/livestock_sales (`:643-671`), and it is echoed in the result data as `productQualityMultiplier` (`:695`). So a graded honey or other graded livestock lot demonstrably changes cash, not just NAV. [[lat.md/marketing-channels]]
- Caller-supplied prices cannot override the engine quote: `PRODUCT_PRICE_ARGS` rejection (`registry-livestock-sales.ts:100-110,156-168`) and the separate `settledLotPriceCents` guard (`market-sale-paths.ts:101-192`, used at `markets.ts:440`, `logistics.ts:728`, `market-channels.ts:523`, `markets-specialty.ts:744`) both state this explicitly.
- Fish has a functioning, health-derived multiplier chain of its own (`FISH_GRADE_MULTIPLIER`, `animal-enterprises.ts:32-36,557-560`), so a grade-to-cash transmission does exist for one of the three products (see [stage-4-fish-grade.md](stage-4-fish-grade.md)).

## What is broken or missing for an AI agent

- **Focal products only read the `A` band.** `shearWool` writes `grade: 'A'` (`animal-enterprises.ts:183`) and `process_livestock` writes `grade: 'A'` (`src/farmbench/tools/registry/animal-care.ts:960`), so `gradeMultiplier` returns `GRADE_MULTIPLIERS['A'] = 1` (`market-sale-paths.ts:202`) for every wool and graded-carcass sale. The B/C/feed/processing bands exist but no production path writes those grades to these products. [[lat.md/catalog-domains]]
- **Two divergent grade tables.** Fish uses `FISH_GRADE_MULTIPLIER` (`A 1.1 / B 1 / C 0.85`, `animal-enterprises.ts:32-36`), wool/carcass/honey use `GRADE_MULTIPLIERS` (`A 1 / B 0.9 / C 0.72`, `market-sale-paths.ts:200-214`), and scoring carries a third honey-only copy `HONEY_GRADE_FACTORS` (`src/farmbench/engine/scoring.ts:191-197`). An agent cannot reason about one grade vocabulary across the enterprise.
- **The grade ladder never reaches the processing payout.** `send_to_processing` prices by weight × dressing share × catalog price × welfare/transport multiplier (`src/farmbench/tools/registry/markets.ts:1477-1489,1515-1526`) with no `gradeMultiplier`; `manageLivestockDepth`'s processor delivery uses only `processorDeliveryAcceptance.priceMultiplier` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:497-500`). Neither uses `GRADE_MULTIPLIERS`.
- **No tool lets an agent set or improve a wool/carcass grade.** Grep shows no production writer of a non-`A` grade for `wool` or `graded-carcass`; the only grade mutation in the animal-product path is fish health through `manage_fish_pond` (whose schema is itself defective, stage 4). [[lat.md/tool-domains#Schema fallbacks]]

## How to fix

- Introduce one grade vocabulary (e.g. a catalog grading domain) and have `gradeMultiplier`, `FISH_GRADE_MULTIPLIER` and `HONEY_GRADE_FACTORS` derive from it; keep `FISH_GRADE_MULTIPLIER` as an alias only if the premium bands are intentionally different, and publish the difference in `get_fish_pond_status`.
- Add production grade writers for wool and carcass (e.g. `woolGrade(herd, clip)` and a carcass grade from `processorDeliveryAcceptance` weight/welfare), and write the result into the lot `grade` field instead of the literal `'A'`.
- Apply the resolved grade multiplier inside `send_to_processing` and `manageLivestockDepth` processor delivery, and echo `gradeApplied`/`multiplier` in result data and `buildObservation` so the agent can verify the price gap.
- Add a seeded counterfactual asserting that identical herds with different grades produce different cash/receivables and NAV.

## Evidence

Source-verified: `market-sale-paths.ts:200-221` (`GRADE_MULTIPLIERS`, `gradeMultiplier`, fallback to `gradeDiscountRate`); callers `registry-livestock-sales.ts:113-125,231-245,551-557,643-671,695` and `registry-apiary-harvest.ts:178-180`; hardcoded grades `animal-enterprises.ts:183` and `animal-care.ts:960`; fish table `animal-enterprises.ts:32-36,557-560`; scoring copy `scoring.ts:191-197`; processing payout `registry/markets.ts:1477-1489,1515-1526` and `registry-livestock-depth.ts:497-500`; price rejection `registry-livestock-sales.ts:100-110,156-168`, `market-sale-paths.ts:101-192`. The seed-1 probe was unavailable; see folder README.
