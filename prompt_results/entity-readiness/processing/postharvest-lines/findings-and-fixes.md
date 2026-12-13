# Findings and fixes - postharvest lines

Fresh ids for this run. All findings are source-verified; none is a runtime result.

## PH-01 - High - Graded-lot expiry is enforced only at `sell_direct`/community, not at spot/elevator/logistics

- **Where:** `value-added-processing.ts#gradedLotSaleGate` (`:444-470`), used at `market-channels.ts:851-870` and `community.ts:437-457`; `postharvest.ts#advancePostharvestNight` stamps `gradedSpoiled` (`:676-742`); `markets.ts#sellSpotLot` (`:940-1110`) and `market-system.ts` sale-ticket path (`:1611-1623`) do not read the graded stamps.
- **What:** an expired graded potato lot (value written down 60%, stamped `gradedSpoiled`) is still an ordinary kg potato lot for `sell_spot`, `settle_elevator` and haul/logistics. `grep gradedSpoiled` finds readers only in the graded gate, observation and the post-harvest module.
- **Impact:** the dated shelf life is not enforced at every outlet; expired produce can still be sold. Contradicts the "single graded gate shared by spot, elevator, logistics and Night" premise in the prompt notes.
- **Fix:** call `gradedLotSaleGate` (or a shared `gradedLotSettlementBlock`) from `sellSpotLot`/the elevator ticket path and from `lotConsumptionBlock`, so every outlet reads the same persisted stamps.
- **Regression scenarios:** positive - a fresh graded lot sells at spot; negative - an expired `-GRADED` lot is refused at spot and elevator with `EXPIRED_PRODUCT` and the disposal tool named.

## PH-02 - High - Labour cost divides a per-minute rate by 60

- **Where:** `postharvest.ts#processHarvestLot` (`:527-531`), `POSTHARVEST_LABOUR_CENTS_PER_MINUTE = 30` (`:193`); same pattern in `value-added-processing.ts:847-852`.
- **What:** `(minutesPerKg * kg * 30) / 60` charges 0.5c per labour-minute, i.e. 30c/hour instead of 30c/minute. `DIRECT_LABOUR_CENTS_PER_HOUR = 1,800` shows only per-hour rates divide by 60.
- **Impact:** 60x understated labour; the post-harvest lines look profitable when they are not.
- **Fix:** remove `/ 60` in both files (or rename the constants to per-hour).
- **Regression scenarios:** positive - 1 kg through wash_pack charges 24c labour; negative - a caller cost/labour argument cannot lower it.

## PH-03 - High - Expired/spoiled graded lots are accepted by value-added processing

- **Where:** `value-added-processing.ts#processValueAddedBatch` (`:735-758`); graded lifecycle `postharvest.ts:590-593`, `:676-742`.
- **What:** the canning/freezing (and flower) lines accept a `-GRADED` lot by product id even after it expired and was stamped spoiled, minting a fresh finished good with a long shelf life.
- **Impact:** expiry laundering across the post-harvest/value-added boundary.
- **Fix:** refuse graded lots that are spoiled or past `gradedAt + gradedShelfLifeDays` with `EXPIRED_PRODUCT` (or reuse `gradedLotSaleGate`).
- **Regression scenarios:** positive - a fresh graded lot still processes; negative - a spoiled graded lot is refused non-destructively.

## PH-04 - Medium - The flower grading bench preserves the source grade instead of sorting it

- **Where:** `postharvest.ts#processHarvestLot` (`:583-587`), `POSTHARVEST_LINES.flower_grading` (`:91-101`).
- **What:** for flower lots the output grade is `lot.grade ?? snapshot.grade ?? 'florist_c'`; the line's own `grade: 'florist_a'` is never applied and no a/b/c sorting happens at the bench. Grading occurs at harvest (`flower-quality.ts#flowerHarvestGrade`, `:56-79`).
- **Impact:** a "grading bench" does not grade; bunches keep whatever grade they arrived with, and a cull can be run through the line (and pay a premium) only to remain unsaleable at premium outlets.
- **Fix:** refuse a cull at intake (`CULL_LOT`), and either rename the line to a packing bench or implement a persisted stem-quality sort at the bench.
- **Regression scenarios:** positive - a mixed florist_b bunch lot is sorted to its persisted grade; negative - a cull lot is refused at intake rather than consuming labour.

## PH-05 - Medium - The value premium does not cover labour at catalog produce prices

