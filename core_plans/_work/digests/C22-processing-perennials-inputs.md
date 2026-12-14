# Digest C22 - processing-perennials-inputs
Scope: 24 audits (7 processing lines, 5 perennial blocks, 3 input products, 9 input catalogs). Severity totals: C0 H36 M96 L125 I0.
Audits digested: butter-line, canning-line, cheese-line, curing-line, flower-grading-line, freezing-line, postharvest-lines, apple-orchard, cherry-orchard, peach-orchard, strawberry-planting, vineyard-grape, diesel, mineral-mix-species-safety, tmr-ration, biochar, biologicals, compost, crop-protection, flower-seed-and-plugs, lime, nitrogen-fertilizer, phosphate-potash, seed-and-varieties

## Clusters
### K1. Labour rate is charged per-hour instead of per-minute across every processing line (H7; 7 findings across 7 audits)
- Root cause: Both processing engines compute labour as `(kg * minutesPerKg * CENTS_PER_MINUTE) / 60`, treating a per-minute constant as per-hour; the sibling direct-labour constant is per-hour and legitimately divides by 60, so one unit convention is applied to two different units.
- Modules/files: `value-added-processing.ts#processValueAddedBatch` (`:847-852`), `#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` (`:404`); `postharvest.ts#processHarvestLot` (`:527-531`), `#POSTHARVEST_LABOUR_CENTS_PER_MINUTE` (`:193`).
- Representative findings: `entity-readiness/processing/butter-line#BL-01` - Labour cost divides a per-minute rate by 60; `entity-readiness/processing/canning-line#CN-01`; `entity-readiness/processing/flower-grading-line#FG-04`; `entity-readiness/processing/postharvest-lines#PH-02`.
- Fix sketch: drop `/ 60` in both expressions (or rename both constants to `..._CENTS_PER_HOUR` and align with the direct-labour convention); keep one unit authority asserted by a test.
- Acceptance: positive - 1 kg milk on butter charges 225c labour (cheese 450c, curing 550c, canning 350c); negative - a caller `labourCents` argument cannot lower the charge.
- Priority: P0 - understates cost and overstates book value on every line; several lines flip from loss to profit, so all downstream economics are wrong until fixed.

### K2. Domain rejection codes returned by handlers are absent from the result-code union, so the dispatcher scores them as HARNESS_ERROR (H6 M1 L3; 10 findings across 7 audits)
- Root cause: `tool-codes.ts` does not register codes the engines already return (`OUT_OF_WINDOW`, `LIME_AGRONOMIC_WINDOW_CLOSED`, `RATE_ABOVE_MAX`, `LABEL_RATE_EXCEEDED`, `INCOMPLETE_TICKET`, latent `MISSING_INVENTORY`), and `dispatcher.ts:1495-1512` converts unknown handler codes into `HARNESS_ERROR` while recording them in `session.harnessErrors`.
- Modules/files: `src/farmbench/tools/tool-codes.ts`; `src/farmbench/runner/dispatcher.ts:1495-1512`; producers `soil-amendments.ts:102-111,235-237,290-292`, `registry-work-order-lime.ts:169-175`, `registry-work-orders.ts:1304-1320,1936-1948`, `application-constraints.ts:1142`.
- Representative findings: `entity-readiness/inputs/biochar#B-1` - OUT_OF_WINDOW unregistered; `entity-readiness/inputs/lime#L-8` - LIME_AGRONOMIC_WINDOW_CLOSED unregistered; `entity-readiness/inputs/nitrogen-fertilizer#N-11` - RATE_ABOVE_MAX unregistered; `entity-readiness/inputs/crop-protection#PRO-2` - INCOMPLETE_TICKET unregistered.
- Fix sketch: register every produced code in `TOOL_RESULT_CODES`/`DOMAIN_REJECTION_CODES` (or return `VALIDATION_ERROR`/`STAGE_WINDOW` with the same structured data); add a test that every `code:` literal reachable from a handler is registered.
- Acceptance: positive - 251 lb N/ac returns `rejected` with `RATE_ABOVE_MAX` and `harness:false`; negative - 250 lb/ac is accepted and no harness error is recorded.
- Priority: P0 - ordinary agent mistakes are attributed to the harness, corrupting scoring and failure attribution in 7 audits.

### K3. Expired/spoiled graded postharvest lots are laundered into fresh long-shelf-life processed goods, and graded expiry is not enforced at every outlet (H5 M1; 6 findings across 6 audits)
- Root cause: `processValueAddedBatch` accepts a `-GRADED` lot by product id without checking the graded stamp, so a lot written down and stamped `gradedSpoiled` mints a fresh finished lot; separately `sellSpotLot`/elevator/logistics never read the graded stamps, and vase-life, graded and batch clocks disagree.
- Modules/files: `value-added-processing.ts#processValueAddedBatch` (`:735-758`), `#gradedLotSaleGate` (`:444-470`); `postharvest.ts` (`:590-593`, `:676-742`); `markets.ts#sellSpotLot` (`:940-1110`); `market-system.ts:1611-1623`; `market-channels.ts:851`, `community.ts:437`.
- Representative findings: `entity-readiness/processing/canning-line#CN-03` - expired graded lots accepted as raw input; `entity-readiness/processing/freezing-line#FZ-03`; `entity-readiness/processing/flower-grading-line#FG-03`; `entity-readiness/processing/postharvest-lines#PH-01` - graded expiry not enforced at spot/elevator.
- Fix sketch: at the top of `processValueAddedBatch`, refuse `isGradedLotId(source.id)` lots that are spoiled or past `gradedAt + gradedShelfLifeDays` with `EXPIRED_PRODUCT`; call `gradedLotSaleGate` (or a shared `gradedLotSettlementBlock`) from `sellSpotLot`, the elevator ticket path and `lotConsumptionBlock`; derive one expiry authority per lot family.
- Acceptance: positive - a fresh graded lot still processes and sells at spot; negative - a spoiled graded lot is refused non-destructively at processing, spot and elevator with the disposal tool named and the lot unchanged.
- Priority: P0 - converts unsaleable expired inventory into premium goods; compliance and economic exploit.

