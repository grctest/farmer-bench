# Core plan 10 - Processing lines, perennial blocks and input products

> **Bundle:** digest C22 - 24 audits (7 processing lines, 5 perennial blocks, 3 input products, 9 input catalogs).
> **Evidence:** 257 findings - C0 H36 M96 L125. Source-verified; runtime never re-probed.
> **Read with:** `core_proposals/06-flowers-and-processing.md`, plans 04 (crops), 09 (infrastructure), 02 (livestock), 07 (seams).
> **CORE_BACKLOG modules in scope:** value-added-processing, perennial-blocks, input-market, agronomy, field-history, storage-logistics, infrastructure-assets, machinery, scoring, observe.

## 1. Why this bundle

Three subsystems that all turn raw inputs into persisted, priced outputs:
processing lines, perennial blocks and input products. The audits find a
striking repeatability: **seven processing lines share one labour-unit bug**,
**five perennial blocks share the same 17 defects**, and **every soil amendment
shares one cap/pruning defect**. Fix once, close dozens.

## 2. Evidence base

| Slice | Audits | Severity | Notes |
|---|---|---|---|
| Processing | 7 | H? | flower-grading-line richest (14); postharvest-lines spans both seams |
| Perennials | 5 | | each of the five reports the same 17 defects |
| Input products/catalogs | 12 | | nitrogen-fertilizer (11), phosphate-potash (10) |

## 3. Shared root causes

1. **Unit-convention drift** - per-minute labour constant divided by 60 as if per-hour.
2. **Unregistered handler codes** - dispatcher converts them into `HARNESS_ERROR`.
3. **Expiry authority fragmented** - graded lots, labels, flower vase life.
4. **Two authorities for one good** - direct vs register, donation vs sale, NAV bucket vs removal quote.
5. **State derived from caller input or literals** instead of persisted state.
6. **Action stamps substituted for outcomes** - top-dress, thinning, lime credit.
7. **Structure/line lifecycle coupling missing.**
8. **Schema vs handler surface mismatch.**

## 4. Work packages

### WP-P01 Processing labour rate unit (P0)
- **Problem:** Both processing engines compute labour as `(kg * minutesPerKg * CENTS_PER_MINUTE) / 60`, treating a per-minute constant as per-hour; the sibling direct-labour constant is per-hour and legitimately divides by 60, so one convention is applied to two units. Several lines flip from loss to profit once fixed, so every downstream economic readout is wrong.
- **Evidence:** `processing/butter-line#BL-01`, `canning-line#CN-01`, `flower-grading-line#FG-04`, `postharvest-lines#PH-02`, `cheese-line`, `curing-line`, `freezing-line`.
- **Files:** `value-added-processing.ts#processValueAddedBatch` (847-852), `#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` (404), `postharvest.ts#processHarvestLot` (527-531), `#POSTHARVEST_LABOUR_CENTS_PER_MINUTE` (193).
- **Change:** Drop `/60` in both expressions (or rename both constants to `..._CENTS_PER_HOUR` and align with direct labour); assert one unit authority in a test.
- **Acceptance:** 1 kg milk on butter charges 225¢ labour (cheese 450¢, curing 550¢, canning 350¢); a caller `labourCents` argument cannot lower the charge.

### WP-P02 Register every handler result code (P0)
- **Problem:** `tool-codes.ts` does not register codes the engines already return (`OUT_OF_WINDOW`, `LIME_AGRONOMIC_WINDOW_CLOSED`, `RATE_ABOVE_MAX`, `LABEL_RATE_EXCEEDED`, `INCOMPLETE_TICKET`, latent `MISSING_INVENTORY`), and the dispatcher converts unknown handler codes into `HARNESS_ERROR` while recording them in `session.harnessErrors` - so ordinary agent mistakes corrupt scoring and failure attribution.
- **Evidence:** `inputs/biochar#B-1`, `inputs/lime#L-8`, `inputs/nitrogen-fertilizer#N-11`, `inputs/crop-protection#PRO-2`.
- **Files:** `tools/tool-codes.ts`, `runner/dispatcher.ts` (1495-1512), producers `soil-amendments.ts` (102-111, 235-237, 290-292), `registry-work-order-lime.ts` (169-175), `registry-work-orders.ts` (1304-1320, 1936-1948), `application-constraints.ts` (1142).
- **Change:** Register every produced code in `TOOL_RESULT_CODES`/`DOMAIN_REJECTION_CODES` (or return `VALIDATION_ERROR`/`STAGE_WINDOW` with the same structured data); add a test that every reachable `code:` literal is registered.
- **Acceptance:** 251 lb N/ac returns `rejected` with `RATE_ABOVE_MAX` and `harness:false`; 250 lb/ac is accepted and no harness error is recorded.
- **Coordination:** the same unregistered-code pattern is reported in plans 02 (inputs) and 06 - one owner for `tool-codes.ts`.