- **Where:** `POSTHARVEST_LINES` premium/labour bands (`postharvest.ts:45-102`), labour charge (`:527-531`).
- **What:** the premium is a percentage of lot value while labour is a fixed per-kg charge. Break-even input values are 143.2c/kg (wash_pack), 92.6 (hydro), 106.1 (forced air), 61.6 (grader). Potato is 26.455c/kg, pumpkin 8.818c/kg, sugar beet 4.8c/kg.
- **Impact:** every line loses money on the catalog's bulk produce at the named labour rate; only high-value crops clear it.
- **Fix:** calibrate the premium bands (or the labour minutes) against the catalog crop values, or publish the minimum viable lot value in the tool description.
- **Regression scenarios:** positive - a high-value crop lot yields a positive net premium; negative - a 26c/kg potato lot reports the negative net in the result rather than hiding it.

## PH-06 - Medium - Line condition is dead state

- **Where:** `postharvest.ts#PostharvestLineState.conditionPct` (`:133`), written 100 at build (`:378`), read at `:442`, never updated.
- **What:** no wear, breakdown or maintenance path changes the line's condition, so the serviceability check never fires and resale value is static.
- **Impact:** maintenance has no consequence; the state field is cosmetic.
- **Fix:** wear on processed kg (like `applyMachineWear`), a repair path, and condition-driven capacity/resale.
- **Regression scenarios:** positive - processing degrades condition and lowers capacity; negative - a repaired line returns to full capacity.

## PH-07 - Low - No idempotency key on `process_harvest_lot`

- **Where:** `postharvest.ts:483-520`, `:565-578`.
- **What:** a retried call on a partially consumed raw lot grades more of it into a second `-GRADED` lot; nothing keys the call.
- **Impact:** bounded double-spend of labour and capacity on retry.
- **Fix:** optional `clientBatchId` echoed in the graded id or a once-keyed premium posting.
- **Regression scenarios:** positive - same client id twice yields one graded lot; negative - distinct ids yield two.

## PH-08 - Low - Prompt/symbol drift for this seam

- **Where:** prompt stages 2-5 versus `crop-animal-expansion.ts:70-134`, `postharvest.ts:355-663`.
- **What:** the prompt names `buildProcessingLine`, `processValueAddedBatch`, `VAL-LOT`/`VAL-BATCH`, integer kilograms and `finishedGoodPriceCentsPerKg`, but the post-harvest seam uses `buildPostharvestLine`, `processHarvestLot`, `-GRADED` ids, preserved product/unit and `gradedLotPriceCentsPerKg`.
- **Impact:** documentation drift only; the implemented seam is complete.
- **Fix:** update the prompt/spec text to the post-harvest vocabulary.

## PH-09 - Low - Two day-key formats across sibling seams

- **Where:** `postharvest.ts:437` uses `${yearIndex}:${day}`; `value-added-processing.ts:783` uses `${yearIndex}-${day}`.
- **What:** the capacity ledgers of the two processing seams use different key formats.
- **Impact:** cosmetic/internal; both parse correctly in their own module, but a shared reader would misparse.
- **Fix:** one shared day-key helper.

## PH-10 - Low - `sell_direct` schema admits `product_id`, handler reads `crop`/`cropId`

- **Where:** `market-channels.ts:474-476`; `input-schema-fallbacks.ts:1216-1275`.
- **What:** `product_id` is silently ignored.
- **Impact:** ignored-argument policy violation.
- **Fix:** resolve `product`/`productId` as a `crop` alias, or narrow the schema.

## PH-11 - Medium - `sell_structure` can decapitalise an owned line while leaving the line record

- **Where:** `src/farmbench/tools/registry/structures.ts#structuresToolEntries` `sell_structure` (`structures.ts:176-215`), `#structureInUse` (`:56-130`); line structure at `postharvest.ts:411-424`.
- **What:** the post-harvest line's structure is sellable; the sale removes NAV and pays cash, but `extendedSystems.postharvest.lines` persists, so processing continues at full capacity with no capital and a rebuild is refused `ALREADY_INSTALLED`.
- **Impact:** state inconsistency and an economic exploit.
- **Fix:** have `structureInUse` refuse structures that back a post-harvest or value-added line (or remove the line atomically on sale).
- **Regression scenarios:** positive - an unrelated barn still sells; negative - a live wash/pack structure is refused and posts nothing.

## Severity summary

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 3 | PH-01, PH-02, PH-03 |
| Medium | 4 | PH-04, PH-05, PH-06, PH-11 |
| Low | 4 | PH-07, PH-08, PH-09, PH-10 |