### K4. The two finished-good outlets disagree: `sell_direct` settles at book value and applies a 5% unknown-grade haircut, so the direct premium is unreachable (H5 M5; 10 findings across 5 audits)
- Root cause: `sell_direct` passes `valueCents` into `settledLotPriceCents`, making payable `min(book per unit, quote)`, while `sell_product` pays the register; processing grades (`artisan`, `preserved`, `frozen`, `cured`) are absent from `GRADE_DISCOUNTS`, so the direct path also takes the default 5% haircut.
- Modules/files: `market-channels.ts#sell_direct` `settledPricing` (`:1130-1160`), `#finishedGoodSaleGrade` (`:148-160`); `market-sale-paths.ts#settledLotPriceCents` (`:666-690`); `grade-discounts.ts#GRADE_DISCOUNTS` (`:26-74`, default `:84`); `markets.ts#sellFinishedGoodLot` (`:171-262`).
- Representative findings: `entity-readiness/processing/butter-line#BL-02` - direct settlement capped at book; `entity-readiness/processing/cheese-line#CL-02`; `entity-readiness/processing/butter-line#BL-03` - artisan grade missing from discounts; `entity-readiness/processing/canning-line#CN-04`.
- Fix sketch: for finished goods omit `valueCents` when calling `settledLotPriceCents` (as the flower-grade branch does at `:1180-1190`) or add an explicit `bookValueIsCostBasisOnly` input; add the processing grades to `GRADE_DISCOUNTS` at 0 (or map them to `A`); keep the engine register as the sole ceiling and never accept a caller price.
- Acceptance: positive - book 7,918.8c/kg with an 8,075c/kg quote settles 8,075c/kg; negative - `cull` still takes 0.65 and a caller `priceCentsPerKg` of 99,999 is echoed as ignored.
- Priority: P1 - economic loss/exploit on every direct sale, and it masks losses when the register is below cost.

### K5. `sell_structure` can sell the structure that backs a live processing line, recovering capital while the line keeps producing (M7; 7 findings across 7 audits)
- Root cause: `structureInUse` does not recognise value-added/post-harvest line structures, so a sale pays cash and removes NAV while `extendedSystems.valueAdded.lines`/`postharvest.lines` persists; a rebuild is then refused `ALREADY_INSTALLED`.
- Modules/files: `structures.ts#structuresToolEntries` `sell_structure` (`:176-215`), `#structureInUse` (`:56-130`); line structures `value-added-processing.ts:684-697`, `postharvest.ts:411-424`.
- Representative findings: `entity-readiness/processing/butter-line#BL-12`; `entity-readiness/processing/flower-grading-line#FG-09`; `entity-readiness/processing/postharvest-lines#PH-11`; `entity-readiness/processing/cheese-line#CL-12`.
- Fix sketch: in `structureInUse`, refuse any structure id that backs a value-added or post-harvest line (`LINE_IN_USE`/`PRECONDITION_FAILED`) and name a decommission tool; or remove the line record atomically on sale.
- Acceptance: positive - an unrelated barn still sells; negative - a live butter-line structure is refused and posts nothing.
- Priority: P1 - state inconsistency plus a repeatable capital-recovery exploit.

### K6. Four provider-facing perennial block tools omit `field_id` from their generated schemas (H5; 5 findings across 5 audits)
- Root cause: `prune_perennial_block`, `harvest_perennial_block`, `record_block_yield` and `remove_perennial_block` declare no `inputSchema`; the fallback mutation-key filter keeps only words in the tool name/description, none of which says "field", so `field_id`/`fieldId` is dropped even though every handler reads it.
- Modules/files: `registry/perennial-blocks.ts#perennialBlockToolEntries` (`:238-271`, `:334-374`, `:394-433`, `:434-457`); `tools/registry.ts#fallbackInputSchema` (`:390-421`), `#mutationToolArgKeys` (`:347-372`), `#exportToolSchemas` (`:1052-1084`); `tools/input-schema-fallbacks.json`.
- Representative findings: `entity-readiness/perennial/apple-orchard#H-01`; `entity-readiness/perennial/cherry-orchard#H-01`; `entity-readiness/perennial/strawberry-planting#H-01`; `entity-readiness/perennial/vineyard-grape#H-01`.
- Fix sketch: give each entry an explicit `inputSchema` mirroring `thin_perennial_fruit` (`:281-308`) with `fieldId`, `field_id`, `dry_run`, and add `['fieldId','field_id']` to `REQUIRED_TOOL_ARGS`.
- Acceptance: positive - each exported schema contains `field_id` and a valid field call reaches the handler; negative - a call without a field argument fails `VALIDATION_ERROR` with `/field_id`, not `UNKNOWN_FIELD`.
- Priority: P1 - a schema-conformant provider cannot address a block for prune/harvest/record/remove; for strawberry harvest is the in-year revenue path.

