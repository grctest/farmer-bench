# Findings and fixes

Severity-ranked. Every finding is **source-verified** in the current tree; none is runtime-probed. Dynamic ids are state-derived (`L-*` lot ids, `H-*` herd ids, `M-*` machine ids from persisted state).

Counts: **1 High, 5 Medium, 2 Low.**

## F07-01 (High) Unknown `lotId` on `sell_spot` skips the shared hold gate and retargets the sale

- Evidence class: source-verified.
- Exact source: `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` handler (lot resolution at 404-416, hold gate at 417-436, settlement branch at 751-779); `src/farmbench/engine/markets.ts#sellSpot` (first matching lot at 806-811).
- Caller chain: `sell_spot(crop, lotId:'L-unknown', quantity)` → `namedLot` lookup (144-153) finds nothing and does not refuse → `preflightLot` undefined (287-309) → `lot` undefined (404-416) → `lotConsumptionBlock` is skipped (417-425) → `sellSpot` picks the first inventory lot with that product (806-808) → `sellSpotLot` posts cash.
- Persisted before/after: before, inventory contains lot `L-a` with `quarantined: true` (or `lotHoldUntilTick > clock.ticks`) and lot `L-b` clean; after, `L-a`'s quantity is reduced (or it is removed) and cash is credited. The caller never named `L-a`.
- Ledger effect: `cash` debit / `crop_sales` credit in `sellSpotLot` (`markets.ts:1087-1092`), plus `finance.cashCents` mirror.
- Why it matters: the authoritative hold/quarantine gate is bypassed, and the sale silently consumes a lot the caller did not name.
- Exact fix: in the handler, if `requestedLotId.length > 0` and `state.inventory.find(id === requestedLotId)` is undefined, return `{ state, code: 'UNKNOWN_LOT', data: { lotId: requestedLotId } }` before certification or pricing. Resolve the settlement lot once and always call `sellSpotLot(lot.id, ...)`; never fall back to `sellSpot` by product when a lot id was named.
- Positive regression: `sell_spot` with a valid clean `lotId` settles once; cash rises by the quote, lot quantity falls, state hash changes once.
- Negative regression: quarantine a corn lot (`manage_livestock` `feedSafetyAction: hold`), call `sell_spot` with an unknown `lotId`; expect `UNKNOWN_LOT`, unchanged cash, unchanged inventory, unchanged state hash.

## F07-02 (Medium) `settle_elevator` does not consume the shared hold/quarantine/unsound gate

- Evidence class: source-verified.
- Exact source: `src/farmbench/tools/registry/logistics.ts` `settle_elevator.invoke` (gates 1481-1503, pricing 1754-1791); `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock`, `#lotConsumptionBlock`.
- Caller chain: `settle_elevator` → `assertLotSaleable` (moisture/unit only) → `lienSaleStatusForLot` → `buyerStandingBlock` → `settledLotPriceCents` (grade, not hold) → `sellSpotLot`.
- Persisted before/after: before, lot `L-a` carries `quarantined: true` (written by `manage_livestock` feed-safety `hold`, the product-spill stamp, or the automation egg collector); after, the lot is sold and removed, cash credited. The same lot is refused at `sell_spot` with `UNSOUND_LOT`.
- Ledger effect: elevator ticket cash posting (`logistics.ts:1904-1944`).
- Why it matters: outlet parity is broken for a persisted safety stamp; a held lot escapes through the elevator.
- Exact fix: after `assertLotSaleable`, call `lotConsumptionBlock(lot, state.clock, { seed, requireTraceability: residueTestRequired(lot.productId) })`; on a non-null block return its `code` with `enablingTool` and the original state.
- Positive regression: clean hauled lot still settles and reconciles.
- Negative regression: held corn lot at the elevator returns `UNSOUND_LOT`; no cash, no inventory change.

## F07-03 (Medium) Specialty settlement does not consume the shared hold gate