### WP-P03 Graded-lot expiry laundering and outlet enforcement (P0)
- **Problem:** `processValueAddedBatch` accepts a `-GRADED` lot by product id without checking the graded stamp, so a lot written down and stamped `gradedSpoiled` mints a fresh finished lot; `sellSpotLot`/elevator/logistics never read graded stamps; vase-life, graded and batch clocks disagree.
- **Evidence:** `processing/canning-line#CN-03`, `freezing-line#FZ-03`, `flower-grading-line#FG-03`, `postharvest-lines#PH-01`.
- **Files:** `value-added-processing.ts#processValueAddedBatch` (735-758), `#gradedLotSaleGate` (444-470), `postharvest.ts` (590-593, 676-742), `markets.ts#sellSpotLot` (940-1110), `market-system.ts` (1611-1623), `market-channels.ts` (851), `community.ts` (437).
- **Change:** At the top of processing, refuse spoiled or past-shelf-life graded lots with `EXPIRED_PRODUCT`; call `gradedLotSaleGate` (or a shared `gradedLotSettlementBlock`) from `sellSpotLot`, the elevator ticket path and `lotConsumptionBlock`; derive one expiry authority per lot family.
- **Acceptance:** a fresh graded lot still processes and sells at spot; a spoiled graded lot is refused non-destructively at processing, spot and elevator with the disposal tool named and the lot unchanged.

### WP-P04 Finished-good outlet parity (P1)
- **Problem:** `sell_direct` passes `valueCents` into `settledLotPriceCents`, making payable `min(book per unit, quote)`, while `sell_product` pays the register; processing grades (`artisan`, `preserved`, `frozen`, `cured`) are absent from `GRADE_DISCOUNTS`, so the direct path also takes the default 5% haircut.
- **Evidence:** `processing/butter-line#BL-02`, `#BL-03`, `cheese-line#CL-02`, `canning-line#CN-04`.
- **Files:** `market-channels.ts#sell_direct` (1130-1160), `#finishedGoodSaleGrade` (148-160), `market-sale-paths.ts#settledLotPriceCents` (666-690), `grade-discounts.ts#GRADE_DISCOUNTS` (26-84), `markets.ts#sellFinishedGoodLot` (171-262).
- **Change:** For finished goods omit `valueCents` when calling `settledLotPriceCents` (or add `bookValueIsCostBasisOnly`); add processing grades to `GRADE_DISCOUNTS` at 0 (or map to `A`); keep the engine register as sole ceiling and never accept a caller price.
- **Acceptance:** book 7,918.8¢/kg with an 8,075¢/kg quote settles 8,075¢/kg; `cull` still takes 0.65; a caller `priceCentsPerKg` of 99,999 is echoed as ignored.

### WP-P05 Cannot sell a structure backing a live line (P1)
- **Problem:** `structureInUse` does not recognise value-added/post-harvest line structures, so a sale pays cash and removes NAV while the line state persists; a rebuild is then refused `ALREADY_INSTALLED`.
- **Evidence:** `processing/butter-line#BL-12`, `flower-grading-line#FG-09`, `postharvest-lines#PH-11`, `cheese-line#CL-12`.
- **Files:** `structures.ts` `sell_structure` (176-215), `#structureInUse` (56-130), line structures `value-added-processing.ts` (684-697), `postharvest.ts` (411-424).
- **Change:** In `structureInUse`, refuse any structure id backing a line (`LINE_IN_USE`/`PRECONDITION_FAILED`) and name a decommission tool; or remove the line record atomically on sale.
- **Acceptance:** an unrelated barn still sells; a live butter-line structure is refused and posts nothing.

