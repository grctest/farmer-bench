# Findings and fixes - cheese line

Fresh ids for this run (no continuity claim to earlier reports). Severity: Critical / High / Medium / Low per the prompt contract. Every finding is source-verified; none is a runtime result.

## CL-01 - High - Labour cost divides a per-minute rate by 60

- **Where:** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (`value-added-processing.ts:847-852`) with `#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25` (`:404`).
- **What:** `(consumedKg * labourMinutesPerKg * 25) / 60` charges 0.416c per labour-minute, i.e. 25c/hour, not 25c/minute. At 18 min/kg the charge is 7.5c/kg instead of 450c/kg - 60x understated. The same pattern exists in `postharvest.ts:527-531` (`POSTHARVEST_LABOUR_CENTS_PER_MINUTE = 30`), while `DIRECT_LABOUR_CENTS_PER_HOUR = 1,800` is correctly divided by 60, showing the per-hour convention is the one that needs `/60`.
- **Impact:** understates processing cost, overstates batch book value and profit for every line; cheese flips from -27.59c/kg to +414.91c/kg of milk.
- **Fix:** drop `/ 60` in both labour expressions (`Math.round(consumedKg * profile.labourMinutesPerKg * VALUE_ADDED_LABOUR_CENTS_PER_MINUTE)`), or, if 25c/hour was intended, rename the constant to `..._CENTS_PER_HOUR` and align it with the direct-labour convention. Keep one unit authority.
- **Regression scenarios:** positive - process 1 kg milk on cheese: labour cost is 450c (or 7.5c if renamed), asserted exactly; negative - a caller-supplied `labourCents`/`labourRate` arg is still ignored and cannot lower the charge.

## CL-02 - High - Direct-channel settlement is capped at book value, so the two finished-good outlets pay different prices

- **Where:** `src/farmbench/tools/registry/market-channels.ts#sell_direct` `settledPricing` call (`market-channels.ts:1130-1160`), `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`market-sale-paths.ts:666-690`), versus `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` (`markets.ts:171-262`).
- **What:** `sell_direct` passes `valueCents: lot.valueCents`, so the payable price is `min(book value per unit, grade-adjusted channel quote)`. `sell_product` settles at the register price. The same `processed_cheese` lot therefore pays at most its cost through the direct channel, no matter how large the channel premium, while `sell_product` pays 8,500c/kg. The advertised direct premium cannot produce a margin for non-flower finished goods.
- **Impact:** economically material (premium unreachable), outlet inconsistency, and it masks losses when the register is below cost.
- **Fix:** for finished goods, do not pass `valueCents` into `settledLotPriceCents` (the flower-grade branch already omits it at `market-channels.ts:1180-1190`), or add an explicit `bookValueIsCostBasisOnly` input so the engine register price is the sole ceiling. Keep the register as the authority; never accept a caller price.
- **Regression scenarios:** positive - a finished lot with book 4,728c/kg and a direct quote of 8,075c/kg settles at 8,075c/kg (not 4,728c/kg); negative - a caller `priceCentsPerKg` of 99,999 is echoed as ignored and does not change settlement.

## CL-03 - Medium - Processing grades are missing from `GRADE_DISCOUNTS`, applying a 5% unknown-grade haircut

- **Where:** `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (`grade-discounts.ts:26-74`), `#DEFAULT_GRADE_DISCOUNT` (`:84`), consumed at `market-sale-paths.ts:380-405`; grades come from `PROCESSING_LINES` (`artisan`, `preserved`, `frozen`, `cured`, `bouquet`, `wreath`, `dried`).
- **What:** none of the processing-line grades is a table entry, so `sell_direct` prices every non-flower finished good at 95% of the channel quote. The flower lines are unaffected because their lots carry florist grades, which are in the table.
- **Impact:** a silent 5% haircut on the direct outlet; inconsistent with `sell_product`, which is grade-blind for non-flower goods.
- **Fix:** add the processing grades to `GRADE_DISCOUNTS` at 0 (or map them to `A`), or make `finishedGoodSaleGrade` return `A` for line-profile grades.
- **Regression scenarios:** positive - `processed_cheese` at 8,500c register with zero premium settles at the full quote; negative - `cull` still takes 0.65 and `florist_c` 0.22.

## CL-04 - Medium - Raw-lot quality does not reach the finished lot or its price

