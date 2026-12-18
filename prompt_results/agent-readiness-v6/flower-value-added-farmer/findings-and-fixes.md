# Findings and fixes

Header: seed `--seed 1` (no dispatcher probe), ruleset `realism_v1`, opening `scenario.ts#buildStartingState`, active domains `farm/livestock/machinery/storage`, horizon 365 days / 4 phases / 1,460 ticks. Every finding is `[source-verified]` from the current `src/farmbench`; no runtime success is claimed. Prior-report items are treated as leads only.

| ID | Severity | Title | Status |
|---|---|---|---|
| VA-06 | Medium | Finished-good prices are in-code with no catalog `processed_*` rows | Still open (prior finding confirmed at current owner) |
| VA-07 | Medium | `sell_spot` has no explicit finished-good spoilage gate (latent bypass) | New |
| AUD-02 | Medium | Flowering-heat grade branch has no live caller for flower harvest | Still open (owner moved to the `evaluateFlowerQuality` call site) |
| VA-08 | Medium | Value-added production chain audit can never be "complete" | New |
| VA-09 | Medium | Dead decommission enabling tool traps line capital / blocks rebuild | New |
| VA-10 | Medium | Provenance readout loses the raw stem lot after full consumption | New (narrower than resolved VA-05) |
| VA-11 | Low | Profit lever says "raw kg lot", discouraging flower bunch processing | New |
| VA-12 | Low | Expiry alert's `sell_direct` hint fails on the florist channel | New |

No Critical or High finding was established. VA-07 is currently fail-closed by the absence of catalog rows; it becomes High if VA-06 is fixed without adding the gate.

---

## VA-06 — Medium — Finished-good prices are in-code with no catalog `processed_*` rows

**Evidence class:** `[source-verified]` (and `[committed-artifact]` for the dated prompt note that first recorded it).

**Current reality.** `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (lines 56–196) carries `salePriceCentsPerKg` for all eight lines, including bouquet 4,200, wreath 3,600 and dried_flowers 5,800. `#finishedGoodPriceCentsPerKg` (206–214) slices `processed_` and reads that in-code table. `grep` over `src/farmbench/catalog/**/*.json` and `**/*.ts` finds no `processed_bouquet`, `processed_wreath` or `processed_dried_flowers` row. Consequences: the flower finished-good price has no catalog `source`/`confidence`, no `SOURCE_REGISTER` constant and no `CALIBRATION_BANDS` entry (unlike the fish price and strawberry estimate); `sell_spot` cannot price a processed lot (275–285 of `markets-tool-sell-spot.ts`); `get_value_added_status` publishes the in-code `profiles` directly.

**Fix (exact file/symbol).**
1. Add `processed_bouquet`, `processed_wreath`, `processed_dried_flowers` rows with `base_price.unit: 'kg'` and `base_price.amount_cents` equal to the three `salePriceCentsPerKg` values to `src/farmbench/catalog/data/products/` (new JSON shard or `products.json`), with `provenance: {source:'estimate', confidence:'low'}`.
2. Register matching provisional constants in `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER` and calibration bands in `src/farmbench/validity/calibration.ts#CALIBRATION_BANDS`.
3. Change `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` to resolve the catalog product first (passing a catalog accessor) and keep the in-code value only as a documented fallback for legacy catalogs.
4. Apply the VA-07 gate change in the same commit so adding rows cannot open a bypass.

**Positive regression.** With the catalog row present, `sell_product(product:'processed_bouquet')` and `sell_direct(channel:'food_hub', crop:'processed_bouquet')` pay the catalog-derived c/kg with a source badge in the receipt; `get_value_added_status` shows the same number as the catalog.

**Negative regression.** A caller-supplied `priceCentsPerKg` is echoed in `ignoredArgs` and never changes cash; an unknown `processed_*` id with no catalog row and no in-code profile returns `UNKNOWN_PRODUCT`; a spoiled processed lot is refused at `sell_spot` even once the catalog row exists.

---

## VA-07 — Medium — `sell_spot` has no explicit finished-good spoilage gate (latent bypass)

**Evidence class:** `[source-verified]`.

