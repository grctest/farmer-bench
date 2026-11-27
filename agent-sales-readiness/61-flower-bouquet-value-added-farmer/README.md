# The flower-bouquet-value-added farmer — agentic readiness audit

This folder audits FarmBench under one narrow sales lens: **bouquets and wreaths are value-added finished goods with a published price, a bounded shelf life, preserved source grade and spoilage rejection**. The persona runs a finishing line that turns graded cut stems into bouquets/wreaths, books the output lot with a dated shelf life, sells it through the finished-good tool, and confirms the published price becomes cash. Raw grain and livestock are out of scope. Every finding is re-derived from current source.

## Scope and method

- Design intent grounded directly in root `README.md` and the non-test docs `lat.md/marketing-channels.md#Marketing channels` (1–5), `lat.md/crops.md#Crops and soil#Yield and harvest` (19–23), `lat.md/compliance-trade.md#Compliance and trade integrity#Food safety` (31–35), `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance` (19–23), `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths` (25–29), plus `lat.md/validity.md`, `lat.md/validity-evidence.md`, `lat.md/agent-readiness.md` and `lat.md/tool-catalog.md`. No test/cache/plan/deferred doc was read.
- Section-4 symbols traced to definitions and all callers: `PROCESSING_LINES` (`engine/value-added-processing.ts:38-135`), `finishedGoodPriceCentsPerKg` (`:145-153`, callers at `tools/registry/markets.ts:123,654`, `tools/registry/market-channels.ts:339`, `tools/registry/value-added-processing.ts:98`), `isProcessingLineId` (`:286-288`), `processValueAddedBatch` (`:503-722`), `advanceProcessingNight` (`:732-804`), `gradedLotSaleGate`/`GradedLotSaleBlock`/`finishedGoodSaleGate` (`:257-283,248,342-376`), `SHELF_LIFE_SPOILAGE_SHARE`/`VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` (`:208,217`), `finishedGoodSaleBlock`/`traceabilityComplete` (`engine/food-safety.ts`), `sellFinishedGoodLot` (`tools/registry/markets.ts:104-203`), `settledLotPriceCents` (`engine/market-sale-paths.ts:123-208`) and `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:105-117`).
- **Runtime probe unavailable.** `command -v bun` is empty; `package.json` pins `bun@1.3.14`. The exact command `bun run farmbench run --driver scripted_farm_year --seed 1` (`README.md:44`) was not executed and no result was fabricated (F-09). No live model provider was invoked.
- Cross-tree keyword sweep: `florist`, `bunch`, `bouquet`, `wreath`, `sunflower_flowers`, `ornamental` occur **zero times** in `src/farmbench/**` and non-test `lat.md/**`. There is no bouquet/wreath processing line, no `processed_bouquet` product and no flower input id.

## Verdict

**Not ready (pre-implementation source).** The finished-good machinery is real and well-gated for cheese/butter/canning/freezing/curing: `processValueAddedBatch` mints a graded, dated lot with real labour/energy cash costs (`value-added-processing.ts:503-722`), shelf-life spoilage is a cash-neutral write-down (`:732-804`), and the sale tool enforces expiry and lineage (`markets.ts:104-203`). But there is no bouquet or wreath line (`PROCESSING_LINES`, `:38-135`), no flower input alias (`rawInputProductId`, `:180-188`), and no finished-flower product price (`finishedGoodPriceCentsPerKg`, `:145-153`). Additionally, the finished lot's grade is **overwritten** with the line profile grade rather than inherited from the source lot (`:678`), and `sellFinishedGoodLot` passes the register price straight to `sellSpotLot` without the `settledLotPriceCents` cap (`markets.ts:179-189`). Critical gaps F-01/F-02; High gaps F-03/F-04/F-05.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Finished lots, grades and shelf life are observable; no flower finishing line or output lot exists. |
| 2. Finishing lines | [stage-2-finishing-lines.md](stage-2-finishing-lines.md) | `PROCESSING_LINES` is authoritative for five dairy/produce/meat lines; no bouquet/wreath row. |
| 3. Grade preservation | [stage-3-grade-preservation.md](stage-3-grade-preservation.md) | The finished lot overwrites source grade with the line grade; no cull-input protection. |
| 4. Published price | [stage-4-published-price.md](stage-4-published-price.md) | Engine price has live callers, but only for `processed_<existing-line>` ids. |
| 5. Shelf life and spoilage | [stage-5-shelf-life-and-spoilage.md](stage-5-shelf-life-and-spoilage.md) | Expiry and 60% write-down are real; no flower lot can be aged or expired. |
| 6. Sale tool | [stage-6-sale-tool.md](stage-6-sale-tool.md) | `sell_finished_good` routes and gates, but bypasses the settled-lot price cap. |
| 7. Caller price | [stage-7-caller-price.md](stage-7-caller-price.md) | Caller prices are reported ignored for finished goods; no flower product to protect. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cash postings are real; no flower value-added counterfactual is attested. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-11 with exact file/symbol fixes and fix order. |