### WP-P06 Perennial block tool schemas must declare `field_id` (P1)
- **Problem:** `prune_perennial_block`, `harvest_perennial_block`, `record_block_yield` and `remove_perennial_block` declare no `inputSchema`; the fallback mutation-key filter keeps only words in the tool name/description - none says "field" - so `field_id`/`fieldId` is dropped although every handler reads it.
- **Evidence:** `perennial/apple-orchard#H-01`, `cherry-orchard#H-01`, `strawberry-planting#H-01`, `vineyard-grape#H-01`, `peach-orchard#H-01`.
- **Files:** `registry/perennial-blocks.ts#perennialBlockToolEntries` (238-457), `tools/registry.ts#fallbackInputSchema` (390-421), `#mutationToolArgKeys` (347-372), `#exportToolSchemas` (1052-1084), `tools/input-schema-fallbacks.json`.
- **Change:** Give each entry an explicit `inputSchema` mirroring `thin_perennial_fruit` (281-308) with `fieldId`, `field_id`, `dry_run`, and add `['fieldId','field_id']` to `REQUIRED_TOOL_ARGS`.
- **Acceptance:** each exported schema contains `field_id` and a valid call reaches the handler; a call without a field argument fails `VALIDATION_ERROR` with `/field_id`, not `UNKNOWN_FIELD`.

### WP-P07 Flower grading line integration (P1)
- **Problem:** Flower grading is spread over harvest grading, cooler holding, a postharvest bench and a separate bouquet line; the bench copies the incoming grade instead of applying its own, accepts cull, is metered in kg rather than bunches, and no sale requires a graded/packed stamp.
- **Evidence:** `processing/flower-grading-line#FG-01`, `#FG-02`, `#FG-07`, `postharvest-lines#PH-04`.
- **Files:** `value-added-processing.ts#PROCESSING_LINES` (56-197), `postharvest.ts#POSTHARVEST_LINES.flower_grading` (90-101), `#processHarvestLot` (583-596), `flower-quality.ts#flowerHarvestGrade` (56-79), `market-channels.ts#sell_direct` flower path (790-800), `registry.ts#availableToolsForState` (950-977).
- **Change:** Add `flower_grading_line` to `PROCESSING_LINES` with stage state consumed by `processValueAddedBatch` (or extend `PostharvestLineState`), refuse cull at intake, re-sort from persisted stem quality, require a graded/packed stamp for florist channels, publish capacity in bunches and record cut day/stem length.
- **Acceptance:** a `florist_b` lot is re-sorted to the grade implied by its persisted snapshot and a packed bunch carries pack cost and a shelf-life bonus; a cull lot is refused without posting labour and a raw bunch is redirected to the bench.

### WP-P08 Diesel refuel integrity (P1)
- **Problem:** The winter-swap path charges for litres but writes the tank back to its old level when full; tank levels are fractional while `fuelDeliveryCostCents` requires a safe integer and throws; the overfill result is never requested; burn is priced with the delivery fee and bulk tier.
- **Evidence:** `input/diesel#D-01`..`#D-04`.
- **Files:** `machinery-logistics.ts` (932-950, 982-998, 1034, 1052, 1064-1067, 1103-1108, 1310), `fuel-pricing.ts` (46-48), `machinery.ts#refuelTank` (668-681), `#deliveredFuelPriceCentsPerL` (1439-1450), `TANK_OVERFILL_CODE` (635), `scheduler/index.ts#postWorkOrderCosts` (2042-2084).
- **Change:** Refuse a winter swap on a full tank (`TANK_FULL` with `enablingTool: refuel`) or model the drain; `Math.ceil` delivery litres once at the boundary; call `refuelTank(..., true)` and return `TANK_OVERFILL`/`PARTIAL_FILL` with accepted/rejected litres; price burn at the shared quote.
- **Acceptance:** a 100.5 L tank refuelled 200 L schedules a delivery with no throw and reports overflow, and a 1,200 L burn is valued at the quote; a half-full tank with winter grade fills to capacity and stamps `winterDiesel`.

