# Findings and fixes - flower grading line

Fresh ids for this run. All findings are source-verified; none is a runtime result. The prompt's premise that no flower grading line and no florist grades exist is stale: `POSTHARVEST_LINES.flower_grading` and the `FLOWER_GRADES` ladder are in current source.

## FG-01 - High - The `flower_grading_line` identity and its stage structure are absent

- **Where:** `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (`value-added-processing.ts:56-197`); the only flower bench is `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES.flower_grading` (`postharvest.ts:90-101`).
- **What:** there is no value-added `flower_grading_line`; the bench declares no grade -> cool -> pack stages, has no bunch capacity and no per-batch stage cost. The three capabilities live in four seams (harvest grade evaluation, cooler infrastructure, grading bench, bouquet line).
- **Impact:** the named entity in the prompt does not exist as an addressable line; an agent cannot discover or reason about it as one thing.
- **Fix:** either (a) add `flower_grading_line` to `PROCESSING_LINES` with `inputProductId: 'flower'`, `capacityKgPerDay` derived from a published bunches-per-day figure, `grade: 'florist_a'`, and stage state on `ProcessingLineState` (graded/cooled/packed) consumed by `processValueAddedBatch`; or (b) extend `PostharvestLineState` with the same stage fields and keep the bench id. Register the build in the same entry group and route `postharvest.ts#processHarvestLot` for cut-flower lots.
- **Regression scenarios:** positive - building the line exposes exactly one tool entry and a status readout with its stages; negative - a second build of the same kind is refused `ALREADY_INSTALLED`.

## FG-02 - High - The grading bench does not grade, and accepts cull

- **Where:** `postharvest.ts#processHarvestLot` (`:583-586`); profile (`:90-101`); harvest grader `flower-quality.ts#flowerHarvestGrade` (`:56-79`).
- **What:** for flower lots the bench copies `lot.grade ?? snapshot.grade ?? 'florist_c'`; its own `grade: 'florist_a'` is never applied and no sorting occurs. A `cull` lot is accepted, charged labour, and returns as `cull` (plus a 15% value premium that can never be realized at a premium outlet).
- **Impact:** the advertised grading capability is dead at the line; labour is wasted on unsellable output.
- **Fix:** at intake refuse `cull` (`CULL_LOT` with a disposal enabling tool); at the bench, recompute the grade from persisted stem quality (reuse `flowerHarvestGrade` on the persisted snapshot) and persist it on the output instead of copying.
- **Regression scenarios:** positive - a `florist_b` lot is re-sorted to the grade implied by its persisted snapshot; negative - a cull lot is refused without posting labour.

## FG-03 - High - Expired graded flower lots are accepted by value-added processing

- **Where:** `value-added-processing.ts#processValueAddedBatch` (`:735-758`); graded lifecycle `postharvest.ts:590-593`, `:676-742`; gate `value-added-processing.ts#gradedLotSaleGate` (`:444-470`).
- **What:** a `-GRADED` flower lot past its 7-day shelf life (written down 60%, stamped `gradedSpoiled`) can be processed into a bouquet/wreath/dried-flower finished good with a fresh 10-365 day shelf life.
- **Impact:** expiry laundering; the dated life is bypassed by the one outlet that reprices it upward.
- **Fix:** at the top of `processValueAddedBatch`, refuse graded lots that are spoiled or past `gradedAt + gradedShelfLifeDays` (`EXPIRED_PRODUCT`), or reuse `gradedLotSaleGate`.
- **Regression scenarios:** positive - a fresh graded bunch lot still processes; negative - a spoiled graded lot is refused non-destructively.

## FG-04 - High - Labour cost divides a per-minute rate by 60