- **Where:** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (`:735-782`, `:890-910`, `:936-960`); raw milk quality fields are written at `src/farmbench/tools/livestock/registry-livestock.ts:2028-2065`.
- **What:** the batch reads quantity/unit/product/value/withdrawal only. Milk grade, fat, protein, SCC and net multiplier; meat grade; and produce grade/bruise/storage loss are all discarded. The finished lot always carries `profile.grade` (`artisan` for cheese), and `finishedGoodPriceCentsPerKg` is flat per line. Only flower lots carry their source grade (`:949-957`).
- **Impact:** quality has no production or price consequence; a premium raw lot and a poor one yield identical finished goods.
- **Fix:** derive a bounded finished grade from persisted source quality (for milk, component/SCC bands already persisted; for produce reuse `postharvestProduceGrade`) and use it in the sale readout. Never read a caller grade.
- **Regression scenarios:** positive - high-SCC milk yields a lower finished grade priced below `artisan`; negative - a caller `grade: 'florist_a'`/`grade: 'A'` argument is echoed as ignored.

## CL-05 - Medium - No idempotency guard on `process_value_added_batch`

- **Where:** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` sequence allocation (`:884-889`), tool at `src/farmbench/tools/registry/value-added-processing.ts:108-166`.
- **What:** an identical retried call consumes another slice of the raw lot, charges labour/energy again and mints a new `VAL-BATCH`. Nothing keys the call to the source lot, quantity or a client id.
- **Impact:** a retry after an ambiguous dispatch doubles consumption and cost; the prompt's "duplicate batch" failure mode has no rejection.
- **Fix:** accept an optional `clientBatchId` and persist it on the batch with a once-keyed ledger entry, or a `lastBatchKey = lineId:sourceLotId:consumedKg` guard returning `ALREADY_APPLIED`.
- **Regression scenarios:** positive - same `clientBatchId` twice leaves one batch and one cost posting; negative - two distinct ids on the same lot produce two legitimate batches.

## CL-06 - Medium - `sell_product` sells the first matching lot and has no lot selector

- **Where:** `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` (`markets.ts:179-180`, gate at `:228-239`).
- **What:** `state.inventory.find(productId === product && quantity > 0)` picks the first lot. If it is expired, the sale returns `EXPIRED_PRODUCT` even when a fresh lot of the same product exists; there is no `lotId` argument to choose another.
- **Impact:** agent friction and a misleading rejection; the prompt's recovery requirement is not met at this outlet.
- **Fix:** accept an optional `lotId`, or select the first lot that passes `finishedGoodSaleGate` and report the blocked lot ids with `dispose_expired_finished_good` as the enabling tool.
- **Regression scenarios:** positive - with one expired and one fresh lot, the sale settles the fresh one; negative - with only expired lots it still refuses and names the disposal tool.

## CL-07 - Medium - Oversized direct sale throws instead of rejecting

- **Where:** `src/farmbench/tools/registry/market-channels.ts#sell_direct` lot selection (`market-channels.ts:601-607` - finished goods skip the quantity filter), `src/farmbench/engine/markets.ts#sellSpotLot` (`markets.ts:1009-1011` throws `RangeError`).
- **What:** asking for more kg than the first finished lot holds reaches `sellSpotLot`, which throws `RangeError`; the dispatcher classifies an unexpected throw as `HARNESS_ERROR` rather than a domain rejection.
- **Impact:** a caller mistake is reported as a harness fault; no state changes, but the code is not specific or recoverable as required.
- **Fix:** before settlement, check `lot.quantity >= quantity` and return `INSUFFICIENT_INVENTORY` with `available` and `lotId`.
- **Regression scenarios:** positive - quantity 8 against a 5 kg lot returns `INSUFFICIENT_INVENTORY` with available 5; negative - quantity 5 still settles.

## CL-08 - Low - `sell_direct` schema admits `product_id`, the handler reads only `crop`/`cropId`

- **Where:** `market-channels.ts:474-476` (`stringArgAny(input, 'crop', 'cropId')`), schema keys from `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` (`:1216-1275`, includes `product_id`/`productId`).
- **What:** a provider-valid `product_id` argument is silently ignored (not echoed in `ignoredArgs`, which only covers price/grade keys).
- **Impact:** violates the ignored-argument policy; an agent using the product alias gets an `UNKNOWN_CHANNEL`/`INSUFFICIENT_INVENTORY` style failure with no hint.
- **Fix:** resolve `crop` as `stringArgAny(input, 'crop', 'cropId', 'product', 'productId')`, or narrow the generated schema for `sell_direct`.
- **Regression scenarios:** positive - `sell_direct {product_id: 'processed_cheese', ...}` resolves the same lot as `crop`; negative - a caller price is still ignored.

