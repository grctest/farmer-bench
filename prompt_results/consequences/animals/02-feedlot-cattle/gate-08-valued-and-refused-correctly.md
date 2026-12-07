# Gate 8 — Valued and refused correctly

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Authoritative gate | clinical→standstill→quarantine→zone→withdrawal→deadstock→certificate→maturity | `livestockSaleGate` (`livestock-sale-gate.ts:405`) | source-verified |
| Codes | `WITHDRAWAL_BLOCKED`, `QUARANTINE_BLOCK`, `CLINICAL_SICK`, … | `LIVESTOCK_SALE_GATE_CODES` (`:67`) | source-verified |
| Carcass grade | weight ladder × ration/health/disease ceiling | `beefCarcassGrade` (`livestock-processing.ts:296-330`), `beefCarcassGradeForHerd` (`:333`) | source-verified |
| Processor acceptance | welfare floor and state-derived acceptance | `processorDeliveryAcceptance` (`livestock-processing.ts:964`) | source-verified |
| Slot ledger | per-processor-per-day booked head; double-booking refused | `processorSlotLedgerKey` (`:180`), `withProcessorSlotBooking` (`:227`) | source-verified |
| Late load | bounded haircut | `applyLateSaleDiscountCents` (`:446`) | source-verified |
| Capacity | 0.6 of herd head, min largest herd, cap 500 | `processorDailyCapacity` (`:75`), `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` (`:53`) | source-verified |
| Residue/food safety | lot hold and residue test | `lotFoodSafetyBlock` (`livestock-sale-gate.ts:164`), `livestockResidueTest` (`:185`) | source-verified |

## Verdict

Functional. A sick, withdrawn or quarantined steer is refused at the gate before head or cash moves, and the processor slot ledger rejects a double booking by key rather than overwriting.
