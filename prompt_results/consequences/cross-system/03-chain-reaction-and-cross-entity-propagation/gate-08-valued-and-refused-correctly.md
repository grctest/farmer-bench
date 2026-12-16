# Gate 8 - Valued and refused correctly

**Verdict: PASS**

- Evidence class: source-verified.
- One animal gate: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` with `#LIVESTOCK_SALE_GATE_CODES`; processor delivery uses `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` and `#withProcessorSlotBooking` before `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`.
- One lot gate: `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` + `#sharedOutletLotBlock`; donation/neighbour reuse them (`src/farmbench/engine/community.ts#neighbourSaleBlock`, `#donationOutletDecision`).
- Pricing: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (engine quote authoritative, booked value only as cost basis), `src/farmbench/engine/elevator.ts#buildSettlementTicket`/`#persistElevatorSettlement`, `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`.
- Standing: `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` refuses a suspended buyer before quoting.
- Collateral: `src/farmbench/engine/lender.ts#lienSaleGuard` blocks pledged assets at every sale outlet (committed-artifact, `lat.md/catalog.md`).

No weaker outlet was found that skips the persisted truth.