## CL-09 - Low - Raw lots carry `origin.herdId`, not `sourceHerdId`; the lineage helper is unused by processing

- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts:2055-2065` (writes `origin`, not `sourceHerdId`), `src/farmbench/engine/food-safety.ts#lotSourceHerdIds` (`:104-131`), `value-added-processing.ts:759-782`.
- **What:** the processing withdrawal probe reads only `source.sourceHerdId`; for collect-minted lots that is undefined, so the probe degrades to the species-wide fallback and the persisted withdrawal tick is the max over all herds. `lotSourceHerdIds` already resolves `origin.herdId` and the processed-from chain but is not called here.
- **Impact:** conservative, not a bypass; but a clean herd can be blocked by an unrelated herd's treatment, and the lineage seam is dead in this path.
- **Fix:** `const sourceHerdIds = lotSourceHerdIds(source, state.inventory)` in `processValueAddedBatch` (and the finished-good gate).
- **Regression scenarios:** positive - a treated herd's milk is blocked; negative - a clean herd's milk is not blocked by another herd's withdrawal.

## CL-10 - Low - Status/observation readout gaps

- **Where:** `src/farmbench/tools/registry/value-added-processing.ts:232-290`, `src/farmbench/engine/observe-alerts.ts#valueAddedObservation` (`:2188-2203`).
- **What:** a healthy finished lot has no `enablingTool` (the next action - sell or process another batch - is not named), finished-lot rows omit the batch's `sourceLotId`, and the observation section is counts only. Spoiled/flower lots do name tools.
- **Impact:** minor agent friction; the prompt's "next enabling tool" requirement is only partially met.
- **Fix:** add `enablingTool: 'sell_direct'` (and `sell_product` when available) for saleable lots, `process_value_added_batch` for idle capacity, and `sourceLotId` to the finished-lot row.
- **Regression scenarios:** positive - a fresh cheese lot reports `sell_direct` and its source lot; negative - a spoiled lot still reports `dispose_expired_finished_good`.

## CL-11 - Low - `assertValueAddedState` is shallow

- **Where:** `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState` (`invariants-extra.ts:941-993`).
- **What:** it checks caps, duplicate line/batch ids, day bounds, positive shelf life, boolean `spoiled` and the sequence high-water mark, but not that `batch.lineId` names an owned line, that `batch.kind` matches that line, that `batch.outputLotId`/`sourceLotId` exist, or that per-line processed kg stays within capacity.
- **Impact:** a malformed persisted batch can survive invariant checks.
- **Fix:** add the reference and capacity assertions using `valueAdded.lines` and `state.inventory`.
- **Regression scenarios:** positive - a batch naming a missing line throws; negative - a well-formed batch passes.

## CL-12 - Medium - `sell_structure` can decapitalise an owned line while leaving the line record

- **Where:** `src/farmbench/tools/registry/structures.ts#structuresToolEntries` `sell_structure` (`structures.ts:176-215`), `#structureInUse` (`:56-130`); line structures created at `value-added-processing.ts:684-697`.
- **What:** the processing line is a `structures[]` entry, so `sell_structure` accepts it (it is not inventory, a perennial block, a herd house or a laid-up machine). The sale removes the NAV entry and pays cash, but `extendedSystems.valueAdded.lines` keeps the line: processing continues at full capacity with no capital, and a rebuild is refused with `ALREADY_INSTALLED`.
- **Impact:** state inconsistency and an economic exploit (recover capital and keep the production capability).
- **Fix:** in `structureInUse`, detect structures whose id matches a value-added or post-harvest line and refuse with `PRECONDITION_FAILED`/`LINE_IN_USE` and a decommission tool; or make the sale remove the line record atomically.
- **Regression scenarios:** positive - selling an unrelated barn still works; negative - selling a live cheese-line structure is refused and posts nothing.

## Severity summary

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 2 | CL-01, CL-02 |
| Medium | 6 | CL-03, CL-04, CL-05, CL-06, CL-07, CL-12 |
| Low | 4 | CL-08, CL-09, CL-10, CL-11 |
