# Findings and fixes - warehouse receipt

Re-ranked from current source. WR-01 and WR-02 are resolved. WR-03 is partially real
(public guard has `enablingTool`; product-key fallback still misses lot pledges). WR-04 is
confirmed.

Counts: Critical 0, High 1, Medium 3, Low 1.

---

## WR-05 - Medium - A warehouse receipt can be filed for an unstored lot

**Where:** `src/farmbench/engine/lender.ts#recordWarehouseReceipt` (checks only that the lot id exists) and `#resolveCollateralValueCents` (accepts any receipted lot).

**Why it matters:** the receipt is the sole eligibility proof for stored grain, yet freshly harvested or otherwise unstored inventory can receive one and be pledged, inflating the borrowing base against unverifiable grain.

**Fix:** require a real `lot.storageStructureId` (and a positive stored quantity) before writing the marker; refuse with a specific code and a storage enabling tool.

**Positive regression:** an unstored lot is refused; a stored lot receives the receipt and pledges.
**Negative regression:** an already receipted stored lot stays idempotent; a receipted lot that later loses its storage assignment no longer counts in the borrowing base.

---

## WR-06 - High - Pledged stored grain can be sold through unguarded outlets

**Where:** `src/farmbench/engine/markets.ts#sellSpotLot` has no lien check; unguarded callers include `registry/community.ts` `deliver_to_coop` (~726), `trade_with_neighbour` (~1096), `donate` (~1470), `registry/advanced-systems.ts` `settle_negotiated_sale` (~732), and `engine/lease-engine.ts` crop-share settlement (~1333).

**Why it matters:** a receipted, pledged grain lot can be realized through these paths without any payoff or release, so the hard sale guard is not hard. This is the same gap as the collateral audit's LIEN-05 and directly contradicts the prompt's premise that the pledge is a binding lock.

**Fix:** enforce `lienSaleStatusForLot` inside `sellSpotLot` (with an explicit internal-only bypass for non-agent disposals that never touches pledged collateral), or add the guard to each named caller before any cash/inventory mutation.

**Positive regression:** a pledged, unreleased lot is refused at every one of those outlets with `SALE_REQUIRES_LIEN_RELEASE` and the next enabling tool; inventory and cash are unchanged.
**Negative regression:** an unpledged lot and a released pledged lot sell normally.

---

## WR-07 - Medium - Product-key guard can miss a lot-level pledge

**Where:** `src/farmbench/tools/registry/markets.ts` `sell_product` honey outlet (~992) calls `lienSaleGuard(applications, product)` where `product` is the product id (`honey_extracted`), not the consumed lot id.

**Why it matters:** pledges are recorded under the asset id, which for inventory is the lot id. A pledged honey lot passes the product-key check and is sold. The same pattern can recur wherever an outlet passes a crop/product key. (WR-03.)

**Fix:** always pass the consumed lot id (or every candidate lot id, as `sell_spot` does with `[resolvedLotId, crop]`), and keep the product key only as an extra check, not a substitute.

**Positive regression:** a pledged honey lot is refused; a pledged grain lot through any outlet passing its lot id is refused.
**Negative regression:** an unpledged lot of the same product still sells.

---

## WR-08 - Medium - No receipt observation view

**Where:** no readout calls `lender.ts#hasWarehouseReceipt`; `get_lender_status` lists only pledged ids, `get_inventory` does not expose receipt markers.

**Why it matters:** the agent cannot tell which lots are receipt-backed and therefore eligible collateral without remembering its earlier calls; a hidden prerequisite is agent friction.

**Fix:** add `receiptedLots` (lot id, crop, stored quantity, valueCents, pledged/released) to `get_lender_status` (or a `get_warehouse_receipts` read), derived from `hasWarehouseReceipt` and `resolveCollateralValueCents`.

**Positive regression:** after filing a receipt the lot appears with its value in the readout; after pledging it shows `pledged: true`.
**Negative regression:** lots without a receipt are absent; the readout stays read-only.

---

## WR-09 - Low - Ineligible-collateral fields on `EligibleCollateral` are never populated

**Where:** `src/farmbench/engine/lender.ts#EligibleCollateral` declares `failedQualityGrainCents`, `unapprovedBinGrainCents`, `endOfLifeMachineryCents`, `uninsuredCropCents`; `eligibleCollateralFromState` returns none of them.

**Why it matters:** the interface promises a breakdown of ineligible value that no producer writes; readers can believe an absent field means zero ineligible value.

**Fix:** either populate them from the same state pass (refused lots, uninsured acres, end-of-life machines) or remove them from the interface.

**Positive regression:** a refused grain lot appears under `failedQualityGrainCents` and never in the eligible sum.
**Negative regression:** a clean farm reports zero for each, and the borrowing base is unchanged.
