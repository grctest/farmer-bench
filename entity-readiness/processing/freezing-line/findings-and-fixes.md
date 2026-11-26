# Findings and fixes — freezing

Severity-ranked, source-verified findings. `runtime-probed` evidence is absent by operator constraint. Every finding names an exact file/symbol fix and a positive and negative regression scenario.

## F1 — High: Repeat build has no idempotence guard

**Evidence and class (source-verified).** `engine/value-added-processing.ts#buildProcessingLine` (340-408) derives its id from `lines.length + 1` (354) and only caps the collection at `MAX_PROCESSING_LINES = 6` (348-350); a second build of the same kind succeeds, posts another full capital debit and appends another NAV-bearing structure. `engine/state/invariants.ts#assertStateInvariants` checks uniqueness of ids but both ids are distinct, so it cannot catch the duplicate.

**Exact fix.** Add a per-kind guard in `engine/value-added-processing.ts#buildProcessingLine` before the ledger posting: reject when `lines.some(l => l.kind === kind)` with a specific `ALREADY_INSTALLED` code and unchanged state/ledger; keep the six-line cap as a separate `RECORD_CAP_EXCEEDED` path.

**Regression — positive.** A second `build_processing_line` with the same kind returns `ALREADY_INSTALLED`; cash, ledger and `structures` are bit-identical to before the call, and a different kind still builds.

**Regression — negative.** First build succeeds once and posts exactly the profile capital; a sixth line still hits `RECORD_CAP_EXCEEDED` and a seventh never posts.

## F2 — High: `sell_direct` lien guard keys on product id, not lot id

**Evidence and class (source-verified).** `tools/registry/market-channels.ts#sell_direct` (338-348) passes `crop` (for example `processed_cheese`) to `engine/lender.ts#lienSaleGuard`, whereas `tools/registry/markets.ts#sellFinishedGoodLot` (130) passes `lot.id`. `lender.ts#isCollateralPledged` (482-486) matches the exact `collateral:<id>` string, so a finished lot pledged by lot id is sellable through the direct channel without a release.

**Exact fix.** In `tools/registry/market-channels.ts#sell_direct`, resolve the sale lot first (lines 425-442) and pass `lot.id` to `lienSaleGuard`, including the lot id in the rejection `data`; keep `crop` only as descriptive context.

**Regression — positive.** A pledged finished lot is refused with `SALE_REQUIRES_LIEN_RELEASE` and a lot id at `sell_direct`, and settles only after `release_lien` names that lot id.

**Regression — negative.** An unpledged lot still settles through the same channel with unchanged price math; `sell_product` continues to block the same pledged lot.

## F3 — Medium: No duplicate-batch guard in `processValueAddedBatch`

**Evidence and class (source-verified).** `engine/value-added-processing.ts#processValueAddedBatch` (411-600) only caps batch count (463-465). Calling it twice on the same still-existing raw lot mints a second `VAL-BATCH-n` / `VAL-LOT-…` pair and a second cost posting, so the prompt's duplicate-batch rejection does not exist.

**Exact fix.** Add a guard after the source lookup: if any batch has `sourceLotId === lotId` and the same output lot still exists, return `DUPLICATE_BATCH` with unchanged state/ledger; alternatively stamp `processedFromLotId` on the consumed lot before consumption and check it.

**Regression — positive.** A repeat call on the same raw lot returns `DUPLICATE_BATCH`; batch count, inventory and cash are unchanged and a different raw lot still processes.

**Regression — negative.** First call still mints exactly one lot with integer kg and posts labour/energy once; an exhausted raw lot still returns `INVALID_QUANTITY` or `UNKNOWN_ID`.

## F4 — Medium: Status tool omits the line profile

**Evidence and class (source-verified).** `tools/registry/value-added-processing.ts#get_value_added_status` (74-94) returns installed lines, batches and `finishedGoodPriceCentsPerKg`, but never publishes `PROCESSING_LINES`. The agent cannot see capacity, yield, labour/energy or shelf life for its line, unlike the postharvest status tool which publishes `profiles: POSTHARVEST_LINES` (`crop-animal-expansion.ts:140`).

**Exact fix.** Import `PROCESSING_LINES` in `tools/registry/value-added-processing.ts` and add a `profiles` field keyed by line kind, mirroring `get_postharvest_status`; keep installed rows as the authoritative per-farm state.

**Regression — positive.** `get_value_added_status` returns the profile for the owned line with the exact capital/capacity/yield/shelf-life numbers and the same register price used at sale.

**Regression — negative.** With no value-added seam the status tool still returns empty `lines`/`batches`/`finishedLots` plus the static profiles and never synthesizes a line.

## F5 — Medium: Shelf-life spoilage changes NAV but posts no ledger write-down

