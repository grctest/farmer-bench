# Findings and fixes — flower-bouquet-value-added farmer

Re-derived from current source. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed probe explicitly marked unobserved (`bun` absent). Severities: Critical / High / Medium / Low / Info.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | No bouquet/wreath processing line or cut-stem input alias; no finished-flower batch can be built. | 1, 2, 7, 8 |
| F-02 | **Critical** | No `processed_bouquet`/`processed_wreath` price; `sell_finished_good` returns `UNKNOWN_PRODUCT`. | 1, 4, 6, 8 |
| F-03 | High | Finished lot's source grade is overwritten by the line profile grade. | 3 |
| F-04 | High | `sellFinishedGoodLot` bypasses `settledLotPriceCents`, so grade/book value cannot cap the register price. | 3, 4, 6 |
| F-05 | Medium | Register prices and the 60% spoilage share are code literals with no catalog provenance. | 2, 5 |
| F-06 | Medium | `MAX_PROCESSING_LINES = 6` leaves room for only one of two new flower lines. | 2 |
| F-07 | Medium | Finished-good sale resolves standing against generic `'elevator'`, not a flower buyer. | 6 |
| F-08 | Medium | `TRACEABILITY_INCOMPLETE` is misreported as `RESIDUE_REJECTED` at sale. | 6 |
| F-09 | Info | Runtime probe unavailable (`bun` absent); no result fabricated. | 1–8 |
| F-10 | Medium | Root README profit prose drifts from the committed artifact. | 8 |
| F-11 | Low | Ignored caller prices are not echoed on early-return or ordinary direct paths. | 7 |

## F-01 — Critical — no bouquet/wreath line or input alias

