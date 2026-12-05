# Findings and fixes — value-added (source-verified unless noted)

## F10-02 High — Neighbour-sale outlet bypasses spoilage (distinct from F10-01)
- Evidence: `engine/community.ts:neighbourSaleBlock` uses
  `food-safety.ts:finishedGoodSaleBlock` (withdrawal+traceability only;
  `FinishedGoodSaleBlock` has no EXPIRED member, `food-safety.ts:408`) plus
  `sharedOutletLotBlock` (`:904`, lot-fields only, cannot see batch.spoiled).
  sell_product/sell_direct/specialty/limit all use
  `value-added-processing.ts:finishedGoodSaleGate` which includes spoiled.
- Fix: in `neighbourSaleBlock`, when `lot.productId.startsWith('processed_')`
  call `finishedGoodSaleGate(state, lot, state.clock)` and map
  `EXPIRED_PRODUCT`→new `NeighbourSaleBlockCode` member (or UNSOUND_LOT with
  enablingTool `dispose_expired_finished_good`); add `'EXPIRED_PRODUCT'` to
  the union at `community.ts:374`.
- Positive regression (proposed, not executed): non-spoiled processed lot
  trades with neighbour → OK, inventory/cash move once.
- Negative regression (proposed): Night-spoil a processed lot, then
  neighbour-sale it → expect EXPIRED_PRODUCT/UNSOUND_LOT, no cash, lot intact.

## F10-01 High (historical) — Specialty outlet sold spoiled goods — VERIFIED FIXED
- Current: `tools/registry/markets-specialty.ts:995-1012` returns
  `code:block` for any non-null `finishedGoodSaleGate`, and that gate returns
  `EXPIRED_PRODUCT` for spoiled batches (`value-added-processing.ts:442`).
  Prompt note "still open" is stale for this outlet. Keep regression below.
- Positive: in-date processed lot settles specialty → cash once.
- Negative: spoiled processed lot → settle_specialty_contract returns
  EXPIRED_PRODUCT, settlementCents 0, no inventory change.

## F10-03 Medium — `sell_product` invisible on produce-only farms
- Evidence: `tools/registry.ts:732-763` LIVESTOCK_ONLY_TOOLS hides
  sell_product without livestock domain; `process_value_added_batch` handler
  redirects canning/freezing to sell_direct (`value-added-processing.ts:127`).
  A produce-only value-added farm must discover sell_direct exists via the
  processing response, not via tool listing.
- Fix: in `availableToolsForState`, admit `sell_product` when state has
  valueAdded lines/batches or any `processed_*` inventory (state-derived),
  not only livestock domain.
- Positive: produce farm with canning line sees sell_product, sells lot.
- Negative: farm with no livestock/lines/no processed lots still hides it.

## F10-04 Low — No DUPLICATE_BATCH guard / prompt-note drift
- Evidence: grep finds no `DUPLICATE_BATCH` in value-added-processing.ts;
  uniqueness is via `batchSequence`+`nextSequenceAfter` (`:774`).
- Fix: either add explicit duplicate outputLotId check in
  `processValueAddedBatch` returning DUPLICATE_BATCH, or correct docs.
- Positive: two batches same lot/day (capacity permitting) get distinct ids.
- Negative: forged state with reused sequence still rejected by invariant.

## F10-05 Low — Observation summary omits shelf-life/capacity
- Evidence: `observe-alerts.ts:valueAddedObservation:2025` counts only.
- Fix: include soonest expiry + spoiled lot ids in `valueAddedObservation`.
- Positive/Negative: observation after processing shows expiry; empty farm
  shows zeros (proposed only).