- **Where:** `postharvest.ts#processHarvestLot` (`:527-531`, rate `POSTHARVEST_LABOUR_CENTS_PER_MINUTE = 30` at `:193`) and `value-added-processing.ts#processValueAddedBatch` (`:847-852`, rate `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25` at `:404`).
- **What:** both charge `(minutes x rate) / 60`, i.e. the per-minute rate as if it were per-hour. `DIRECT_LABOUR_CENTS_PER_HOUR = 1,800` divides by 60 because it is per hour.
- **Impact:** 60x understated labour; the bench looks positive (+248.7c/kg) when at the stated rate it is negative (-93.3c/kg).
- **Fix:** remove `/ 60` in both files (or rename the constants to per-hour).
- **Regression scenarios:** positive - 1 kg through the bench charges 360c labour; negative - a caller cost argument cannot lower it.

## FG-05 - Medium - Cooling and packing are not steps of the line; the bouquet is a sibling line

- **Where:** `postharvest.ts:427-663` (bench has no cool/pack stage or packaging), `infrastructure-assets.ts:370-481` (cooler), `storage.ts:1750-1800` (`hold_flowers`), `value-added-processing.ts:158-170` (bouquet), `:854-856` (packaging only in the value-added processor).
- **What:** cooling is separate infrastructure and holding; packing exists only as the value-added `packaged` flag; the bouquet is a separate owned line.
- **Impact:** the "grade -> cool -> pack (-> bouquet)" pipeline is not one line and has no shared state or capacity.
- **Fix:** add stage state to the line (FG-01) and let the bench consume the cooler's persisted setpoints and a packaging option with posted consumable cost.
- **Regression scenarios:** positive - a packed bunch carries its pack cost and a shelf-life bonus in the batch record; negative - packing a cull cannot raise its grade.

## FG-06 - Medium - Capacity is kg/day rather than bunches, and intake records no cut date or stem measurement

- **Where:** `postharvest.ts:90-101` (`capacityKgPerDay: 300`), `:493-520`; `kgToLotUnit` (`:276-280`); output stamps (`:583-596`).
- **What:** a bunch line is metered in kilograms, converted from catalog net weight, and floors to whole bunches. The output carries the source lot id and copied storage quality, but no cut date of its own and no stem measurement at the line.
- **Impact:** opaque capacity math for agents thinking in bunches; a nearly exhausted capacity can reject a single bunch with `CAPACITY_EXCEEDED`.
- **Fix:** publish capacity in bunches (or both) and record `cutDay`/stem length at intake.
- **Regression scenarios:** positive - capacity readout is in bunches and matches the bunch ledger; negative - an over-capacity deposit is still refused specifically.

## FG-07 - Medium - The line gates no downstream sale

- **Where:** `market-channels.ts#sell_direct` flower path (`:790-800`); `registry.ts#availableToolsForState` (`:950-977`).
- **What:** a raw cut-flower lot can be sold directly as long as a serviceable cooler exists; no graded/packed check is made. The bench can be built and never used.
- **Impact:** the line is optional decoration rather than part of the sale loop.
- **Fix:** in `availableToolsForState`/`sell_direct`, require a graded or packed stamp for florist-demand channels (keep a cull/raw outlet), and name `process_harvest_lot` as the enabling tool in the rejection.
- **Regression scenarios:** positive - a graded bunch sells to the florist channel; negative - a raw bunch is redirected to the bench or a raw channel.

## FG-08 - Medium - Three expiry clocks are not reconciled, and the graded expiry is not enforced at spot/elevator

- **Where:** vase life `flower-quality.ts:153-207`; graded 7-day stamp `postharvest.ts:676-742`; batch shelf life `value-added-processing.ts:1029-1138`; graded gate only at `market-channels.ts:851` and `community.ts:437`.
- **What:** the same lot can be fresh by vase life, expired by the graded stamp and (if processed) on another batch clock. `sell_spot`/`settle_elevator` never read the graded stamp.
- **Impact:** inconsistent expiry truth and an expired-lot sale path.
- **Fix:** one expiry authority per lot family (derive vase-life expiry from the grade snapshot), and enforce the graded stamp at every outlet (see PH-01 in the post-harvest audit).
- **Regression scenarios:** positive - an expired graded lot is refused at spot and direct; negative - a fresh lot with a short vase life still reports both clocks consistently.

