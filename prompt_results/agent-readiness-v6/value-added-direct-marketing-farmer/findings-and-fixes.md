# Findings and fixes

Ranked by severity. Every finding is `source-verified` unless marked otherwise. No source, test, catalog, configuration or `lat.md` file was modified during this audit.

Severity rubric (from the prompt): **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

Summary: **0 Critical, 2 High, 2 Medium, 8 Low**. No state-corruption or harness-crash finding was proven. The strongest issues are a lien bypass on processing and a missing graded-lot gate at the specialty outlet.

---

## High

### VA-01 - Processing consumes pledged collateral and mints an unpledged lot, so a lender's lien silently disappears
- **Where:** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (887-1190) and `src/farmbench/engine/postharvest.ts#processHarvestLot` (500-732); public handlers `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` (117-175) and `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (112-131). Contrast the guarded sale path `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` (208-215) and `src/farmbench/engine/lender.ts#lienSaleStatusForLot`.
- **Evidence:** Neither processing function (nor its handler) calls `lienSaleStatusForLot`, `lienSaleGuard` or reads `programsState.applications`. `consumeInventoryQuantity` removes the pledged source lot, and the new `VAL-LOT-*` / `*-GRADED` id is not in the pledge record. `record_collateral_pledge` (`finance-credit.ts:1409`, `lender.ts#recordCollateralPledge`) keys the pledge by inventory lot id. Every other consuming outlet - spot, elevator, direct, donation, insurance, collateral - asks the shared lien query first.
- **Impact:** An agent can pledge a raw lot, borrow against it, process it, and sell the finished lot through `sell_direct`/`sell_product`, which check the lien on the *new* lot id and find none. The collateral vanishes without `pay_off_lien`/`release_lien`.
- **Fix:** At the top of `processValueAddedBatch` and `processHarvestLot`, call `lienSaleStatusForLot(state, lotId)` and return `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool` (`pay_off_lien` until a payoff is posted, then `release_lien`). Alternatively propagate the pledge to the output lot id. Add the same guard to `disposeExpiredFinishedGood`/`disposeExpiredGradedLot` so pledged lots cannot be disposed away.
- **Positive regression:** Pledge a raw milk lot, attempt `process_value_added_batch` -> refused with `SALE_REQUIRES_LIEN_RELEASE`; post the payoff and release the lien -> the same call succeeds and the finished lot is unpledged.
- **Negative regression:** An unpledged raw lot processes normally, and a pledge on a *different* lot does not block it.

### VA-02 - `settle_specialty_contract` sells expired/spoiled and withdrawal-held graded lots because it skips the graded-lot gate
- **Where:** `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` settle handler (822-1640; lot gates 905-980, pricing 1242-1318). Shared gates: `src/farmbench/engine/value-added-processing.ts#gradedLotSettlementBlock` (527-545) and `#gradedLotSaleGate` (481-512); `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` (590-625).
- **Evidence:** The handler gates only through `assertLotSaleable` (moisture/ornamental), `lienSaleGuard`, the saved-trait check and `finishedGoodSaleGate` for `processed_*`. It never calls `gradedLotSaleGate`, `gradedLotSettlementBlock` or `lotGradeHoldQuarantineBlock`. `-GRADED` lots from `processHarvestLot` keep their crop product id, so `marketPrice(market, marketCrop(lot.productId))` is positive and the lot settles. Other outlets all apply the graded gate: `market-channels.ts:854`, `markets.ts:212,1019`, `logistics.ts:1536`, and `markets.ts#sellSpotLot` via `gradedLotSettlementBlock:994`.
- **Impact:** An expired, spoiled or treatment-withdrawal-blocked graded lot can still be sold at the specialty outlet for commodity cash, defeating the dated shelf-life and withdrawal gates the rest of the engine enforces. The same omission lets quarantined/held lots settle if they carry a market quote.
- **Fix:** Before pricing, call `gradedLotSettlementBlock(state, lot, clock)` and `lotGradeHoldQuarantineBlock(lot, clock)`; return the block code with its `enablingTool` and `settlementCents: 0`.
- **Positive regression:** Grade a crop lot, advance past its 7-day life (or process it from a treated herd), call `settle_specialty_contract` -> refused `EXPIRED_PRODUCT`/`WITHDRAWAL_ACTIVE` with `dispose_expired_finished_good`/`get_food_safety_status`.
- **Negative regression:** A fresh graded lot still settles, and an ordinary ungraded grain lot is unaffected.