### WP-P09 TMR ration accounting rewards actions, not nutrition (P1)
- **Problem:** The abrupt-switch penalty trusts caller `transitionDays`; a bare TMR label beside its four components still scores 0.75; one identity covers bought and mixed TMR with a bypassable null supplier; mixed TMR is charged maximum sorting waste; the 7-day top-dress is stamped by `mix_tmr` and any label feed; ration quality never moves milk fat/protein.
- **Evidence:** `input/tmr-ration#TMR-01`, `#TMR-02`, `#TMR-04`, `#TMR-05`.
- **Files:** `registry-livestock.ts` (689-696, 816-828, 933-996), `livestock-ration.ts` (255-267, 425-472, `#sortingWastePct` 775-781), `registry/inputs.ts` (179-186, 1105-1159), `input-market.ts` (623-633), `livestock-tick-helpers.ts` (527-532), `dairy-operations.ts#deriveMilkComponents` (1190-1223).
- **Change:** Derive transition from persisted step-down history; score a bare label plus all four components as complete; split bagged from mixed TMR or refuse a null-supplier product; use persisted `grainSharePct` for sorting waste; stamp `fedTMRUntil` only on a complete feed; add a bounded ration-quality term to milk components.
- **Acceptance:** a mixed lot with `grainSharePct: 60` gets zero sorting waste and a complete TMR raises the settlement multiplier; a same-day full swap with `transitionDays: 7` still triggers `ACIDOSIS_RISK` and the Night penalty.

### WP-P10 Soil-amendment cap, pruning and settlement (P1)
- **Problem:** Amendment records are append-only and the six-record cap is checked before expiry pruning, so six lifetime applications permanently disable a field; the prepaid planting path appends without the cap and can make the invariant throw; settlement ignores partial inventory, keeps a duplicate profile price and has no acre/zone scoping.
- **Evidence:** `inputs/biochar#B-2`, `biologicals#BIO-2`, `#BIO-3`, `compost#C-5`.
- **Files:** `soil-amendments.ts` (113-155, 246-249, 277-300, 355, 439-475), `invariants-extra.ts` (497-500), `crop-completion.ts` (1239-1253), `soil_amendment.json`.
- **Change:** Prune expired records before the cap check and in `recordPrepaidAmendment`; consume available inventory and charge only the shortfall; make the catalog the sole price authority; accept bounded `acres`/`zoneId` and scale charge and effect.
- **Acceptance:** six expired records plus one new application is accepted; 20 stocked acre-units on a 40-acre field consumes 20 and charges cash for 20; six active records still return `RECORD_CAP_EXCEEDED`; an over-cap prepaid planting is cleanly refused.

### WP-P11 Source-lot quality into the finished grade (P1)
- **Problem:** `processValueAddedBatch` reads only quantity/unit/product/value/withdrawal from the source; milk grade/fat/protein/SCC, meat grade and produce grade/bruise/storage loss are dropped, so premium and poor raw lots produce identical finished goods.
- **Evidence:** `processing/butter-line#BL-04`, `cheese-line#CL-04`, `canning-line#CN-05`, `curing-line#CU-04`.
- **Files:** `value-added-processing.ts` (735-782, 890-910, 936-960), `registry-livestock.ts` (2028-2065).
- **Change:** Derive a bounded finished grade from persisted source quality and use it in the sale readout; never read a caller grade.
- **Acceptance:** high-SCC milk yields a lower finished grade priced below `artisan` and a bruised graded lot prices below `preserved`; a caller `grade` argument is echoed as ignored.

### WP-P12 Processing idempotency (P1)
- **Problem:** Nothing keys a processing call to a client id, source lot, quantity or previous batch, so an identical retried call consumes another slice, charges labour/energy again and mints a new batch/lot id.
- **Evidence:** `processing/butter-line#BL-05`, `cheese-line#CL-05`, `postharvest-lines#PH-07`, `flower-grading-line#FG-12`.
- **Files:** `value-added-processing.ts` (884-889), `tools/registry/value-added-processing.ts` (108-166), `postharvest.ts` (483-520, 565-578).
- **Change:** Accept an optional `clientBatchId` persisted with a once-keyed ledger entry, or a last-batch key (`lineId:sourceLotId:consumedKg`) returning `ALREADY_APPLIED`.
- **Acceptance:** the same client id twice leaves one batch, one cost posting and one graded lot; two distinct ids on the same lot produce two legitimate batches.

