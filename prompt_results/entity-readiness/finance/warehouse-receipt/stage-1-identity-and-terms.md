# Stage 1 — Identity and terms (warehouse receipt)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Real lot identity | `record_warehouse_receipt` requires `lotId`; `UNKNOWN_LOT` for an invented id | Pass |
| State-recorded receipt | `recordWarehouseReceipt` appends `warehouse_receipt:<lotId>` to `programsState.applications` | Pass |
| Idempotent | A live receipt returns the state unchanged | Pass |
| State-derived value | `eligibleCollateralFromState` values receipted lots through `collateralOutletLotDecision`, never a caller value | Pass |
| Stored-grain restriction | Only lot existence is checked — no handling class, unit or storage-location gate | **Gap (WR-A)** |
| Caller-declared value | `collateralValueCents` is echoed as ignored | Pass |

Finding **WR-A** (Medium): the tool description says "stored grain lot", but `recordWarehouseReceipt` accepts any inventory lot (flower, fuel, processed product), and the borrowing base then prices it. Fix: require a grain/oilseed handling class and a storage location; return a specific `INELIGIBLE_RECEIPT_LOT` otherwise. Positive regression: a stored corn lot is receipted and priced. Negative regression: a flower or fuel lot is refused and adds nothing to the base.