## Cross-cutting facts (source-verified)

- `PROCESSING_LINES` (`value-added-processing.ts:38-135`) publishes `cheese` (60-day shelf life), `butter` (45), `canning` (365), `freezing` (180), `curing` (90). Each row carries `capitalCents`, `capacityKgPerDay`, `labourMinutesPerKg`, `energyCentsPerKg`, `yieldRatio`, `grade`, `inputProductId`, `inputAliases` and `salePriceCentsPerKg`.
- `finishedGoodPriceCentsPerKg(productId)` (`:145-153`) returns a price only when the id starts with `processed_` and the suffix is a key of `PROCESSING_LINES`; `isProcessingLineId` is `:286-288`. `rawInputProductId` (`:180-188`) accepts only `milk`, produce aliases (`:155-165`) and meat aliases (`:167-178`).
- `processValueAddedBatch` (`:503-722`) consumes the raw lot via `consumeInventoryQuantity` (`:618-622`), stamps `productId: 'processed_' + line.kind`, `unit: 'kg'`, `grade: profile.grade` (`:673-680`) and a dated `ProcessingBatchState` (`:624-640`), and posts labour/energy as `inventory`/`cash` (`:645-664`). Labour uses `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25` (`:217`, applied `:585-590`).
- Spoilage: `SHELF_LIFE_SPOILAGE_SHARE = 0.6` (`:208`); `advanceProcessingNight` (`:732-804`) finds batches where `now >= produced + shelfLifeDays` (`:739-744`), writes inventory down by 60% and posts `losses`/`inventory` (`:750-777`), then marks `spoiled: true` so a second night does not double-write (`:796-800`).
- Sale gates: `gradedLotSaleGate` (`:257-283`) blocks `WITHDRAWAL_ACTIVE`/`EXPIRED_PRODUCT`; `finishedGoodSaleGate` (`:342-376`) blocks `TRACEABILITY_INCOMPLETE`/`WITHDRAWAL_ACTIVE`; `traceabilityComplete` is `food-safety.ts:310`. Both are live at `market-channels.ts:481-496,517-545` and `markets.ts:169-178`.
- `sellFinishedGoodLot` (`markets.ts:104-203`) reads the engine price at `:123`, rejects `UNKNOWN_PRODUCT` (`:124-126`), expired stock (`:143-146`) and gated lots (`:169-178`), then calls `sellSpotLot` (`:179-189`) — with no `settledLotPriceCents` cap and no grade adjustment from the source lot.
- Caller prices: `FINISHED_GOOD_PRICE_ARGS` (`markets.ts:95-100`) are collected into `ignoredArgs` at `:669-681`; `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:105-117`) feeds `REJECTED_PRICE_ARG_KEYS` (`input-schema-fallbacks.ts:251-259`).
- Evidence: `docs/reference/scripted-year-baseline.json` records seed 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812¢ (all unprofitable) and 113 counterfactuals; `41-value-added-goods-farmer` is present but no bouquet/bouquet lens. Root `README.md:3` quotes different figures (F-10).