### WP-P13 Finished-good sale robustness (P1)
- **Problem:** `sellFinishedGoodLot` selects the first lot with quantity > 0 and has no `lotId` selector, so an expired first lot strands fresh stock; `sell_direct` skips the quantity filter for finished goods and reaches `sellSpotLot`, whose `RangeError` the dispatcher classifies as `HARNESS_ERROR`.
- **Evidence:** `processing/butter-line#BL-06`, `cheese-line#CL-07`, `freezing-line#FZ-08`, `flower-grading-line#FG-10`.
- **Files:** `markets.ts#sellFinishedGoodLot` (179-180, 228-239), `#sellSpotLot` (1009-1011), `market-channels.ts#sell_direct` lot selection (601-607).
- **Change:** Accept an optional `lotId` or select the first lot passing the sale gate and report blocked ids with the disposal tool; pre-check quantity and return `INSUFFICIENT_INVENTORY` with `available` and `lotId`.
- **Acceptance:** with one expired and one fresh lot the sale settles the fresh one, and 8 kg against a 5 kg lot returns `INSUFFICIENT_INVENTORY` with available 5; expired-only inventory refuses and names disposal.

### WP-P14 Crop-protection label limits (P1)
- **Problem:** The booking pre-check reads only `rateLPerAcre` while the handler also accepts `rateLPerAc|rate_l_ac|rate`; the annual maximum is published but never summed; the label-by-crop index is empty because no label defines `crops`; expiry is a lot-id marker with a caller override.
- **Evidence:** `inputs/crop-protection#PRO-1`, `#PRO-3`, `#PRO-4`, `#PRO-6`.
- **Files:** `field-work.ts` (421-438), `registry-work-orders.ts` (1821-1825, 1914-1924, 2010-2024), `registry-types.ts` (264-306), `application-constraints.ts` (685, 696-790, 816-818, 1142), `crop-operations.ts` (978-1001).
- **Change:** Resolve the rate through the same alias helper as the handler before the label check; accumulate annual litres per product/crop year and refuse over-cap passes; populate `crops` on label rows; stamp real expiry on delivered lots and derive any override from a persisted supervisor record.
- **Acceptance:** `rate_l_ac` above the label max returns `LABEL_RATE_EXCEEDED` with `harness:false` and no inventory consumed; a rate at the maximum books normally.

### WP-P15 Flower propagule authority (P1)
- **Problem:** The planting path only recognises `seed-<cropId>`, so `plug-*` lots (cell unit, no seeds/plants conversion) are unusable and the transplant system never consumes them; flower population bands never set the persisted stand target; no open-pollinated/hybrid flag guards saved seed or relicensing.
- **Evidence:** `inputs/flower-seed-and-plugs#FLW-01`..`#FLW-03`.
- **Files:** `input-market.ts#isSeedProductId` (516-522), `#seedProductIdForCrop` (1371-1373), `#seedLotsForPlantOrder` (1376-1390), `#relicenseSeedLot` (528-530), `seed-populations.ts#seedRateSeedsPerAcre` (203-221), `transplants.ts`, `crop-completion.ts` (1029-1032), `registry/inputs.ts` (269-364).
- **Change:** Add one propagule authority (`{cropId, productId, unit, plantsPerUnit}`), extend `isSeedProductId` and planting lookups to it, convert cells to plants; default `targetPlantsPerAcre` from the flower band; add `savedSeedAllowed`/`propagation` to the crop schema and gate saved-seed orders and relicensing on it.
- **Acceptance:** a plug tray satisfies the matching flower plant order at 50 plants/tray and posts seed expense once; a sunflower plug cannot satisfy a cut-flower order and a hybrid saved-seed order is refused.

