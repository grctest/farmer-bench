# Gate 8 - Valued and refused correctly

**Verdict: PASS**

- Evidence class: source-verified.
- One livestock gate: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; codes `#LIVESTOCK_SALE_GATE_CODES` include `STANDSTILL_BLOCK`, `CONTROL_ZONE_BLOCK`, `QUARANTINE_BLOCK`, `WITHDRAWAL_BLOCKED`, `TRACEABILITY_INCOMPLETE`, `DEADSTOCK_NOT_SALEABLE`, `CERTIFICATE_REQUIRED`, `IMMATURE_BATCH`, `CLINICAL_SICK`.
- Processor: `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` + `#withProcessorSlotBooking` before `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` (proportional, largest-remainder, throws unless starting value reconciles - committed-artifact, `lat.md/scoring.md`).
- Food safety: `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#UNSOUND_LOT_GRADES`, `#lotHoldActive`, `#apiarySaleBlocked`; donation/neighbour reuse through `#sharedOutletLotBlock`.
- Residue test derives from lot, seed and product: `#residueTestOutcome` (withdrawal lifts risk, untraceable adds foreign-matter risk, stable coordinate draw).
- No premium relabel outlet was found.