### K7. The flower grading line is not an integrated line: no addressable identity/stages, no sorting, accepts cull, gates no sale (H2 M4; 6 findings across 2 audits)
- Root cause: flower grading is spread over harvest grading, cooler holding, a postharvest bench and a separate bouquet line; the bench copies the incoming grade instead of applying its own, accepts cull, is metered in kg rather than bunches, and no sale requires a graded/packed stamp.
- Modules/files: `value-added-processing.ts#PROCESSING_LINES` (`:56-197`); `postharvest.ts#POSTHARVEST_LINES.flower_grading` (`:90-101`), `#processHarvestLot` (`:583-596`); `flower-quality.ts#flowerHarvestGrade` (`:56-79`); `market-channels.ts#sell_direct` flower path (`:790-800`); `registry.ts#availableToolsForState` (`:950-977`).
- Representative findings: `entity-readiness/processing/flower-grading-line#FG-01` - line identity/stages absent; `entity-readiness/processing/flower-grading-line#FG-02` - bench does not grade and accepts cull; `entity-readiness/processing/flower-grading-line#FG-07` - line gates no downstream sale; `entity-readiness/processing/postharvest-lines#PH-04`.
- Fix sketch: add `flower_grading_line` to `PROCESSING_LINES` with stage state (graded/cooled/packed) consumed by `processValueAddedBatch`, or extend `PostharvestLineState`; refuse cull at intake; re-sort from persisted stem quality; require a graded/packed stamp for florist-demand channels; publish capacity in bunches and record cut day/stem length.
- Acceptance: positive - a `florist_b` lot is re-sorted to the grade implied by its persisted snapshot and a packed bunch carries pack cost and shelf-life bonus; negative - a cull lot is refused without posting labour and a raw bunch is redirected to the bench.
- Priority: P1 - the advertised grading capability is dead and the line is optional decoration.

### K8. Refuelling can destroy litres, crash on fractional shortfalls and silently truncate overfill (H2 M2 L1; 5 findings across 1 audit)
- Root cause: the winter-swap path charges for litres but writes the tank back to its old level when full; tank levels are fractional while `fuelDeliveryCostCents` requires a safe integer and throws; the overfill result from `refuelTank` is never requested; burn is priced with the delivery fee and bulk tier.
- Modules/files: `machinery-logistics.ts` (`:932-950`, `:982-998`, `:1034`, `:1052`, `:1064-1067`, `:1103-1108`, `:1310`); `fuel-pricing.ts:46-48`; `machinery.ts#refuelTank:668-681`, `#deliveredFuelPriceCentsPerL:1439-1450`, `TANK_OVERFILL_CODE:635`; `scheduler/index.ts#postWorkOrderCosts:2042-2084`.
- Representative findings: `entity-readiness/input/diesel#D-01` - full-tank winter swap destroys fuel; `entity-readiness/input/diesel#D-02` - fractional shortfall throws; `entity-readiness/input/diesel#D-03` - overfill silently truncated; `entity-readiness/input/diesel#D-04` - burn priced as delivery.
- Fix sketch: refuse a winter swap on a full tank (`TANK_FULL`, `enablingTool: refuel`) or model the drain explicitly; `Math.ceil` delivery litres once at the boundary and keep the tank write exact; call `refuelTank(..., true)` and return `TANK_OVERFILL`/`PARTIAL_FILL` with accepted and rejected litres; price burn at the shared quote, not the delivery tier.
- Acceptance: positive - a 100.5 L tank refuelled 200 L schedules a delivery with no throw and reports overflow, and a 1,200 L burn is valued at the quote; negative - a half-full tank with winter grade fills to capacity and stamps `winterDiesel`.
- Priority: P1 - silent fuel loss and a HARNESS_ERROR on an ordinary refuel.

### K9. TMR ration accounting rewards actions rather than nutrition (H1 M5; 6 findings across 1 audit)
- Root cause: the abrupt-switch penalty trusts a caller `transitionDays`, a bare TMR label beside its four components still scores 0.75, one identity covers bought and mixed TMR with a bypassable null supplier, mixed TMR is charged maximum grain-sorting waste, the 7-day top-dress is stamped by `mix_tmr` and any label feed, and ration quality never moves milk fat/protein.
- Modules/files: `registry-livestock.ts` (`:689-696`, `:816-828`, `:933-996`); `livestock-ration.ts` (`:255-267`, `:425-472`, `#sortingWastePct:775-781`); `registry/inputs.ts` (`:179-186`, `:1105-1159`); `input-market.ts:623-633`; `livestock-tick-helpers.ts:527-532`; `dairy-operations.ts#deriveMilkComponents:1190-1223`.
- Representative findings: `entity-readiness/input/tmr-ration#TMR-01` - caller transition evades penalty; `entity-readiness/input/tmr-ration#TMR-02` - complete mix scored 0.75; `entity-readiness/input/tmr-ration#TMR-04` - 25% sorting waste; `entity-readiness/input/tmr-ration#TMR-05` - top-dress stamped without feeding.
- Fix sketch: derive transition from persisted step-down history; score a bare label plus all four components as complete; split `tmr-ration-bagged` from mixed `tmr-ration` or refuse ordering a null-supplier product; use persisted `grainSharePct` for sorting waste; stamp `fedTMRUntil` only on a complete feed; add a bounded ration-quality term to milk components.
- Acceptance: positive - a mixed lot with `grainSharePct: 60` gets zero sorting waste and a complete TMR raises the settlement multiplier; negative - a same-day full swap with `transitionDays: 7` still triggers `ACIDOSIS_RISK` and the Night penalty.
- Priority: P1 - the dairy economy can be gamed and a complete ration is punished.