### WP-P16 Perennial care windows and thinning trade-off (P1)
- **Problem:** `daysPastWindow` counts pre-start days as late and counts wrap windows from before establishment; `nextTool`/`nextOpenDay` ignore whether the window is open; establishment seeds crop load at target while the factor only penalises load above target, so the yearly thin alert and per-acre charge buy no benefit.
- **Evidence:** `perennial/apple-orchard#M-01`, `#M-03`, `peach-orchard#M-02`, `cherry-orchard#L-01`.
- **Files:** `perennial-blocks.ts#daysPastWindow` (1622-1628), `#perennialBlockAlerts` (1679-1718), `#nextWindowOpen` (1635-1646), `#perennialBlockView` (1528-1603), `#establishBlock` (455), `#thinFruit` (567-610), `#perennialBlockFactor` (1488-1491), `#harvestBlock` (1014-1033), `registry/perennial-blocks.ts#careWindowData` (129-133).
- **Change:** Return 0 before a plain window opens and cap lateness at the block's alive span; check `inWindow` before naming a tool and return `end_day` while closed; make `nextWindowOpen` null/now while open; make load a real trade-off or stop charging and alerting at/below target.
- **Acceptance:** day 50 before the 100-160 thin window gives `late = 0`, `nextOpenDay 100` and no thin hint, and overload-then-thin improves the factor; day 191 gives `late = 31`, severity medium; a day-200-established block gets no false prune lateness; target load produces no alert or charge.

### WP-P17 Lien guard on donation and disposal (P2)
- **Problem:** The sale outlet refuses pledged lots, but the donation product branch and refused-lot disposal never call `lienSaleGuard`; `sellPerennialFruitLot` also discards the guard's `reason`/`enablingTool`.
- **Evidence:** `perennial/apple-orchard#M-04`, `cherry-orchard#L-09`, `vineyard-grape#M-04`.
- **Files:** `community.ts` donate branch (1380-1515), `#disposeRefusedLotForDonation` (217-245), `tools/registry/value-added-processing.ts#disposeRefusedLotForProcessing` (35-75), `perennial-blocks.ts#sellPerennialFruitLot` (1192-1195), `registry/perennial-blocks.ts` (390), contrast `market-channels.ts` (700-720).
- **Change:** Call `lienSaleGuard(...)` before donation transfer/disposal and return `SALE_REQUIRES_LIEN_RELEASE` with the guard's enabling tool; propagate reason and tool through the sale result.
- **Acceptance:** a pledged lot cannot be donated and a pledged sale names the enabling tool; after release the donation/sale succeeds and consumes the lot once.
- **Coordination:** same shared outlet-gate family as plan 07 WP-S01 and plan 06 WP-F01 - one owner for the helper.

### WP-P18 Perennial block accounting/state integrity (P2)
- **Problem:** The structures NAV bucket is priced at full basis while removal credits worn resale (difference sits in `environmentalQuality`); no invariant ties a block to exactly one `PERENNIAL-<fieldId>` structure; a paid prune stamps the frost-injury year and suppresses later harder freezes; `qualityFactor` scales both quantity and grade price.
- **Evidence:** `perennial/apple-orchard#M-05`, `#L-05`, `peach-orchard#L-06`, `cherry-orchard#L-07`.
- **Files:** `scoring.ts#structureNavBasisCents` (453-460), `#structureWriteDownCents` (462-481), `#environmentalQualityBreakdown` (607-611), `perennial-blocks.ts#removeBlock` (1352-1386), `#pruneBlock` (557-560), `#blockWinterInjuryPctForCold` (745), `#harvestBlock` (1014-1033), `invariants-extra.ts` (197-203, 513-529), `registry/structures.ts` (56-82).
- **Change:** Price the structures bucket at condition-adjusted resale (total NAV unchanged); assert block presence iff exactly one matching structure; track the cleared injury stamp separately or allow a new stamp on greater severity; decide whether quality drives grade only or both, and document/calibrate.
- **Acceptance:** after wear `breakdown.structures` equals removal salvage, removing a block removes both records and the invariant passes, and a hard freeze after an early prune stamps new injury; total NAV is unchanged; deleting only the structure fails the invariant with a named field.

### WP-P19 Copper dose stamp and write-off (P2)
- **Problem:** The minerals handler neither checks nor writes the copper dose stamp, so repeated same-day calls re-apply health loss, seeded deaths and the vet charge; the dead head's value leaves the herd but no livestock write-off reaches the ledger; copper composition and species scope are engine-only.
- **Evidence:** `input/mineral-mix-species-safety#MIN-01`..`#MIN-03`.
- **Files:** `registry-livestock-followups.ts` (744-833), `livestock-nutrition.ts#copperDoseStampKey` (894-900), `#applyNightlyCopperDose` (913-965), `#applyCopperPoisoning` (778-790), `registry-livestock.ts` (755-793), `livestock-value.ts#livestockWriteOffEntries` (368-379).
- **Change:** Derive and check the stamp in `mineralsFollowup`, return `copperAlreadyDosed: true` without re-settling, append the stamp after a fresh dose; post the write-off with the vet entry; move composition/species scope into the product catalog.
- **Acceptance:** a second same-day minerals call reports `copperAlreadyDosed`, posts no vet entry and changes no health/head, and the livestock account reconciles after a poisoning; a clean sheep-mineral dose posts no write-off.