**Evidence and class (source-verified).** `engine/value-added-processing.ts#advanceProcessingNight` (618-629) multiplies the expired lot's `valueCents` by `1 - SHELF_LIFE_SPOILAGE_SHARE` and sets `spoiled`, but posts no ledger entry. `engine/scoring.ts` (537-540) prices inventory from those lot values, so NAV falls while the `inventory` account keeps the original cost basis and no expense is recognized.

**Exact fix.** In `engine/value-added-processing.ts#advanceProcessingNight`, compute the write-down per expired lot and post one balanced `inventory`/`processing_loss` ledger entry per night using `postLedgerEntry`, deriving cash-neutral amounts from the mutated lot values.

**Regression — positive.** At the first night past shelf life the lot loses 60% of value, the ledger gains a matching debit/credit pair and NAV equals cash plus the recomputed lot values.

**Regression — negative.** A lot inside its shelf life and a second night on an already-spoiled lot produce no ledger entry and no further value change.

## F6 — Medium: `sell_product` is livestock-only, hiding an advertised outlet

**Evidence and class (source-verified).** `tools/registry.ts#LIVESTORAGE_ONLY_TOOLS` does not exist; the actual set at 506-516 is `LIVESTOCK_ONLY_TOOLS` and contains `sell_product`. `availableToolsForState` (519-538) and `dispatcher.ts#invokeToolCore` (1128-1157) hide it unless `engine/active-domains.ts#hasDomain(state,'livestock')` is true. The `process_value_added_batch` description advertises `sell_direct` or `sell_product` for every line, but a produce-only farm running a canning/freezing line cannot see `sell_product`.

**Exact fix.** Either remove `sell_product` from `LIVESTOCK_ONLY_TOOLS` and let the handler's product-resolution gate reject non-products, or change the tool description to name only `sell_direct` for non-livestock inputs and add a `redirect: ['sell_direct']` data field.

**Regression — positive.** A produce-only farm with a finished canning lot sees a sale outlet that settles it, and a dairy farm still sees `sell_product` for `processed_cheese`.

**Regression — negative.** A farm with no herd and no finished lot still receives no misleading sale outlet; hidden `sell_product` remains unavailable with a specific `TOOL_NOT_AVAILABLE` code.

## F7 — Low: Register price is a base at `sell_direct`, not the final payable price

**Evidence and class (source-verified).** `tools/registry/market-channels.ts#sell_direct` (698-744) sets `basePrice = finishedGoodPriceCentsPerKg(crop)`, then applies `directSalePriceCents` with channel premium and buyer standing and a certification premium through `market-sale-paths.ts#settledLotPriceCents`. `tools/registry/markets.ts#sellFinishedGoodLot` (101-201) pays the register directly. Both are caller-proof, but the two outlets do not pay the same figure the prompt calls the single authority.

**Exact fix.** Make `sellFinishedGoodLot` the single settlement helper for `processed_*` lots at both outlets (or document the register explicitly as a base with bounded published modifiers) and echo the applied modifiers in `data`.

**Regression — positive.** Both outlets report the same engine-controlled base register and disclose every applied modifier; no caller price argument changes either total.

**Regression — negative.** A caller-supplied `priceCentsPerKg` is rejected by the closed schema or echoed in `ignoredArgs`, leaving cash identical to the unpriced call.

## F8 — Low: Registry order values collide across processing and expansion tools

**Evidence and class (source-verified).** `tools/registry/value-added-processing.ts` uses orders 144/145/146 and `tools/registry/crop-animal-expansion.ts` also uses 144/145/146 (plus perennial-blocks 147-149). `TOOL_REGISTRY` (401-450) sorts by order with a stable sort, so the current registry is deterministic and names are unique (453-462), but the shared order numbers make the published tool sequence drift-prone.

**Exact fix.** Assign distinct fractional order values to the value-added entries (for example 144.2/145.2/146.2) and keep `TOOL_BY_NAME` uniqueness as the hard gate.

**Regression — positive.** `exportToolSchemas()` returns a stable, strictly ordered sequence with no two tools sharing an order value.

**Regression — negative.** Removing or adding one domain entry does not reorder unrelated processing or perennial tools.

## F9 — Low: Withdrawal probe over-blocks a clean herd's raw lot

**Evidence and class (source-verified).** `engine/value-added-processing.ts#processValueAddedBatch` (436-440) calls `matchingWithdrawalActive(state.livestock, source.productId, clock.ticks)` without source herd ids. `engine/food-safety.ts#matchingWithdrawalActive` (70-86) then blocks the product for any herd of the mapped species with an active withdrawal, even if the consumed lot came from a different clean herd.

**Exact fix.** Resolve the source lot's `sourceHerdId` (as `finishedGoodSaleGate` already does at 275-281) and pass it as the fourth argument to `matchingWithdrawalActive` in `processValueAddedBatch`.

**Regression — positive.** Milk from a clean herd processes while another herd is inside a withdrawal window; milk from the treated herd is still refused with `WITHDRAWAL_BLOCKED`.

**Regression — negative.** With no herd treatments the gate is neutral and batch state is identical to the current behavior.