- Evidence class: source-verified.
- Exact source: `src/farmbench/tools/registry/markets-specialty.ts` `settle_specialty_contract` (gate 935-953, lien 954-968, pricing 1275).
- Caller chain: tool → `assertLotSaleable` → lien → `finishedGoodSaleGate` only for `processed_*` → `settledLotPriceCents` → settlement.
- Persisted before/after: a held grain lot with a stamped `quarantined`/`lotHoldUntilTick` settles through a specialty programme; the same lot is refused at the direct channel and spot.
- Ledger effect: specialty settlement posting.
- Exact fix: insert the same `lotConsumptionBlock` call as F07-02 before pricing; keep the existing ornamental programme-unit exception separate so it cannot bypass the hold check.
- Positive regression: sound speciality lot settles with the programme premium.
- Negative regression: held lot returns `UNSOUND_LOT` with no posting.

## F07-04 (Medium) Donation and livestock-product outlets omit the documented lien guard

- Evidence class: source-verified.
- Exact source: `src/farmbench/tools/registry/community.ts` `donate` (order 1380, safety block at 1462); `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; contradiction with `src/farmbench/engine/lender.ts:891-900`, whose doc states spot, elevator, direct, livestock-product, donation and forced-sale disposal "all ask this query".
- Caller chain: `donate` → `resolveDonationLot` → `lotConsumptionBlock`/`neighbourSaleBlock` (no lien) → inventory removal. Grep over `src/farmbench/tools` finds `lienSaleStatusForLot`/`lienSaleGuard` only in market-channels, logistics, markets, markets-tool-sell-spot, markets-specialty, machinery, machinery-auction, structures, leases, manure, perennial-blocks, marketing-contracts, diversification and market-system.
- Persisted before/after: `collateral_pledge:<lotId>` marker and a warehouse-receipt-backed stored lot are pledged; after the donation the lot is gone while the pledge marker remains.
- Ledger effect: none on donation (non-cash), which is exactly why the loss is invisible in cash.
- Why it matters: the lender loses its claim on pledged collateral through a non-cash outlet; the documented parity is false.
- Exact fix: call `lienSaleStatusForLot(state, lot.id)` in `donate` and in the livestock-product sale before inventory removal; refuse with `SALE_REQUIRES_LIEN_RELEASE` and `withCovenantMarker` as the other outlets do.
- Positive regression: unpledged sound lot donates and records its transfer id.
- Negative regression: pledged lot donation returns `SALE_REQUIRES_LIEN_RELEASE`; inventory and pledge marker unchanged.

## F07-05 (Medium) The elevator applies two reputation multipliers to one sale

- Evidence class: source-verified.
- Exact source: `src/farmbench/engine/market-sale-paths.ts:614-628` applies `reputationPriceMultiplier(counterpartyScore)`; `src/farmbench/tools/registry/logistics.ts:1808-1811` then applies `applyReputationTermsToSettlement`; `src/farmbench/engine/elevator.ts:1312-1323` applies `reputationTermsMultiplier`.
- Caller chain: `settle_elevator` → `settledLotPriceCents(counterpartyScore: buyerScore)` → price × [1.05 at score 100] → `applyReputationTermsToSettlement(price, buyerScore)` → price × [1.10 at score 100].
- Persisted before/after: no state field changes; the payable cash differs. At score 100 the elevator multiplier is 1.05 × 1.10 = 1.155; `sell_spot` applies only 1.05; at score 0 the elevator applies 0.95 × 0.90 = 0.855 versus 0.95.
- Ledger effect: ticket gross and cash move by the extra terms factor; `reputationTermsMultiplier` is also published in the result data.
- Why it matters: `reputationTermsMultiplier` is documented as a credit/term multiplier (`reputation.ts:114-117`), not a sale-price multiplier, and no other sale outlet applies it to cash. The elevator is the only outlet that compounds standing.
- Exact fix: one authority. Either pass no `counterpartyScore` into `settledLotPriceCents` from `settle_elevator` and keep the terms stage, or remove the terms stage and price standing once through the price multiplier. Record the choice in the elevator result.
- Positive regression: at neutral standing 50 both stages are 1, so the default cash is unchanged.
- Negative regression: for a counterparty at score 100, elevator cash for a given lot/grade equals the single-multiplier spot cash (same quote), not 10% more.

## F07-08 (Medium) `settle_elevator` maps invalid caller quantity to a harness fault

- Evidence class: source-verified.
- Exact source: `src/farmbench/tools/registry/logistics.ts:1604-1607` (`Math.min(lot.quantity, numberArg(input, 'quantityBu', lot.quantity))`); `src/farmbench/engine/markets.ts:1140-1159` (`assertSaleAmounts` throws `RangeError` for non-positive/non-integer bushel quantity); `src/farmbench/tools/tool-codes.ts#classifyToolError` maps an unexpected `RangeError` to `HARNESS_ERROR` with `harness: true`.
- Caller chain: `settle_elevator(quantityBu: 0 | 0.5)` passes the schema (`quantityBu: { type:'number', minimum: 0 }`, `tools/input-schema-fallbacks.ts:1670`) → handler clamps → `sellSpotLot` throws → dispatcher classifies as harness error and fails the attempt.
- Persisted before/after: no state change; the attempt is marked harness failure instead of a domain rejection.
- Ledger effect: none.
- Why it matters: an agent mistake must be `VALIDATION_ERROR`, never a harness fault (error-model contract); a harness error is non-rankable and can consume a replacement slot.
- Exact fix: validate at the handler boundary (`Number.isSafeInteger(quantity) && quantity > 0`, and integer for bushel lots) and return `VALIDATION_ERROR` with the field and allowed range; alternatively catch the settlement `RangeError` and return a domain code.
- Positive regression: omitting `quantityBu` settles the whole lot once.
- Negative regression: `quantityBu: 0` and `quantityBu: 0.5` return `VALIDATION_ERROR` with `harness: false`, unchanged state.