### K10. Soil amendment records can never be pruned, one path bypasses the cap, and settlement ignores partial stock (H1 M3 L12; 16 findings across 3 audits)
- Root cause: amendment records are append-only and the six-record cap is checked before expiry pruning, so six lifetime applications permanently disable a field; the prepaid planting path appends without the cap and can make the invariant throw; settlement ignores partial inventory, keeps a duplicate profile price, and has no acre/zone scoping.
- Modules/files: `soil-amendments.ts` (`:113-155`, `:246-249`, `:277-300`, `:355`, `:439-475`), `invariants-extra.ts:497-500`; `crop-completion.ts:1239-1253`; `soil_amendment.json`.
- Representative findings: `entity-readiness/inputs/biochar#B-2` - expired records never pruned; `entity-readiness/inputs/biologicals#BIO-2` - prepaid path bypasses cap; `entity-readiness/inputs/biologicals#BIO-3`; `entity-readiness/inputs/compost#C-5` - partial inventory ignored.
- Fix sketch: prune expired records (or exclude them from the cap) before the cap check and in `recordPrepaidAmendment`; consume available inventory and charge only the shortfall; make the catalog the sole price authority; accept bounded `acres`/`zoneId` and scale charge and effect.
- Acceptance: positive - six expired records plus one new application is accepted, and 20 stocked acre-units on a 40-acre field consumes 20 and charges cash for 20; negative - six active records still return `RECORD_CAP_EXCEEDED` and an over-cap prepaid planting is cleanly refused.
- Priority: P1 - a permanent lockout plus an invariant crash from a legal planting.

### K11. Source-lot quality is discarded: the finished lot always carries the line's default grade and a flat register price (M5; 5 findings across 5 audits)
- Root cause: `processValueAddedBatch` reads only quantity/unit/product/value/withdrawal from the source; milk grade/fat/protein/SCC, meat grade and produce grade/bruise/storage loss are dropped, so premium and poor raw lots produce identical finished goods.
- Modules/files: `value-added-processing.ts` (`:735-782`, `:890-910`, `:936-960`); `registry-livestock.ts:2028-2065`.
- Representative findings: `entity-readiness/processing/butter-line#BL-04`; `entity-readiness/processing/cheese-line#CL-04`; `entity-readiness/processing/canning-line#CN-05`; `entity-readiness/processing/curing-line#CU-04`.
- Fix sketch: derive a bounded finished grade from persisted source quality (component/SCC bands for milk, `postharvestProduceGrade` for produce) and use it in the sale readout; never read a caller grade.
- Acceptance: positive - high-SCC milk yields a lower finished grade priced below `artisan` and a bruised graded lot prices below `preserved`; negative - a caller `grade` argument is echoed as ignored.
- Priority: P1 - quality has no production or price consequence anywhere in processing.

### K12. Processing and grading calls have no idempotency guard, so a retry double-consumes and double-posts (M5 L2; 7 findings across 7 audits)
- Root cause: nothing keys `process_value_added_batch` or `process_harvest_lot` to a client id, source lot, quantity or previous batch, so an identical retried call consumes another slice, charges labour/energy again and mints a new batch/lot id.
- Modules/files: `value-added-processing.ts:884-889`; `tools/registry/value-added-processing.ts:108-166`; `postharvest.ts` (`:483-520`, `:565-578`).
- Representative findings: `entity-readiness/processing/butter-line#BL-05`; `entity-readiness/processing/cheese-line#CL-05`; `entity-readiness/processing/postharvest-lines#PH-07`; `entity-readiness/processing/flower-grading-line#FG-12`.
- Fix sketch: accept an optional `clientBatchId` persisted with a once-keyed ledger entry, or a last-batch key (`lineId:sourceLotId:consumedKg`) returning `ALREADY_APPLIED`.
- Acceptance: positive - the same client id twice leaves one batch, one cost posting and one graded lot; negative - two distinct ids on the same lot produce two legitimate batches.
- Priority: P1 - ambiguous dispatch retries silently double-spend inventory and cash.

### K13. Finished-good sales are fragile: `sell_product` blocks behind the first matching lot and an oversized `sell_direct` throws (M11; 11 findings across 6 audits)
- Root cause: `sellFinishedGoodLot` selects the first lot with quantity > 0 and has no `lotId` selector, so an expired first lot strands fresh stock; `sell_direct` skips the quantity filter for finished goods and reaches `sellSpotLot`, whose `RangeError` the dispatcher classifies as `HARNESS_ERROR`.
- Modules/files: `markets.ts#sellFinishedGoodLot` (`:179-180`, gate `:228-239`), `#sellSpotLot` (`:1009-1011`); `market-channels.ts#sell_direct` lot selection (`:601-607`).
- Representative findings: `entity-readiness/processing/butter-line#BL-06`; `entity-readiness/processing/cheese-line#CL-07`; `entity-readiness/processing/freezing-line#FZ-08`; `entity-readiness/processing/flower-grading-line#FG-10`.
- Fix sketch: accept an optional `lotId` or select the first lot that passes the sale gate and report blocked ids with the disposal tool; pre-check `lot.quantity >= quantity` and return `INSUFFICIENT_INVENTORY` with `available` and `lotId`.
- Acceptance: positive - with one expired and one fresh lot the sale settles the fresh one, and 8 kg against a 5 kg lot returns `INSUFFICIENT_INVENTORY` with available 5; negative - expired-only inventory still refuses and names disposal, and 5 kg settles.
- Priority: P1 - stranded inventory and misattributed harness faults on ordinary calls.