---

## Medium

### VA-03 - The value-added production duty is recorded as `missing` on every real batch because audit evidence only accepts work orders
- **Where:** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (1109-1164, `recordChainAudit` call), `src/farmbench/engine/chain-audit.ts#dutyEvidenceFor` (101-114) and `#recordChainAudit` (117-191), `src/farmbench/engine/lifecycle-chains.ts#VALUE_ADDED_CHAIN` (360-411).
- **Evidence:** `processValueAddedBatch` records the `cleanout` duty with `status: 'complete'` and `evidenceTool: 'process_value_added_batch'`. `recordChainAudit` recomputes status through `dutyEvidenceFor`, which only scans `state.workOrders` for a completed order whose operation is the duty id or in `duty.toolNames`. Processing is a direct tool call and creates no work order, so `hasEvidence` is false and the row is persisted as `missing` (overwriting any same-day row because of the `(chain,duty,year,day)` duplicate key). `chainAuditReport.traceable` can therefore never become true for the value-added chain, and `verification.ts:906` / `community.ts:382` read that report.
- **Impact:** A successful batch writes a false negative audit record; any traceability-gated read or donation path that depends on chain completeness sees the value-added chain as incomplete no matter how well the agent processes.
- **Fix:** Make `dutyEvidenceFor` accept state-derived evidence for direct-tool duties - for the production duty, an active `valueAdded.batches` row whose `sourceLotId`/`processedFromLotId` lineage exists and whose production day is within the chain season, or an operations-log row bound to that batch id - instead of requiring a work order. Keep caller `status` untrusted.
- **Positive regression:** Process one batch -> `chainAuditReport` shows `cleanout` complete (not missing), and `traceable` becomes true once the remaining duties are recorded.
- **Negative regression:** A random log entry or a batch from a previous year does not satisfy the duty; with no batch the row stays `missing`.

### VA-04 - The butter line loses value at every outlet: register revenue is below processing cost before the raw milk is priced
- **Where:** `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES.butter` (70-82), `#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` (398), `#finishedGoodPriceCentsPerKg` (206-214); channel premiums `src/farmbench/catalog/data/markets/markets.json` (`direct_csa` 22%); milk base price `src/farmbench/catalog/data/products/livestock.json` (`milk` 42c/lb); certification premium `src/farmbench/engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION` (9%).
- **Evidence:** Per raw kg of milk: revenue `0.045 x 9,500 = 427.5c`; processing cost `9 x 25 + 260 = 485c`. `sell_product` pays 427.5c. The best direct case is `427.5 x 1.22 x 1.09 = 568.6c` against `485 + 92.6 = 577.6c` for catalog milk. Only a simultaneous near-floor milk component multiplier, the maximum channel premium and the certification premium could break even; a normal batch loses 57-150c per raw kg. Compare cheese (`935 - 870 = +65c` before milk), curing (`+1,070c`) and freezing (`+825c`).
- **Impact:** The advertised butter line is value-destroying. An agent that follows the "process raw milk" loop with butter reduces NAV relative to selling the milk, and the profile's own comment claims each price "recover[s] the raw input plus labour/energy... leaving a modest margin".
- **Fix:** Recalibrate `PROCESSING_LINES.butter.salePriceCentsPerKg` (to at least ~6,600c at the current yield/cost to cover catalog milk at a zero premium), or raise `yieldRatio`/lower `labourMinutesPerKg`/`energyCentsPerKg`. Add a calibration test asserting `yieldRatio x salePriceCentsPerKg >= labourMinutesPerKg x 25 + energyCentsPerKg + catalog input value` for every line at the best published channel premium.
- **Positive regression:** Source milk, process butter, sell through the CSA channel -> profit above the raw milk value.
- **Negative regression:** The calibration test fails any line whose register revenue cannot cover processing plus input cost; a low-premium channel still cannot rescue it.

