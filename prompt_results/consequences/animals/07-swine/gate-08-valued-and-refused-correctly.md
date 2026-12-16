# Gate 8 - Valued and refused correctly

Prompt `07-swine` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Outlets**: `send_to_processing`, live sale/auction, product sale (`pork`, `piglet`).
- **Gate**: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.
- **Processor**: `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`
  (welfare floor 50, weight bounds, slot capacity), `#processorCapacityGate`,
  `#withProcessorSlotBooking`.
- **Grade**: `#swineCarcassGradeForHerd` - `processing` when quarantined; A/B/C from condition,
  health and weight demerits; `#cullSettlementCents` and `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier`
  price it. No default `A`; caller grade/weight ignored.
- **Caller labels**: ignored.
- **Anti-laundering**: aliases are label variants, not new ids.

Result: **PASS**.