## FG-09 - Medium - `sell_structure` can decapitalise a live line

- **Where:** `structures.ts#sell_structure` (`:176-215`), `#structureInUse` (`:56-130`); line structure `postharvest.ts:411-424`, `value-added-processing.ts:684-697`.
- **What:** the line's structure is sellable; the sale pays cash and removes NAV, but the line record persists and keeps processing at full capacity; a rebuild is refused `ALREADY_INSTALLED`.
- **Impact:** state inconsistency and an economic exploit.
- **Fix:** refuse in `structureInUse` when the structure id backs a post-harvest/value-added line, with a decommission enabling tool; or remove the line atomically.
- **Regression scenarios:** positive - an unrelated barn sells; negative - the bench structure is refused.

## FG-10 - Medium - Oversized direct sale throws; `sell_product` blocks behind the first lot

- **Where:** `market-channels.ts:601-607`, `markets.ts:1009-1011`; `markets.ts:179-180`, `:228-239`.
- **What:** a quantity above the first finished lot's quantity raises a `RangeError` classified as `HARNESS_ERROR`; `sell_product` picks the first matching lot and returns `EXPIRED_PRODUCT` even when a fresh lot exists, with no `lotId` selector.
- **Impact:** caller mistakes presented as harness faults; stranded fresh inventory.
- **Fix:** pre-check quantity and return `INSUFFICIENT_INVENTORY`; accept `lotId` or select the first lot passing the gate.
- **Regression scenarios:** positive - oversized request returns a domain rejection and a fresh lot sells behind a spoiled one; negative - expired-only inventory still refuses.

## FG-11 - Low - Dead line condition and shallow invariants

- **Where:** `postharvest.ts:133`, `:378`, `:442`; `invariants-extra.ts:941-993`.
- **What:** `conditionPct` is written once at 100 and never updated, so the failed-line guard is unreachable and resale never changes; invariants do not check batch-to-line/lot references.
- **Impact:** cosmetic maintenance state; malformed persisted batches can pass.
- **Fix:** wear on processed kg plus a repair path; add reference assertions to `assertValueAddedState`.
- **Regression scenarios:** positive - processing degrades condition and capacity; negative - a batch naming a missing line throws.

## FG-12 - Low - No idempotency key on the bench pass

- **Where:** `postharvest.ts:483-520`, `:565-578`.
- **What:** a retried call on a partially consumed lot grades more of it into a second lot.
- **Impact:** bounded double-spend of labour and capacity.
- **Fix:** optional `clientBatchId` carried into the graded id or a once-keyed premium posting.
- **Regression scenarios:** positive - same client id twice yields one lot; negative - distinct ids yield two.

## FG-13 - Low - `sell_direct` schema admits `product_id`, handler reads `crop`/`cropId`

- **Where:** `market-channels.ts:474-476`; `input-schema-fallbacks.ts:1216-1275`.
- **What:** `product_id` is silently ignored.
- **Impact:** ignored-argument policy violation.
- **Fix:** resolve `product`/`productId` as a `crop` alias, or narrow the schema.
- **Regression scenarios:** positive - `product_id` resolves the same lot; negative - caller price still ignored.

## FG-14 - Low - Status readouts omit grade counts and holding conditions

- **Where:** `crop-animal-expansion.ts:136-200`; `tools/registry/value-added-processing.ts:167-295`.
- **What:** neither status tool summarises the florist grade distribution or the cooler's setpoints; healthy lots have no next-tool hint.
- **Impact:** agent must inspect raw lots to decide grade/hold/sell.
- **Fix:** add `gradeCounts` and `holding` to the readouts and `sell_direct`/`process_harvest_lot` hints.
- **Regression scenarios:** positive - the readout shows counts by grade; negative - spoiled lots still name disposal.

## Severity summary

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 4 | FG-01, FG-02, FG-03, FG-04 |
| Medium | 6 | FG-05, FG-06, FG-07, FG-08, FG-09, FG-10 |
| Low | 4 | FG-11, FG-12, FG-13, FG-14 |