---

## Low

### VA-05 - Expired finished goods are blocked before they are disposable, and two outlets name the wrong recovery tool
- **Where:** `src/farmbench/engine/value-added-processing.ts#disposeExpiredFinishedGood` (1308-1382, `batch.spoiled` requirement at 1324) vs `src/farmbench/engine/postharvest.ts#disposeExpiredGradedLot` (798-871, `gradedLotExpired`); refusal hints `market-channels.ts:876-894` and `markets-specialty.ts:962-979`.
- **Evidence:** The sale gate blocks at `now >= expiry`, but the Night pass sets `spoiled` later. Between expiry and the next Night the finished lot is unsaleable and `dispose_expired_finished_good` returns `PRECONDITION_FAILED`. `sell_direct` maps `EXPIRED_PRODUCT` to `get_food_safety_status` and the specialty outlet to `process_value_added_batch`; the Night notice and the status readout name `dispose_expired_finished_good`.
- **Impact:** One day of dead-end recovery friction, plus misleading hints.
- **Fix:** Let disposal run when `gradedLotExpired`/the batch expiry ordinal has passed, not only when `spoiled`; return `dispose_expired_finished_good` for every `EXPIRED_PRODUCT` refusal.
- **Positive regression:** An expired, not-yet-Nighted lot disposes successfully with the tool named in the refusal.
- **Negative regression:** A fresh lot refuses `PRECONDITION_FAILED`, and a second disposal of the same lot is refused by the once key.

### VA-06 - Finished-good readouts disagree with settlement and with channel discovery
- **Where:** `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` `get_value_added_status` (242-299), `src/farmbench/tools/registry/quotes.ts` channel rows (304-358), `src/farmbench/tools/registry/market-channels.ts` sale (938, 1192-1196).
- **Evidence:** `expectedRevenueCents = registerPrice x lot.quantity` ignores the direct premium, certification premium and grade haircut actually applied. `get_market_channels` filters `channel.crop_ids.includes(cropId)`, and no channel lists a `processed_*` id, so a finished product returns zero channels although `sell_direct` accepts it; with no crop id the read uses the `*` bucket while the sale increments `channel:processed_<kind>:bu`.
- **Impact:** The agent cannot see the realizable price or remaining capacity for a finished good from the read tools.
- **Fix:** Label the status figure as register gross or run it through the same channel/grade stages; include finished-good-compatible direct channels in `get_market_channels` and use `directSalesCounterKey` for both read and write.
- **Positive regression:** `get_market_channels` with `processed_cheese` lists the CSA channel and the same remaining capacity the sale decrements; status expected revenue equals the sale receipt for a named channel.
- **Negative regression:** Raw-crop channel rows are unchanged.

### VA-07 - Line condition is dead state: capacity never degrades and there is nothing to repair
- **Where:** `src/farmbench/engine/postharvest.ts#PostharvestLineState.conditionPct` (129-135, built 100 at 384-390, read at 509) and `src/farmbench/engine/value-added-processing.ts#ProcessingLineState` (553-558); structure wear `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight`.
- **Evidence:** No writer updates `postharvest.lines[].conditionPct`; processing lines have no condition field; both processing functions read only capacity/profile. `structuresWearNight` ages `state.structures`, which changes resale value but not capacity.
- **Impact:** A worn processing asset runs at full capacity forever; the repair/capital-maintenance loop is cosmetic for this enterprise.
- **Fix:** Derive line capacity (or a throughput factor) from the shared structure condition, or remove `conditionPct` and document that lines have no wear; if capacity should degrade, add a repair path.
- **Positive regression:** A structure worn below a threshold reduces capacity and a repair restores it.
- **Negative regression:** A new line runs at full capacity and repair is not required.