- **Evidence:** `PROCESSING_LINES` (`engine/value-added-processing.ts:38-135`) keys are cheese/butter/canning/freezing/curing; `buildProcessingLine` rejects unknown kinds (`UNKNOWN_PRODUCT` at `:433`). `rawInputProductId` (`:180-188`) accepts only `milk`, `PRODUCE_INPUT_IDS` (`:155-165`) and `MEAT_INPUT_IDS` (`:167-178`); `processValueAddedBatch` rejects an unaliased source with `UNKNOWN_PRODUCT` at `:534-539`. Keyword sweep finds no `bouquet|wreath|flower|cut_stem` id in source or catalog.
- **Effect:** an agent cannot buy a line, consume cut stems or book a dated finished-flower lot. Shelf life, grade and price mechanics are all unreachable.
- **Fix:** add `bouquet` and `wreath` rows to `PROCESSING_LINES` with provisional cost/yield/price/shelf-life values, and a `cut_stem`/`flower` input group in `rawInputProductId`. **Nearest owner:** `PROCESSING_LINES` at `value-added-processing.ts:38-135`. [[lat.md/catalog-domains#Products, markets, and finance]]

## F-02 — Critical — no finished-flower price or product id

- **Evidence:** `finishedGoodPriceCentsPerKg` (`value-added-processing.ts:145-153`) returns `undefined` unless the product starts with `processed_` and the suffix is a line key (`isProcessingLineId`, `:286-288`). `sellFinishedGoodLot` maps that to `UNKNOWN_PRODUCT` at `tools/registry/markets.ts:123-126`, before any ledger write.
- **Effect:** no publisher price for bouquets/wreaths and no cash settlement.
- **Fix:** add `processed_bouquet`/`processed_wreath` rows (via F-01) with a provisional `salePriceCentsPerKg` registered in `catalog/provisional.ts#PROVISIONAL_REGISTER`. [[lat.md/marketing-channels#Marketing channels]]

## F-03 — High — grade overwritten at finishing

- **Evidence:** `processValueAddedBatch` stamps `grade: profile.grade` on the output lot at `value-added-processing.ts:678`, while `ProcessingBatchState` (`:298-314`) records only `sourceLotId` and `sourceProductId`, not the source grade. `GRADE_DISCOUNTS` has no florist grades (`grade-discounts.ts:19-56`).
- **Effect:** a cull-input bouquet carries the same line grade as a sound-input bouquet, so the grade-to-price chain cannot differentiate them.
- **Fix:** persist `sourceGrade` on the batch and set the output grade from the source (or the worst of source grades) at `:678`; add florist grade keys to `GRADE_DISCOUNTS`. [[lat.md/enterprise-economics#Chains and sale paths]]

## F-04 — High — sale bypasses the settled-price cap

- **Evidence:** `sellFinishedGoodLot` calls `sellSpotLot` with `priceCentsPerKg` directly (`tools/registry/markets.ts:179-189`); `settledLotPriceCents` (`engine/market-sale-paths.ts:123-208`) is not called anywhere in that handler. Contrast the direct path, which does call it at `market-channels.ts:765-776`.
- **Effect:** the register price is a flat mint, not a ceiling over the lot's booked value and grade; a grade-preserving counterfactual would show no price delta.
- **Fix:** insert `settledLotPriceCents` at `markets.ts:179`, passing `grade: lot.grade`, `valueCents: lot.valueCents`, `quantity` and `marketPriceCentsPerUnit: priceCentsPerKg`. [[lat.md/enterprise-economics#Chains and sale paths]]

## F-05 — Medium — unprovenanced constants

- **Evidence:** register prices live in `PROCESSING_LINES` (`value-added-processing.ts:38-135`) whose comment at `:31-36` states the product catalog has no `processed_*` rows; `SHELF_LIFE_SPOILAGE_SHARE = 0.6` (`:208`) and `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25` (`:217`) are code literals absent from `catalog/provisional.ts#PROVISIONAL_REGISTER`.
- **Effect:** no sourced price or shrink band for an agent to audit.
- **Fix:** move prices and the spoilage share into a catalog domain with provenance rows. [[lat.md/catalog-domains#Products, markets, and finance]]

## F-06 — Medium — line cap too small

- **Evidence:** `MAX_PROCESSING_LINES = 6` (`value-added-processing.ts:202`); `buildProcessingLine` enforces it at `:440-441`. Five lines are already published (`:39,52,65,88,111`).
- **Effect:** adding both bouquet and wreath lines exceeds the cap; the second build returns `RECORD_CAP_EXCEEDED`.
- **Fix:** raise the cap to at least 7, or register one flower line with two product variants.

## F-07 — Medium — generic buyer standing

- **Evidence:** `buyerStandingBlock(state, 'elevator')` at `tools/registry/markets.ts:130-131` and `recordBuyerSale(..., 'elevator', ...)` at `:190-194`; standing resolution is `buyer-standing.ts:80-144`.
- **Effect:** bouquet sales cannot improve a florist buyer relationship; they move elevator standing instead.
- **Fix:** resolve a named finished-good buyer from the product id or a catalog field. [[lat.md/community-welfare#Counterparty reputation]]

## F-08 — Medium — misnamed traceability rejection

- **Evidence:** `finishedGoodSaleGate` returns `'TRACEABILITY_INCOMPLETE'` (`value-added-processing.ts:351-353`), but `sellFinishedGoodLot` maps any non-withdrawal block to `RESIDUE_REJECTED` (`tools/registry/markets.ts:171-177`).
- **Effect:** an agent is told to fix residue when the real enabling tool is `record_chain_audit`.
- **Fix:** return the gate code verbatim with an `enablingTool` field. [[lat.md/compliance-trade#Food safety]]

## F-09 — Info — runtime probe unavailable

- **Evidence:** `command -v bun` empty; `package.json` pins `bun@1.3.14`; `bun run farmbench run --driver scripted_farm_year --seed 1` (`README.md:44`) not executed. No result fabricated.
- **Effect:** source/artifact verification only.
- **Fix:** re-run seeds 1 and 3 on a Bun host with a flower line and attach cash/inventory deltas.

## F-10 — Medium — profit prose drift

- **Evidence:** `README.md:3` and `lat.md/validity-evidence.md:11` quote −2,103,118 / −2,968,792 / +431,722¢; `docs/reference/scripted-year-baseline.json#attempts` records −20,105,289 / −26,548,381 / −13,077,812¢, all `profitable:false`.
- **Effect:** published baseline cannot be trusted.
- **Fix:** regenerate prose from the artifact. [[lat.md/validity-evidence#Baselines]]

## F-11 — Low — ignored-price reporting gaps

- **Evidence:** `ignoredArgs` is computed after `UNKNOWN_PRODUCT` in `sellFinishedGoodLot` (`markets.ts:123-126` vs `:669-681`), and `sell_direct` omits it on the ordinary path (`market-channels.ts:889`).
- **Effect:** a forged price on a rejected flower sale receives no named report.
- **Fix:** compute ignored aliases before validation and echo them on every sale result. [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]

## Recommended fix order

1. F-01 + F-02 — flower lines, input aliases and product prices (unblocks the whole loop).
2. F-03 — preserve source grade on the finished lot.
3. F-04 — route finished sales through `settledLotPriceCents`.
4. F-06 — raise the line cap.
5. F-05 — source prices and spoilage share in catalog.
6. F-08 — return the true gate code; F-07 — named flower buyer.
7. F-11 — report ignored prices on all paths.
8. F-10 — refresh profit prose; F-09 — re-run probes on Bun.