## F07-07 (Low) Partial elevator sale dilutes the delivery-miss penalty

- Evidence class: source-verified.
- Exact source: `src/farmbench/tools/registry/logistics.ts:1755` passes `quantity: lot.quantity`; `src/farmbench/engine/market-sale-paths.ts:624-627` computes `perUnitPenalty = round(penalty / max(1, quantity))`; the sold quantity is resolved at `logistics.ts:1604-1607`.
- Persisted before/after: `funds['delivery_miss:<buyer>']` is unchanged by this bug; only the payable price differs.
- Ledger effect: the penalty reduction across sold units is understated when `quantity < lot.quantity`.
- Exact fix: pass the sold quantity (the `quantity` local) as the `quantity` field; it is used only for the per-unit penalty split.
- Positive regression: full-lot sale unchanged.
- Negative regression: selling half a lot deducts the full penalty from the half actually sold (2× per-unit) rather than half of it.

## F07-06 (Low) Published elevator settlement helpers have no live caller

- Evidence class: source-verified (grep over `src/farmbench`).
- Exact source: `src/farmbench/engine/elevator.ts#elevatorSettlementWithReputation` (1326-1352), `#ticketGradeDiscountCents` (1185-1200), `#storageCarryVsSpot` (1049-1096). No caller outside `elevator.ts`; `elevatorSettlementCents` is already recorded as `advisory-no-caller` in `src/farmbench/validity/authority-map.ts`.
- Persisted before/after: none.
- Ledger effect: none.
- Why it matters: they read like wired settlement capabilities in the export surface; an auditor could credit reputation-adjusted elevator settlement that does not exist.
- Exact fix: wire them where intended, or mark them `@intentional-unwired` and add authority-map entries with rationale.
- Positive regression: authority map reports them as advisory/unwired.
- Negative regression: no gate or report counts them as an implemented refusal/settlement path.

## Resolved since prior audit

The previous run's report files in this target folder were replaced without being carried forward as truth (per the batch rule). No prior finding is claimed resolved or still-open here; each finding above was re-derived from current source. `elevatorSettlementCents` remains a published advisory calculator with no internal caller, now recorded in `validity/authority-map.ts` as `advisory-no-caller` (symbol-level corroboration, not a prior-report claim).