### WP-P20 Fertilizer and lime application effects from state (P2)
- **Problem:** Applied quantities and effects are not derived from persisted state: worn-spreader metering is recorded but not settled; urea rain volatilisation passes a literal 0; wet-spring retention is a caller default; P/K runoff only runs on "managed" fields; P placement is always surface; lime's surface credit never reaches the claimed full pH correction; lime orders reserve no inventory; max-rate caps are unpublished.
- **Evidence:** `inputs/nitrogen-fertilizer#N-1`, `#N-2`, `inputs/phosphate-potash#PK-1`, `inputs/lime#L-1`.
- **Files:** `crop-operations.ts` (513-520, 557-581, 668-677, 741-761, 1947-2025), `nutrient-timing.ts` (90-126, 316-331, 358-402, 445-490), `work-order-planning.ts` (388-423), `agronomy-field-weather.ts` (157-367), `registry-work-order-lime.ts` (103-112), `soil.ts` (723-730, 777-786, 1342-1352, 1392-1397).
- **Change:** Persist and settle the metered rate; derive weather inputs from history; treat a non-zero P/K pool or recent application as managed and share one runoff authority with status views; record real placement; carry the original lime rate into the tillage incorporation branch; add lime reservations and an idempotency key; publish per-product caps in the guide.
- **Acceptance:** a worn spreader applies and consumes 0.62x, 20 mm rain on unincorporated urea shows 0.55 retention, and 2 t/ac surface-then-till equals an incorporated pass; calibrated spreader and dry-spring results are unchanged.

### WP-P21 Perennial dead seams and refusal data (P2)
- **Problem:** Exported helpers/profile fields have no live caller (`recordBlockDiseasePressure`, `recordBlockSkippedYear`, `frostHarvestGateForField`, `chillHours`) while lat.md presents them as live; `NOT_BEARING` and establishment refusals return bare codes without age/next year/enabling tool; the tool catalog claims order collisions that no longer exist.
- **Evidence:** `perennial/apple-orchard#L-02`, `#L-04`, `#L-08`, `#L-10`.
- **Files:** `perennial-blocks.ts#recordBlockDiseasePressure` (791-813), `#recordBlockSkippedYear` (860-902), `#PERENNIAL_PROFILES` (117-186), `#harvestBlock` (986-993), `#establishBlock` (413-424), `water-operations.ts#frostHarvestGateForField` (779-811), `lat.md/crops.md:103`, `lat.md/tool-catalog.md:65`.
- **Change:** Wire each helper into its real path or delete it and correct the doc; add `reason`, `ageYears`, `nextHarvestYearIndex` and `enablingTool` to refusals; update the catalog order range.
- **Acceptance:** a forced disease event persists pressure, lowers the factor and raises the alert, and a 1-year block refusal names the next bearing year and tool; a clean block keeps a neutral factor with no alert.

### WP-P22 Processing polish and invariants (P2)
- **Problem:** Postharvest premium bands do not cover the fixed per-kg labour, `conditionPct` never changes, prompt/day-key conventions drift; healthy lots name no next tool, rows omit `sourceLotId`, `assertValueAddedState` checks no batch references or capacity, `sell_direct` ignores `product_id`, and the withdrawal probe ignores the lineage helper.
- **Evidence:** `processing/postharvest-lines#PH-05`, `butter-line#BL-08`, `#BL-09`, `cheese-line#CL-11`.
- **Files:** `postharvest.ts` (45-102, 133, 193, 378, 442, 527-531), `value-added-processing.ts` (783), `market-channels.ts#sell_direct` (474-476), `input-schema-fallbacks.ts` (1216-1275), `tools/registry/value-added-processing.ts` (167-295), `observe-alerts.ts` (2188-2203), `invariants-extra.ts` (941-993), `registry-livestock.ts` (2055-2065), `food-safety.ts#lotSourceHerdIds` (104-131).
- **Change:** Calibrate bands/minutes or publish the minimum viable lot value; add wear, repair and condition-driven capacity; share one day-key helper; resolve `product`/`productId` as `crop` aliases (or narrow the schema); add `enablingTool`, `sourceLotId`, grade counts and holding to readouts; assert batch references and capacity; use the lineage helper in the withdrawal probe.
- **Acceptance:** a high-value crop lot shows a positive net premium, `product_id` resolves the same lot as `crop`, a fresh lot names its sale tool and source, and a batch naming a missing line throws; a 26¢/kg potato lot reports its negative net, a spoiled lot still names disposal, and a clean herd is not blocked by another herd's treatment.