**Current reality.** `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (267–285) prices a lot from a market quote or `catalog.crops` base price; a `processed_*` id has neither today, so sale returns `INVALID_SALE`. The handler's hold check uses `lotConsumptionBlock(..., requireTraceability: residueTestRequired(productId))` (428–436), which tests holds/quarantine and lot-level traceability but **not** `finishedGoodSaleGate` or `batch.spoiled`. `engine/markets.ts#sellSpotLot` (994–999) gates graded lots via `gradedLotSettlementBlock` but has no finished-good gate. `finishedGoodSaleGate` is applied only in `markets.ts#sellFinishedGoodLot` (239–250), `market-channels.ts#sell_direct` (876–894) and `markets-specialty.ts` (962–979). Thus the only thing preventing a spoiled processed lot from being sold through `sell_spot` today is the missing catalog row — a safety property by omission.

**Fix (exact file/symbol).** In `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, inside the lot-resolution branch (after line 436 and before pricing), call `finishedGoodSaleGate(state, lot, state.clock)` from `engine/value-added-processing.ts` when `lot.productId.startsWith('processed_')` and return its code with `settlementCents: 0` and `enablingTool:'dispose_expired_finished_good'` for `EXPIRED_PRODUCT`. Mirror the same guard in `src/farmbench/engine/markets.ts#sellSpotLot` next to `gradedLotSettlementBlock` (994–999) so a graded *and* finished lot cannot slip through any internal caller. Do this before or together with VA-06.

**Positive regression.** After a bouquet batch expires at Night, `sell_spot(product:'processed_bouquet', lotId:<spoiled>)` returns `EXPIRED_PRODUCT`, cash unchanged, lot still present for disposal.

**Negative regression.** A fresh, traceable processed lot with no withdrawal passes the new gate and settles at the engine register; a caller cannot clear a spoil flag by passing `grade` or `priceCents`.

---

## AUD-02 — Medium — Flowering-heat grade branch has no live caller for flower harvest

**Evidence class:** `[source-verified]`; `lat.md/flowers.md` claim is `[committed-artifact]` documentation that disagrees with source.

**Current reality.** `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` (56–80) computes `heatLossPct` from `FLOWERING_HEAT_RULES` for flower crop ids and subtracts it from the grade score. The only production caller of `evaluateFlowerQuality` is `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (921–932), which passes `cumulativeQuality`, infection, hail, frost, water stress and `delayedDays` but **omits `floweringHotDays`**. The persisted counter exists (`agronomy.ts:1973`, `crop-zones.ts:755`) and `floweringHeatGroup` routes both flower ids (`crop-zones.ts:1776–1777`), and `FLOWERING_HEAT_RULES.cut_flowers/sunflower_flowers` are defined (`timing-curves.ts:657–674`), so hot blooms can kill a stand through `crop-kill-gates` but cannot downgrade a harvested flower grade. `lat.md/flowers.md:39` asserts the grade path is live — documentation drift.

**Fix (exact file/symbol).** Add `floweringHotDays: input.stand.floweringHotDays` to the `evaluateFlowerQuality({...})` call in `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (lines 921–932). Keep the branch in `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`; no new constant is needed. Update `lat.md/flowers.md:39` only after the code change (documentation edit is outside this audit).

**Positive regression.** Two otherwise identical flower stands with `floweringHotDays: 0` and `floweringHotDays >= FLOWERING_HEAT_RULES[cut_flowers].minimumHotDays` produce different `grade`/`valueFactor` from `harvestQualityOverlay`, with the hot stand lower.

**Negative regression.** `floweringHotDays` absent or zero leaves the grade unchanged; a non-flower crop never consults the flower heat rule.

---

## VA-08 — Medium — Value-added production chain audit can never be "complete"

**Evidence class:** `[source-verified]`.

**Current reality.** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` calls `recordChainAudit` with `status:'complete'`, `chainId: VALUE_ADDED_CHAIN.id`, `dutyId: VALUE_ADDED_PRODUCTION_DUTY_ID`, `evidenceTool:'process_value_added_batch'` (1109–1164). `VALUE_ADDED_PRODUCTION_DUTY_ID = 'cleanout'` (`lifecycle-chains.ts:418–421`). `src/farmbench/engine/chain-audit.ts#recordChainAudit` derives status from `dutyEvidenceFor` (100–114), which only accepts a completed work order whose `operation === dutyId` or is in `duty.toolNames`; value-added batches are synchronous tool calls with no work order, so `hasEvidence === false` and the status is forced to `'missing'` (139–146). `chainAuditReport(...).traceable` therefore never includes the value-added chain; `get_chain_audit` always reports a missing cleanout duty after production.

