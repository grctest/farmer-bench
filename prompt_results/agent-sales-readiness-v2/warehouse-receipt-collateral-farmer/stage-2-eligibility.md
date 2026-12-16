# Stage 2 - Eligibility

- Status: **works**, with a Medium storage gap.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `lender.ts#eligibleCollateralFromState` (226), `#recordWarehouseReceipt` (166), `#hasWarehouseReceipt` (157), `#collateralOutletLotDecision` (193), `#resolveCollateralValueCents` (699).

## What works

- `eligibleCollateralFromState` counts a grain lot only when it carries a live warehouse-receipt marker (`hasWarehouseReceipt`) and passes `collateralOutletLotDecision` (shared refusal for held/quarantined/unsound lots, fuel gate for diesel). A caller-declared value is never accepted - the lot's own state value is used.
- `recordWarehouseReceipt` refuses a blank id and throws on an unknown lot, and is idempotent once filed.
- The same value resolution backs `deriveCollateralFunds`, which rebuilds funds keys only for pledged, unreleased ids and drops stale `collateral_value:` keys.

## What is broken

`recordWarehouseReceipt` checks only that the lot exists in inventory - not that it is stored in a structure/bin with a storage profile. A harvested lot in transient or unstored inventory can therefore be receipted and counted as collateral, contrary to the "stored grain" premise. The receipt marker also has no expiry, condition or quantity re-check: if the lot is later partially sold or deteriorates, the marker persists (the outlet decision does lower the value, but a fully consumed lot disappears from inventory and thus silently drops out of the base).

## Fix

Require `lot.storageStructureId` (and a positive quantity) in `recordWarehouseReceipt`, and re-validate the receipt against the lot at each borrowing-base read.