### WP-P23 Seed and variety catalog coverage (P2)
- **Problem:** Five crops have no variety rows, the realism seed-SKU table is a one-row stub, canonical ranking concatenates engine and catalog rows without de-duplicating, and sugar-beet population follows a hardcoded seeds/lb constant.
- **Evidence:** `inputs/seed-and-varieties#S-1`, `#S-2`, `#S-3`, `#S-5`.
- **Files:** `engine/varieties.ts` (30-186, 293-327), `catalog/data/varieties/varieties.json`, `catalog/data/realism/seed_skus.json`, `catalog/seed-populations.ts` (41-46, 83).
- **Change:** Add early/full-season rows for the missing crops (or publish a no-variety marker), populate or delete the SKU domain, de-duplicate by id preferring catalog rows, derive seeds/lb from the catalog rate with a sync test.
- **Acceptance:** `varietiesForCrop('barley')` returns at least two accepted ids and `corn_early_95rm` appears once; unknown ids still return `UNKNOWN_VARIETY` with the available list.

### WP-P24 Fixed-seed evidence for input/processing/perennial economics (P2)
- **Problem:** Every input product's efficacy magnitudes are provisional and no committed fixed-seed season or response benchmark exists, so profitability cannot be claimed from source.
- **Evidence:** `inputs/biochar#B-3`, `crop-protection#PRO-5`, `input/diesel#D-06`, `input/tmr-ration#TMR-07`.
- **Files:** `soil-amendments.ts` (28-65), `catalog/data/products/seed.json` (246-306), `feed.json` (111-114), `fuel.json`, `catalog/seed-populations.ts` (35-105), `crop-nutrients.ts` (158-188).
- **Change:** Add committed fixed-seed 365-day response benchmarks with published bands per input family (or mark an entity non-evaluable economically), recording NAV/expense/revenue for seed 42.
- **Acceptance:** the committed report reproduces the same net return for seed 42; an untreated/low-input control returns less by a documented margin without a harness fault.

## 5. Suggested session split

| Sub-session | Work packages | Rationale |
|---|---|---|
| A - Processing settlement | WP-P01, WP-P02, WP-P03 | P0s in one engine |
| B - Processing outlets | WP-P04, WP-P05, WP-P11, WP-P12, WP-P13 | Sale/lot lifecycle |
| C - Processing lines | WP-P07, WP-P22 | Flower line + polish |
| D - Perennials | WP-P06, WP-P16, WP-P18, WP-P21 | One block context |
| E - Inputs | WP-P08, WP-P09, WP-P10, WP-P14, WP-P20 | Input catalog + application |
| F - Cross-cutting | WP-P17, WP-P19, WP-P23, WP-P24 | Low severity/evidence |

## 6. Coordination and deferral notes

- Shared files: `value-added-processing.ts`, `perennial-blocks.ts`, `soil-amendments.ts`, `markets.ts`, `structures.ts`, `tool-codes.ts`. Check `LEDGER.json`/`CORE_BACKLOG.json` for in-progress claims and `git status`; defer contended WPs to the back of your queue (see `00-coordination-and-deferral-protocol.md`).
- `core_proposals/06` frames the backlog side of flowers/processing; link it.
- Owner decisions: thinning as trade-off; quality drives grade only or both; ton metric vs short; winter swap refuse vs drain.

## 7. Definition of done

- Each P0/P1 WP lands with targeted positive/negative tests and a re-read of one representative audit.
- Only targeted checks; never the full suite or check chain.
- Record closed finding ids per audit path in the progress note.
