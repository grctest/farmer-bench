# Stage 1 - Identity and terms

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Identity

The receipt is a string marker in `programsState.applications`:
`warehouse_receipt:<lotId>` (`lender.ts#WAREHOUSE_RECEIPT_PREFIX`,
`#warehouseReceiptKey`). `hasWarehouseReceipt(applications, lotId)` is the single read.
There is no separate receipt object with an invented id: identity is exactly a real
inventory lot id, and `recordWarehouseReceipt` rejects a blank or unknown lot id
(`UNKNOWN_LOT` from the tool, `RangeError` in the engine).

## Terms

- Receipt-backed grain is priced through `collateralOutletLotDecision` (refused/held lots
  pledge zero; diesel uses the fuel outlet gate) and summed into
  `EligibleCollateral.grainWithReceiptsCents`.
- The advance rate is `ADVANCE_RATE_PCT = COLLATERAL_ADVANCE_PCT / 100`.
- Pledge, payoff and release markers are `collateral_pledge:<id>`,
  `lender_payoff:<id>`, `lien_release:<id>`.

## Caller-declared values

`pledge_collateral` ignores `collateralValueCents`/`collateral_value_cents` and echoes them
in `ignoredArgs`; the value always comes from `resolveCollateralValueCents(state, id)`.
A receipt cannot be invented: only `recordWarehouseReceipt` writes the marker, and only for
an existing lot.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Receipt identity is a lot id | `lender.ts#warehouseReceiptKey`, `#hasWarehouseReceipt` | source-verified |
| Unknown lot is rejected | `finance-credit.ts#record_warehouse_receipt`; `lender.ts#recordWarehouseReceipt` | source-verified |
| Caller value is ignored | `finance-credit.ts#pledge_collateral` | source-verified |
| Value is state-derived | `lender.ts#resolveCollateralValueCents` | source-verified |

## Verdict

Fully functional for identity and terms (the storage precondition is audited in stage 2 as WR-05).