**Fix (exact file/symbol).** Extend `src/farmbench/engine/chain-audit.ts#dutyEvidenceFor` to accept explicit engine evidence for tool-driven duties, e.g. add an optional `evidence?: {kind:'value-added-batch'; batchId:string; sourceLotId:string}` parameter to `recordChainAudit`'s input and treat a batch with a non-empty `sourceLotId` as evidence when `duty.toolNames` contains the calling tool. Call it from `processValueAddedBatch` with the new `batch.id`/`batch.sourceLotId`. Keep the state-derived rule: no batch ⇒ no complete status; a caller-supplied `status:'complete'` still cannot self-certify.

**Positive regression.** After one successful batch, `get_chain_audit` shows `value-added/cleanout` status `complete` with `evidenceTool:'process_value_added_batch'` on the current year/day.

**Negative regression.** A rejected batch (no source lot / `NO_PROVENANCE`) writes no audit row; a manual `record_chain_audit` with `status:'complete'` and no evidence row stays `missing`.

---

## VA-09 — Medium — Dead decommission enabling tool traps line capital and blocks rebuild

**Evidence class:** `[source-verified]`.

**Current reality.** `src/farmbench/tools/registry/structures.ts#structureInUse` refuses to sell a structure that backs a value-added line and returns `enablingTool:'decommission_processing_line'` (77–83); the post-harvest branch returns `decommission_postharvest_line` (85–91). Neither name is registered anywhere in `src/farmbench/tools/**/*.ts`. The engine helpers `value-added-processing.ts#decommissionProcessingLine` (836) and the post-harvest equivalent have no live caller. With `MAX_PROCESSING_LINES = 6`, capital in a line cannot be released through the public surface and a wrong-kind line cannot be replaced. Additionally, `buildProcessingLine` mints its id with `lines.length + 1` (758) while `decommissionProcessingLine` retains the structure row (831–834), so a decommission→rebuild without a prior `sell_structure` would reuse a live structure id and fail the structure-uniqueness invariant.

**Fix (exact file/symbol).**
1. Add a `decommission_processing_line` entry to `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` (order ≈ 146.4, domain `field_work`, phase `M/A/E`, reads `lineId`/`line_id`) invoking `decommissionProcessingLine(state, lineId, state.clock)`; return its `PRECONDITION_FAILED` with active batch ids unchanged.
2. Add `decommission_postharvest_line` to `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` against the post-harvest helper.
3. Replace `lines.length + 1` in `src/farmbench/engine/value-added-processing.ts#buildProcessingLine` (758) with a persisted monotonic `lineSequence` on `ValueAddedState`, updated by `buildProcessingLine` and never decremented by decommission, mirroring `batchSequence` (672–673).

**Positive regression.** Build bouquet → process one batch → sell it → decommission line → `sell_structure` succeeds and returns capital → rebuild bouquet on a later day produces a new, unique `VAL-...` id and works.

**Negative regression.** Decommission while a batch has positive output quantity returns `PRECONDITION_FAILED` with `activeBatchIds`; rebuilding the same kind in the same year after a decommission never reuses an existing structure id.

---

## VA-10 — Medium — Provenance readout loses the raw stem lot after full consumption

**Evidence class:** `[source-verified]`.

**Current reality.** `processValueAddedBatch` stamps `processedFromLotId = source.id` (1129) and retains `batch.sourceLotId`/`sourceProductId` (1065–1066). `src/farmbench/tools/registry/quotes.ts#getLotProvenance` resolves the raw lot only by searching the current `state.inventory` (628–634). `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` deletes a lot when the consumed quantity equals the lot quantity (891–892). A small flower harvest that fits a line's daily kg capacity is fully consumed, so `sourceLotId`, `rawBunchLotId` and the `rawBunch` block in the readout become null even though the batch holds the lineage. Sale still works (`finishedGoodSaleGate` reads `batch.sourceLotId`, not inventory), so this is an observability gap, not a sale gate failure. VA-05 remains resolved for partially consumed lots.

