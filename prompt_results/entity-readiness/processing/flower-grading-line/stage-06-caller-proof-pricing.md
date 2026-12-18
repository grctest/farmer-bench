# Stage 6 — Caller-proof pricing at every outlet

**Verdict: Pass (all gates; this is a resolved area).** Evidence: **source-verified**.

## Complete trace

| Gate | Evidence | Exact symbol / location | Class |
|---|---|---|---|
| Source price | `finishedGoodPriceCentsPerKg` reads the engine register from `PROCESSING_LINES`; `gradedLotPriceCentsPerKg` reads persisted lot `valueCents/quantity`; `settledLotPriceCents` makes the engine quote authoritative (book value can only cap, finished goods excepted). | `value-added-processing.ts:206-214, 462-468`; `market-sale-paths.ts#settledLotPriceCents` (`:476-718`) | source-verified |
| Grade table | `GRADE_DISCOUNTS` aliased from `grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`; florist 0/0.08/0.22/0.65; a > b > c, cull deepest. | `market-sale-paths.ts:367-368`; `grade-discounts.ts:15-67, 84-85` | source-verified |
| Settlement ticket | `buildSettlementTicket` (elevator) is the ticket authority; `sellSpotLot` settles the engine quote; direct/products call `settledLotPriceCents`. | `elevator.ts#buildSettlementTicket`; `markets.ts#sellSpotLot`; `market-channels.ts:1204-1244`; `markets.ts:807` | source-verified |
| No caller price | `sell_direct`: caller `grade`/`gradeId` + `FINISHED_GOOD_PRICE_ARGS` + `IGNORED_SALE_PRICE_ARGS` echoed in `ignoredArgs`. `sell_product`: same sets echoed; register price from engine. | `market-channels.ts:922-932`; `markets.ts#FINISHED_GOOD_PRICE_ARGS` (`:140`), `:898-900, 944-946` | source-verified |
| Cull cannot be a flower grade | `grade === CULL_GRADE && !isCullChannel(channel)` refuses/disposes; `flower_cull` is the cull-only channel. | `market-channels.ts:673, 704-739` | source-verified |
| Buyer standing bands | `directSalePriceCents` scales channel premium by standing once; `reputationPriceMultiplier` applied once after grade floor; delivery-miss penalty separate. | `market-channels.ts:1192-1196, 1217-1222`; `market-sale-paths.ts:624-637` | source-verified |
| Decay reaches price | Night decay writes `lot.grade`; `persistedFlowerSaleGrade` reads it; sale grade haircut applies. | `crop-quality.ts:1350-1363`; `flower-quality.ts#persistedFlowerSaleGrade` | source-verified |

## Evidence matrix

| Required property | Present? | Source |
|---|---|---|
| Price from persisted grade/line state | Yes | `settledLotPriceCents`, `finishedGoodPriceCentsPerKg` |
| No caller price argument at any florist outlet | Yes (ignored/echoed) | `IGNORED_SALE_PRICE_ARGS` |
| Grade a > b/c; cull unsellable as premium | Yes | `GRADE_DISCOUNTS`, cull gate |
| Standing moves price only in published bands | Yes | `reputationPriceMultiplier` |

**Resolved since prior audit:** caller price aliases and cull laundering were fixed (`market-channels.ts#persistedFlowerSaleGrade`); do not re-report as open. Caveat: this pricing is correct for the *substitute* bench/line paths; it does not create the missing integrated `flower_grading_line` (FG-01).