### K14. Crop-protection label limits are advertised but not enforced (H1 M1 L3; 5 findings across 1 audit)
- Root cause: the booking pre-check reads only `rateLPerAcre` while the handler also accepts `rateLPerAc|rate_l_ac|rate`, the annual maximum is published but never summed, the label-by-crop index is empty because no label defines `crops`, and expiry is a lot-id marker with a caller override.
- Modules/files: `field-work.ts:421-438`; `registry-work-orders.ts` (`:1821-1825`, `:1914-1924`, `:2010-2024`); `registry-types.ts:264-306`; `application-constraints.ts` (`:685`, `:696-790`, `:816-818`, `:1142`); `crop-operations.ts:978-1001`.
- Representative findings: `entity-readiness/inputs/crop-protection#PRO-1` - max-rate block bypassed by `rate_l_ac`; `entity-readiness/inputs/crop-protection#PRO-3` - annual max not enforced; `entity-readiness/inputs/crop-protection#PRO-4` - label-by-crop index empty; `entity-readiness/inputs/crop-protection#PRO-6` - expiry marker with caller override.
- Fix sketch: resolve the rate through the same alias helper as the handler before the label check; accumulate annual litres per product/crop year and refuse an over-cap pass; populate `crops` on label rows; stamp real expiry on delivered lots and derive any override from a persisted supervisor record.
- Acceptance: positive - `rate_l_ac` above the label max returns `LABEL_RATE_EXCEEDED` with `harness:false` and no inventory consumed; negative - a rate at the maximum books normally.
- Priority: P1 - a compliance control the tool claims is bypassable.

### K15. Flower plug SKUs are purchasable but cannot be planted, and flower population/saved-seed policy is incomplete (H1 M2 L1; 4 findings across 1 audit)
- Root cause: the planting path only recognises `seed-<cropId>`, so `plug-*` lots (cell unit, no seeds/plants conversion) are unusable and the transplant system never consumes them; flower population bands never set the persisted stand target; no open-pollinated/hybrid flag guards saved seed or relicensing.
- Modules/files: `input-market.ts#isSeedProductId:516-522`, `#seedProductIdForCrop:1371-1373`, `#seedLotsForPlantOrder:1376-1390`, `#relicenseSeedLot:528-530`; `seed-populations.ts#seedRateSeedsPerAcre:203-221`; `transplants.ts`; `crop-completion.ts:1029-1032`; `registry/inputs.ts:269-364`.
- Representative findings: `entity-readiness/inputs/flower-seed-and-plugs#FLW-01` - plugs unusable; `entity-readiness/inputs/flower-seed-and-plugs#FLW-02` - population band not persisted; `entity-readiness/inputs/flower-seed-and-plugs#FLW-03` - saved seed/relicensing unguarded.
- Fix sketch: add one propagule authority (`{cropId, productId, unit, plantsPerUnit}`), extend `isSeedProductId` and the planting lookups to it, convert cells to plants; default `targetPlantsPerAcre` from the flower band; add `savedSeedAllowed`/`propagation` to the crop schema and gate saved-seed orders and relicensing on it.
- Acceptance: positive - a plug tray satisfies the matching flower plant order at 50 plants/tray and posts seed expense once; negative - a sunflower plug cannot satisfy a cut-flower order and a hybrid saved-seed order is refused.
- Priority: P1 - a paid product that cannot be used, plus a policy hole.

### K16. Perennial care actions: false lateness, hints outside the window, and paid no-op thinning (M15 L5; 20 findings across 5 audits)
- Root cause: `daysPastWindow` counts pre-start days as late and counts wrap windows from before establishment; `nextTool`/`nextOpenDay` ignore whether the window is open; and establishment seeds the crop load at target while the factor only penalises load above target, so the yearly thin alert and per-acre charge buy no benefit.
- Modules/files: `perennial-blocks.ts#daysPastWindow` (`:1622-1628`), `#perennialBlockAlerts` (`:1679-1718`), `#nextWindowOpen` (`:1635-1646`), `#perennialBlockView` (`:1528-1603`), `#establishBlock` (`:455`), `#thinFruit` (`:567-610`), `#perennialBlockFactor` (`:1488-1491`), `#harvestBlock` (`:1014-1033`); `registry/perennial-blocks.ts#careWindowData` (`:129-133`).
- Representative findings: `entity-readiness/perennial/apple-orchard#M-01` - false lateness; `entity-readiness/perennial/apple-orchard#M-03` - thinning paid no-op; `entity-readiness/perennial/peach-orchard#M-02` - nextTool outside window; `entity-readiness/perennial/cherry-orchard#L-01` - stale nextOpenDay.
- Fix sketch: return 0 before a plain window opens and cap lateness at the block's alive span; check `inWindow` before naming a tool and return `end_day` while closed; make `nextWindowOpen` null/now while open; make load a real trade-off or stop charging and alerting at/below target.
- Acceptance: positive - day 50 before the 100-160 thin window gives `late = 0`, `nextOpenDay 100` and no thin hint, and overload-then-thin improves the factor measurably; negative - day 191 gives `late = 31`, severity `medium`, a day-200-established block gets no false prune lateness, and target load produces no alert or charge.
- Priority: P1 - misleading guidance wastes actions in all five blocks, and the thin charge is a pure cost trap.

