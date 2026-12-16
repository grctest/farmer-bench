# Findings and fixes — warehouse receipt

Re-derived from commit `04d291f4c`.

## WR-A — Medium [source-verified] — receipts can be filed for non-grain lots

- Where: `src/farmbench/engine/lender.ts#recordWarehouseReceipt` (checks only that the lot exists) and `src/farmbench/tools/registry/finance-credit.ts#record_warehouse_receipt`.
- Why: the borrowing base prices any receipted lot through `collateralOutletLotDecision`, so a flower/fuel/processed lot can pad the base even though the instrument is "warehouse receipt on stored grain".
- Fix: require a grain/oilseed handling class and a storage location; reject with `INELIGIBLE_RECEIPT_LOT`.
- Positive regression: stored corn receives a receipt and raises `grainWithReceiptsCents`.
- Negative regression: a flower or fuel lot is refused and changes no borrowing-base number.

## WR-B — Low [source-verified] — no receipt observation view

- Where: `get_lender_status` / `get_inventory` show pledges but not live receipts (prompt WR-04).
- Fix: publish a bounded receipt list with lot id and value.
- Positive regression: a receipted lot appears.
- Negative regression: an unreceipted lot does not.

## WR-C — Low [source-verified] — lien lookup matches only the exact lot id

- Where: `src/farmbench/engine/lender.ts#lienSaleStatusForLot` / `#isCollateralPledged`.
- Why: a pledge recorded under a legacy or alias key would not block the lot (prompt WR-03).
- Fix: check the lot id, product/crop key and any legacy key, returning one enabling tool.
- Positive regression: a legacy-key pledge blocks the lot.
- Negative regression: an unpledged lot is never blocked.

## Resolved / not re-reported

- WR-01: `eligibleCollateralFromState` derives receipted grain from live receipts only.
- WR-02: `pledge_collateral` returns `INELIGIBLE_COLLATERAL` with `record_warehouse_receipt`; unknown lots are rejected.
- `pledgedSaleAllowed` itself omits `enablingTool`, but its only caller `lienSaleDecision` adds it, so every `lienSaleGuard`/`lienSaleStatusForLot` result carries it.