**Fix (exact file/symbol).** In `src/farmbench/tools/registry/quotes.ts#getLotProvenance` (628–659), when `lot.processedFromLotId` is not found in `state.inventory`, fall back to `state.extendedSystems?.valueAdded?.batches.find(b => b.outputLotId === lot.id)` and source `sourceLotId`/`sourceProductId` from that batch; emit `rawBunchLotId: batch.sourceLotId` and a `rawBunch` block with `productId: batch.sourceProductId` and `traceabilityLotId: batch.sourceLotId` (no fabricated grade/flowerQuality when the raw lot row is gone). Optionally retain a compressed raw-lot snapshot on `ProcessingBatchState` in `value-added-processing.ts` for fully consumed sources.

**Positive regression.** A batch that fully consumes a `cut_flowers` bunch lot still returns `sourceLotId`, `rawBunchLotId` and `productId:'cut_flowers'` from `get_lot_provenance`.

**Negative regression.** A finished lot with neither `processedFromLotId` nor a matching batch returns `sourceLotId:null` and no fabricated raw-bunch fields; a raw lot with no finished-good descendant is unchanged.

---

## VA-11 — Low — Profit lever says "raw kg lot", discouraging flower bunch processing

**Evidence class:** `[source-verified]`.

**Current reality.** `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` (39–42) advertises `value_added_batch` with `requires: 'an owned processing line and a raw kg lot'`, while the public tool description (`registry/value-added-processing.ts:116`) says "raw kg lot or flower bunch lot" and the engine accepts bunches (`value-added-processing.ts#rawLotQuantityKg`, 272–282). A text-only agent planning around levers may never attempt a bouquet batch.

**Fix (exact file/symbol).** Change the `requires` string in `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` entry `value_added_batch` (line 42) to `'an owned processing line and a raw kg or flower-bunch lot'`. No engine logic change.

**Positive regression.** `get_profit_levers` with a flower bunch lot in inventory reports `value_added_batch` as available with the corrected prerequisite text.

**Negative regression.** With no line or no raw lot the lever is still filtered out by `visibleProfitOpportunities`; the text change never makes an unavailable lever appear.

---

## VA-12 — Low — Expiry alert's `sell_direct` hint fails on the florist channel

**Evidence class:** `[source-verified]`.

**Current reality.** `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts` (2283–2294) publishes pending-expiry alerts with `enablingTool:'sell_direct'`. `src/farmbench/tools/registry/market-channels.ts#sell_direct` derives `expectedUnit` from `channel.capacity_unit` and filters lots by unit (597–611); `florist_direct` declares `capacity_unit:'bunch'` (`catalog/data/markets/markets.json:108`) while finished lots are `unit:'kg'`, so following the hint with the obvious florist channel returns `INSUFFICIENT_INVENTORY`. `sell_product` and a generic channel such as `food_hub` work.

**Fix (exact file/symbol).** In `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts` (2289), set `enablingTool:'sell_product'` for finished-lot expiry alerts, or publish a second hint `sell_direct channel=food_hub`; optionally add a kg-accepting `florist_finished` direct channel to `catalog/data/markets/markets.json` with `accepted_grades: ['florist_a','florist_b','florist_c']` and no `capacity_unit` declaration.

**Positive regression.** A pending-expiry bouquet batch alert names a tool/channel pair that settles the lot in one call.

**Negative regression.** No alert is emitted when no batch is within `VALUE_ADDED_PENDING_EXPIRY_DAYS`; a spoiled batch emits the separate `value_added:spoilage` alert instead.

---

## Resolution/verification map

| Item | Prior status | Current status | Evidence |
|---|---|---|---|
| VA-05 provenance to raw bunch lot | Resolved | Resolved (with new VA-10 edge case) | `quotes.ts#getLotProvenance` 628–659 |
| AUD-03 buyer standing before pricing | Resolved | Resolved | `markets.ts:176–177`; `market-channels.ts:490–501` |
| VA-04 packaging state / tool arg | Half-resolved | Resolved | `registry/value-added-processing.ts:131–138`; `input-schema-fallbacks.ts:240`; `value-added-processing.ts:1025–1080` |
| VA-06 in-code prices / no catalog rows | Open | Open | `PROCESSING_LINES:56–196`; catalog grep empty |
| AUD-02 flower heat branch | Open | Open (no live caller) | `crop-quality.ts:921–932` omits `floweringHotDays` |