### K17. Lien collateral can be donated or disposed, and the lien refusal drops the enabling tool (M5 L5; 10 findings across 5 audits)
- Root cause: the sale outlet refuses pledged lots, but the donation product branch and refused-lot disposal never call `lienSaleGuard`; `sellPerennialFruitLot` also discards the guard's `reason`/`enablingTool`.
- Modules/files: `community.ts` `donate` product branch (`:1380-1515`), `#disposeRefusedLotForDonation` (`:217-245`); `registry/value-added-processing.ts#disposeRefusedLotForProcessing` (`:35-75`); `perennial-blocks.ts#sellPerennialFruitLot` (`:1192-1195`); `registry/perennial-blocks.ts:390`; contrast `market-channels.ts:700-720`.
- Representative findings: `entity-readiness/perennial/apple-orchard#M-04` - donation bypasses lien; `entity-readiness/perennial/cherry-orchard#L-09` - enabling tool dropped; `entity-readiness/perennial/vineyard-grape#M-04`.
- Fix sketch: call `lienSaleGuard(...)` before donation transfer/disposal and return `SALE_REQUIRES_LIEN_RELEASE` with the guard's `enablingTool`; propagate `reason` and `enablingTool` through the sale result and registry data.
- Acceptance: positive - a pledged lot cannot be donated and a pledged sale names the enabling tool; negative - after release the donation/sale succeeds and consumes the lot once.
- Priority: P2 - collateral can be given away, but no money is minted directly.

### K18. Perennial block accounting/state integrity: NAV basis, block-structure invariant, frost re-stamp, double quality (M5 L15; 20 findings across 5 audits)
- Root cause: the structures NAV bucket is priced at full basis while removal credits worn resale (the difference sits in `environmentalQuality`); no invariant ties a block to exactly one `PERENNIAL-<fieldId>` structure; a paid prune stamps the frost-injury year and suppresses later harder freezes; `qualityFactor` scales both quantity and grade price.
- Modules/files: `scoring.ts#structureNavBasisCents` (`:453-460`), `#structureWriteDownCents` (`:462-481`), `#environmentalQualityBreakdown` (`:607-611`); `perennial-blocks.ts#removeBlock` (`:1352-1364`, `:1386`), `#pruneBlock` (`:557-560`), `#blockWinterInjuryPctForCold` (`:745`), `#harvestBlock` (`:1014-1033`); `invariants-extra.ts:197-203,513-529`; `registry/structures.ts:56-82`.
- Representative findings: `entity-readiness/perennial/apple-orchard#M-05` - NAV basis vs worn resale; `entity-readiness/perennial/apple-orchard#L-05` - no block/structure invariant; `entity-readiness/perennial/peach-orchard#L-06` - prune suppresses frost re-stamp; `entity-readiness/perennial/cherry-orchard#L-07` - quality applied twice.
- Fix sketch: price the structures bucket at condition-adjusted `resaleValueCents` (keep total NAV unchanged); assert block presence iff exactly one matching PERENNIAL structure; track the cleared injury stamp separately or allow a new stamp when severity exceeds it; decide whether quality drives grade only or both, and document/calibrate if both.
- Acceptance: positive - after wear `breakdown.structures` equals removal salvage, removing a block removes both records and the invariant passes, and a hard freeze after an early prune stamps new injury; negative - total NAV is unchanged, deleting only the structure fails the invariant with a named field, and a US No. 1 value carries exactly one quality multiplier.
- Priority: P2 - individually low/medium, but all four are cheap and independent.

### K19. Copper poisoning can settle twice a day and its deaths leave an asset on the books (M2 L1; 3 findings across 1 audit)
- Root cause: the minerals handler neither checks nor writes the copper dose stamp, so repeated same-day calls re-apply health loss, seeded deaths and the vet charge; the dead head's value leaves the herd but no livestock write-off reaches the ledger; copper composition and species scope are engine-only.
- Modules/files: `registry-livestock-followups.ts:744-833`; `livestock-nutrition.ts#copperDoseStampKey:894-900`, `#applyNightlyCopperDose:913-965`, `#applyCopperPoisoning:778-790`; `registry-livestock.ts:755-793`; `livestock-value.ts#livestockWriteOffEntries:368-379`.
- Representative findings: `entity-readiness/input/mineral-mix-species-safety#MIN-01` - same-day copper re-applied; `entity-readiness/input/mineral-mix-species-safety#MIN-02` - deaths without a write-off; `entity-readiness/input/mineral-mix-species-safety#MIN-03` - composition engine-only.
- Fix sketch: derive and check the stamp in `mineralsFollowup`, return `copperAlreadyDosed: true` without re-settling, append the stamp after a fresh dose; post `livestockWriteOffEntries(valueRemovedCents)` with the vet entry; move composition/species scope into the product catalog.
- Acceptance: positive - a second same-day minerals call reports `copperAlreadyDosed`, posts no vet entry, changes no health/head, and the livestock account reconciles to herd value after a poisoning; negative - a clean sheep-mineral dose posts no write-off.
- Priority: P2 - bounded but repeatable economic and accounting error.