### VA-08 - Value-added processing ignores crop-share and haul reservations
- **Where:** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (887-1190) vs `src/farmbench/engine/postharvest.ts#processHarvestLot` (536-547) and `src/farmbench/engine/markets.ts#sellSpotLot` (1000-1013).
- **Evidence:** Post-harvest and spot sales refuse a lot reserved by a scheduled crop-share delivery or a pending haul; the value-added processor consumes it with no reservation check.
- **Impact:** A scheduled crop-share delivery or haul work order is left pointing at a consumed lot.
- **Fix:** Sum `cropShareReservedQuantity` and `haulReservedQuantity` for the lot before consuming; refuse with `PRECONDITION_FAILED` and the enabling tool.
- **Positive regression:** A lot reserved for crop share cannot be processed.
- **Negative regression:** An unreserved lot processes normally.

### VA-09 - Finished-good shelf life ignores storage conditions
- **Where:** `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (`shelfLifeDays`), `#PACKAGED_SHELF_LIFE_BONUS_DAYS` (296), `#advanceProcessingNight` (1196-1305).
- **Evidence:** Shelf life is the profile constant plus 7 days if packaged; no cooler, temperature or structure is read. `postharvest` graded lots are always 7 days.
- **Impact:** The "storage conditions" half of the shelf-life mechanic does not exist; a cooler investment cannot preserve finished goods.
- **Fix:** Couple expiry to the lot's storage structure holding temperature (extend/shorten life), or remove the storage-condition claim from the documentation.
- **Positive regression:** Butter stored in a working cooler outlives butter stored on a bench.
- **Negative regression:** Moving an already-spoiled batch to a cooler does not revive it.

### VA-10 - Direct sales never exercise a delivery window, so buyer standing only rises
- **Where:** `src/farmbench/engine/direct-channels.ts#directDeliveryOutcome` (162-191), sale call `src/farmbench/tools/registry/market-channels.ts` (940-944, 1307-1332).
- **Evidence:** A direct sale creates no delivery booking; the outcome is `fulfilled && onTime` unless a pre-existing `delivery_miss` marker or past-due booking exists. Every sale applies `directStandingDelta(true,true) = +2`.
- **Impact:** The advertised late/miss standing mechanic is unreachable for direct channels; standing saturates at 100.
- **Fix:** Create and consume a delivery booking for direct orders (or resolve on-time from the channel's delivery window) before applying the standing delta.
- **Positive regression:** A late direct delivery lowers standing; an on-time one raises it.
- **Negative regression:** Another channel's miss does not change this channel's standing.

### VA-11 - `sell_direct` resolves the first matching lot even when it is blocked, hiding a valid lot behind an expired one
- **Where:** `src/farmbench/tools/registry/market-channels.ts` lot selection (603-683) and gate check (876-894).
- **Evidence:** `matchingLots` is not filtered by `gradedLotSaleGate`/`finishedGoodSaleGate`; `lot = requestedLot ?? eligibleLots[0]`. If the first lot of the product is expired, the call refuses `EXPIRED_PRODUCT` even when another saleable lot exists.
- **Impact:** Recoverable only by naming `lotId` explicitly; the refusal does not say that.
- **Fix:** Filter the candidate list through both gates before selecting, and point `EXPIRED_PRODUCT` at `dispose_expired_finished_good`.
- **Positive regression:** With one expired and one fresh lot, the sale picks the fresh one.
- **Negative regression:** With only expired lots the call still refuses with the disposal hint.

### VA-12 - The value-added state invariant does not validate the capacity ledger or batch references
- **Where:** `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState` (957-1009).
- **Evidence:** It checks caps, line kinds/ids, batch id shape/uniqueness, `producedDay`, `shelfLifeDays >= 1` and the high-water mark. It does not check `processedTodayKgByLine` against line capacity or finiteness, nor that `batch.lineId` names an owned line, `producedYearIndex` is a safe non-negative integer, `outputLotId` is unique, or `shelfLifeDays` is an integer (NaN passes the comparisons).
- **Impact:** A malformed seam written by a future path would pass silently and corrupt capacity or lineage.
- **Fix:** Add those bounds to `assertValueAddedState` and a matching post-harvest check for `processedKg` values and line ids.
- **Positive regression:** A hand-built state with `processedTodayKgByLine` above capacity or a batch naming a missing line throws.
- **Negative regression:** Exactly-at-capacity and a valid batch pass.
