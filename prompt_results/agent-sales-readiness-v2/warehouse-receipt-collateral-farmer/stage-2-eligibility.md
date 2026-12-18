# Stage 2 — Eligibility

**Question.** Does `eligibleCollateralFromState` count only stored grain with a real warehouse receipt and a live lot, with a caller-declared value ignored?

**Verdict: PARTIAL.** Caller-declared value is ignored, and only live inventory lots with a receipt marker count. But "stored grain" and "real warehouse receipt" are not enforced: any inventory lot of any product qualifies, the receipt is a free self-asserted string that never expires or is removed, and the lot is valued at book value rather than a market/elevator mark.

## What works

- Only lots present in `state.inventory` are considered, so a consumed lot drops out. `eligibleCollateralFromState` filters `state.inventory` by `hasWarehouseReceipt` (`src/farmbench/engine/lender.ts#eligibleCollateralFromState`, lines 241-248).
- A refused/held/contaminated lot pledges zero: `collateralOutletLotDecision` routes non-diesel lots through `lotGradeHoldQuarantineBlock` + `refusedLotDisposal` and returns `valueCents: 0` on refusal; diesel goes through `fuelLotOutletGate`/`fuelLotCollateralValueCents` (`src/farmbench/engine/lender.ts#collateralOutletLotDecision`).
- Caller value is ignored and echoed: `pledge_collateral` collects `collateralValueCents`/`collateral_value_cents` into `ignoredArgs` and never reads them for pricing (`src/farmbench/tools/registry/finance-credit.ts`, `pledge_collateral` handler).
- Duplicate receipts are idempotent: `recordWarehouseReceipt` returns the same state when the marker exists (`lender.ts#recordWarehouseReceipt`).

## What is broken or missing for an AI agent

1. **"Stored" is not checked.** `recordWarehouseReceipt` verifies only that the lot id exists. A freshly harvested lot with no `storageStructureId` (harvest lots have none until `store_grain`), or a lot in the yard, can be receipted. Evidence: `src/farmbench/engine/lender.ts#recordWarehouseReceipt` (`state.inventory.find` only) and its tool wrapper `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries` entry `record_warehouse_receipt`; live caller chain `record_warehouse_receipt` → `recordWarehouseReceipt` → `warehouseReceiptKey` read by `eligibleCollateralFromState`.
2. **"Grain" is not checked.** Any inventory lot qualifies: diesel, hay, flowers, milk, processed finished goods, seed, spare parts. The opening farm's `L-001` diesel, `L-002` layer-ration, `L-003` straw and `L-004` spare-parts (`src/farmbench/engine/scenario.ts`, `INVENTORY`) can all be receipted and counted in `grainWithReceiptsCents`. Evidence: `lender.ts#eligibleCollateralFromState` does not read `lot.productId`; `collateralOutletLotDecision` accepts any product.
3. **The receipt is not a real instrument.** It is a free agent tool that appends `warehouse_receipt:<lotId>` to `programsState.applications`. There is no warehouse/elevator counterparty, no issuer, no fee, no expiry, no quantity/grade assertion, no verification, and no tool that removes it. A later sale does not clear it; only a missing lot hides it. Evidence: `lender.ts#recordWarehouseReceipt` → `warehouseReceiptKey`; no other writer of `WAREHOUSE_RECEIPT_PREFIX` exists (`grep warehouse_receipt`).
4. **Valuation is booked value, not realizable value.** For a lot, `collateralOutletLotDecision` returns `Math.max(0, Math.round(lot.valueCents))`; `eligibleCollateralFromState` and `resolveCollateralValueCents` both use it. A lot booked above the market quote is advanced against at 60% of book. Evidence: `lender.ts#collateralOutletLotDecision` and `lender.ts#resolveCollateralValueCents`.
5. **Unpledged receipts still count.** `eligibleCollateralFromState` ignores pledge markers entirely, so merely filing receipts raises the borrowing base that `file_lender_package` turns into a persisted line limit. See stage 3.
6. **No invariant ties a receipt to a live lot.** `assertProgramsState` validates covenant markers and years but has no warehouse-receipt rule, so a dangling receipt after a bypass sale is legal state. Evidence: `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState` (no `warehouse_receipt` match under `engine/state`).

## How to fix it

- In `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, require the lot to be a commodity grain/oilseed lot in a real storage structure (`lot.storageStructureId` resolves to `state.structures`) and require a persisted receipt record (`{lotId, issuerId, quantity, grade, issuedYear, issuedDay, expiryDay}`) instead of a bare application string.
- In `src/farmbench/tools/registry/finance-credit.ts` (`record_warehouse_receipt`), surface `UNKNOWN_LOT`/`NON_GRAIN_LOT`/`NOT_STORED` codes and name `store_grain` as the enabling tool when no structure is assigned.
- In `lender.ts#eligibleCollateralFromState`, skip lots with an active pledge (or reconcile with the pledge headroom), and value the lot through the same graded quote used by the sale path (`spotQuoteForLot`/`settledLotPriceCents`) rather than `lot.valueCents`.
- Add a receipt/pledge consistency rule to `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState`: every `warehouse_receipt:<id>` must name a live inventory lot, and every `collateral_pledge:<id>` must name a live asset or a released pair.