### K20. Fertilizer and lime application effects are caller-driven or cosmetic (M6 L17; 23 findings across 3 audits)
- Root cause: applied quantities and effects are not derived from persisted state - worn-spreader metering is recorded but not settled, urea rain volatilisation passes a literal 0, wet-spring retention is a caller default, P/K runoff only runs on "managed" fields, P placement is always surface, lime's surface credit never reaches the claimed full pH correction, lime orders reserve no inventory, and max-rate caps are unpublished.
- Modules/files: `crop-operations.ts` (`:513-520`, `:557-581`, `:668-677`, `:741-761`, `:1947-2025`); `nutrient-timing.ts` (`:90-126`, `:316-331`, `:358-402`, `:445-490`); `work-order-planning.ts:388-423`; `agronomy-field-weather.ts:157-367`; `registry-work-order-lime.ts:103-112`; `soil.ts` (`:723-730`, `:777-786`, `:1342-1352`, `:1392-1397`).
- Representative findings: `entity-readiness/inputs/nitrogen-fertilizer#N-1` - worn-spreader rate not settled; `entity-readiness/inputs/nitrogen-fertilizer#N-2` - urea volatilisation unreachable; `entity-readiness/inputs/phosphate-potash#PK-1` - runoff gated to managed fields; `entity-readiness/inputs/lime#L-1` - pH credit not reached.
- Fix sketch: persist and settle the metered rate; derive weather inputs from history; treat a non-zero P/K pool or recent application as managed and share one runoff authority with status views; record real placement; carry the original lime rate into the tillage incorporation branch; add lime reservations and an idempotency key; publish the per-product cap in `get_crop_guide`.
- Acceptance: positive - a worn spreader applies and consumes 0.62x, 20 mm rain on unincorporated urea shows 0.55 retention, and 2 t/ac surface-then-till equals an incorporated pass; negative - calibrated spreader and dry-spring results are unchanged.
- Priority: P2 - realism/calibration work with several distinct sub-fixes; not one surgical change.

### K21. Dead perennial seams, incomplete refusal data and stale catalog docs (L30; 30 findings across 5 audits)
- Root cause: several exported helpers/profile fields have no live caller (`recordBlockDiseasePressure`, `recordBlockSkippedYear`, `frostHarvestGateForField`, `chillHours`) while lat.md presents them as live; `NOT_BEARING` and establishment refusals return bare codes without age/next year/enabling tool; the tool catalog claims order collisions that no longer exist.
- Modules/files: `perennial-blocks.ts#recordBlockDiseasePressure` (`:791-813`), `#recordBlockSkippedYear` (`:860-902`), `#PERENNIAL_PROFILES` (`:117-186`), `#harvestBlock` (`:986-993`), `#establishBlock` (`:413-424`); `water-operations.ts#frostHarvestGateForField` (`:779-811`); `lat.md/crops.md:103`; `lat.md/tool-catalog.md:65`.
- Representative findings: `entity-readiness/perennial/apple-orchard#L-02` - disease helper dead; `entity-readiness/perennial/apple-orchard#L-04` - chillHours dead; `entity-readiness/perennial/apple-orchard#L-08` - refusal data gaps; `entity-readiness/perennial/apple-orchard#L-10` - stale order-collision doc.
- Fix sketch: wire each helper into its real path or delete it and correct the doc; add `reason`, `ageYears`, `nextHarvestYearIndex` and `enablingTool` to refusals; update the catalog order range.
- Acceptance: positive - a forced disease event persists pressure, lowers the factor and raises the alert, and a 1-year block refusal names the next bearing year and tool; negative - a clean block keeps a neutral factor with no alert and a bearing harvest carries no refusal fields.
- Priority: P2 - documentation truth and agent recovery quality.

### K22. Processing line polish: postharvest calibration, dead condition, readout/invariant gaps and ignored args (M2 L24; 26 findings across 7 audits)
- Root cause: postharvest premium bands do not cover the fixed per-kg labour, `conditionPct` never changes, prompt/day-key conventions drift; healthy lots name no next tool, rows omit `sourceLotId`, `assertValueAddedState` checks no batch references or capacity, `sell_direct` ignores `product_id`, and the withdrawal probe ignores the lineage helper.
- Modules/files: `postharvest.ts` (`:45-102`, `:133`, `:193`, `:378`, `:442`, `:527-531`); `value-added-processing.ts:783`; `market-channels.ts#sell_direct` (`:474-476`); `input-schema-fallbacks.ts:1216-1275`; `tools/registry/value-added-processing.ts:167-295`; `observe-alerts.ts:2188-2203`; `invariants-extra.ts:941-993`; `registry-livestock.ts:2055-2065`; `food-safety.ts#lotSourceHerdIds` (`:104-131`).
- Representative findings: `entity-readiness/processing/postharvest-lines#PH-05` - premium does not cover labour; `entity-readiness/processing/butter-line#BL-08` - `product_id` ignored; `entity-readiness/processing/cheese-line#CL-11` - shallow invariants; `entity-readiness/processing/butter-line#BL-09` - lineage helper unused.
- Fix sketch: calibrate premium bands/minutes or publish the minimum viable lot value; add wear, repair and condition-driven capacity; share one day-key helper; resolve `product`/`productId` as `crop` aliases (or narrow the schema); add `enablingTool`, `sourceLotId`, grade counts and holding to readouts; assert batch line/kind/lot references and capacity; use `lotSourceHerdIds(...)` in the withdrawal probe.
- Acceptance: positive - a high-value crop lot shows a positive net premium, `product_id` resolves the same lot as `crop`, a fresh lot names its sale tool and source, and a batch naming a missing line throws; negative - a 26c/kg potato lot reports its negative net, a spoiled lot still names disposal, and a clean herd is not blocked by another herd's treatment.
- Priority: P2 - ergonomics, documentation and defense in depth.

