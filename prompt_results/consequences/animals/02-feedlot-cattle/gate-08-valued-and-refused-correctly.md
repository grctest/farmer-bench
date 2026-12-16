# Gate 8 - Valued and refused correctly

Prompt `02-feedlot-cattle` | Evidence: **source-verified**; no runtime probe authorized.

Trace tuple:

- **Outlets**: `send_to_processing`, `manage_livestock action=sell`, auction,
  `sellLivestockProduct`.
- **Gate**: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (clinical sick,
  standstill, quarantine, material vector, control zone, withdrawal, deadstock, certificate,
  maturity).
- **Processor gate**: `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`
  refuses clinical sickness, quarantine, active withdrawal, welfare below
  `DELIVERY_WELFARE_FLOOR` (50), under/overweight, past slot, and over-capacity slot; it prices a
  welfare premium/discount and weight penalty. `#withProcessorSlotBooking` refuses a double-booked
  slot through `#processorSlotLedgerKey` before `removeHeadAndValue`.
- **Grade**: `#beefCarcassGradeForHerd` caps grade at `standard` for incomplete ration, health <70
  or active disease; `select` for health <85. `#applyLateSaleDiscountCents` applies a 5% haircut.
- **Caller labels**: grade/price aliases are ignored.
- **Residual test / food safety**: `#lotFoodSafetyBlock`, `#livestockResidueTest`.

Result: **PASS**.