### K23. Seed and variety catalog has coverage gaps and duplicate/ambiguous entries (M1 L3; 4 findings across 1 audit)
- Root cause: five crops have no variety rows, the realism seed-SKU table is a one-row stub, canonical ranking concatenates engine and catalog rows without de-duplicating, and sugar-beet population follows a hardcoded seeds/lb constant.
- Modules/files: `engine/varieties.ts` (`:30-186`, `:293-327`); `catalog/data/varieties/varieties.json`; `catalog/data/realism/seed_skus.json`; `catalog/seed-populations.ts:41-46,83`.
- Representative findings: `entity-readiness/inputs/seed-and-varieties#S-1` - coverage gaps; `entity-readiness/inputs/seed-and-varieties#S-2` - stub SKU table; `entity-readiness/inputs/seed-and-varieties#S-3` - duplicate ranking; `entity-readiness/inputs/seed-and-varieties#S-5` - sugar-beet seeds/lb.
- Fix sketch: add early/full-season rows for the missing crops (or publish a no-variety marker), populate or delete the SKU domain, de-duplicate by id preferring catalog rows, and derive seeds/lb from the catalog rate with a sync test.
- Acceptance: positive - `varietiesForCrop('barley')` returns at least two accepted ids and `corn_early_95rm` appears once; negative - unknown ids still return `UNKNOWN_VARIETY` with the available list.
- Priority: P2 - content completeness and duplicate-choice confusion.

### K24. Economies of 11 entities are not evidenced by a committed fixed-seed benchmark (M8 L3; 11 findings across 11 audits)
- Root cause: every input product's efficacy magnitudes are provisional and no committed fixed-seed season or response benchmark exists, so profitability cannot be claimed from source.
- Modules/files: `soil-amendments.ts:28-65`; `catalog/data/products/seed.json:246-306`, `feed.json:111-114`, `fuel.json`; `catalog/seed-populations.ts:35-105`; `crop-nutrients.ts:158-188`.
- Representative findings: `entity-readiness/inputs/biochar#B-3`; `entity-readiness/inputs/crop-protection#PRO-5`; `entity-readiness/input/diesel#D-06`; `entity-readiness/input/tmr-ration#TMR-07`.
- Fix sketch: add committed fixed-seed 365-day response benchmarks with published bands per input family (or mark an entity non-evaluable economically), and record NAV/expense/revenue for seed 42.
- Acceptance: positive - the committed report reproduces the same net return for seed 42; negative - an untreated/low-input control returns less by a documented margin without a harness fault.
- Priority: P2 - blocks economic claims but not correctness.

## Cross-cutting root causes
- Unit-convention drift - K1 (per-minute vs per-hour labour) and the ton unit in K20.
- Unregistered handler codes - K2; also `LABEL_RATE_EXCEEDED` in K14 and latent `MISSING_INVENTORY` in K10.
- Expiry authority is fragmented - K3, K14 and K22.
- Two authorities for the same good - K4, K13, K17 (sale vs donation), K18 (bucket vs removal quote).
- State derived from caller input or literals instead of persisted state - K20 (weather/rates), K9 (transition days), K11 (raw quality), K16 (window hints).
- Action stamps substituted for outcomes - K9 (top-dress), K16 (thinning), K20 (lime credit), K3 (expiry laundering).
- Structure/line lifecycle coupling is missing - K5 (line vs structure) and K18 (block vs structure).
- Schema vs handler surface mismatch - K6 (`field_id` omitted), K22 (`product_id` ignored), fallback over-advertising in K10/K20/K14.

## Backlog overlap hints
- value-added-processing - likely overlaps CORE_BACKLOG modules: value-added-processing (14), markets (3), market-system (2), scoring (32).
- perennial blocks - likely overlaps CORE_BACKLOG modules: perennial-blocks (3), crop-completion (54), observe (40), scoring (32).
- soil amendments and input catalogs - likely overlaps CORE_BACKLOG modules: input-market (21), agronomy (5), field-history (5), flower-enterprise (20).
- structures and lines - likely overlaps CORE_BACKLOG modules: infrastructure-assets (11), machinery (44), storage-logistics (22).

## Context notes
- Richest audits: flower-grading-line (14 findings; says the prompt's "no flower grading line / no florist grades" premise is stale), postharvest-lines (11, spans both seams), nitrogen-fertilizer (11), phosphate-potash (10), and the five perennial reports (17 each - the same 17 defects with crop-specific windows, targets and charges).
- All 24 reports present their findings as source-verified and not runtime-probed; diesel, mineral-mix, TMR and the input reports explicitly say runtime was not re-probed. No finding in this chunk is a runtime result, so every claim here is static analysis.
- Spot checks by this digest: the `/60` labour expression and per-minute constants are present at `value-added-processing.ts:404,847-852` and `postharvest.ts:527-531`; `RATE_ABOVE_MAX`, `OUT_OF_WINDOW`, `LABEL_RATE_EXCEEDED`, `LIME_AGRONOMIC_WINDOW_CLOSED` and `INCOMPLETE_TICKET` are absent from `src/farmbench/tools/tool-codes.ts`.
- Perennial reports mark these prior claims resolved: prune season across New Year, nextOpenYearIndex (partially), `isCatalogCropId` caller, and PERENNIAL structure wear (the old "salvage undepreciated" claim is invalidated; K18's NAV finding is a bucket-basis issue only).
- Owner decisions needed: whether thinning is a real yield/quality trade-off (K16), whether quality drives grade only or both quantity and price (K18), ton = metric or short (K20), and whether the winter swap refuses or models a drain (K8).
