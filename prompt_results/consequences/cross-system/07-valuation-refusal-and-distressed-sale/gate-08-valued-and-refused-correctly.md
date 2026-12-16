# Gate 8 - Valued and refused correctly

**Verdict: PASS**

- Evidence class: source-verified.
- Every sampled outlet consumes persisted truth:
  - Elevator: `src/farmbench/engine/elevator.ts#assertLotSaleable`, `#buildSettlementTicket`, `#persistElevatorSettlement`, `#elevatorSettlementTicketId`, `#applyReputationTermsToSettlement`.
  - Spot/direct/forward: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#qualityAdjustedPriceCents`, `#gradeDiscountFromPriceCents`, `#contractSaleRefusal`, `#unsellableCropRefusal`, `#bushelOnlyLotBlock`.
  - Specialty: `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade`, `#failedLotPriceCents`, `#clampSpecialtyDiscountCents`.
  - Standing: `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` (`BUYER_SUSPENDED` before a quote, with an appeal enabling tool - committed-artifact, `lat.md/scoring.md`).
  - Livestock: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#lotFoodSafetyBlock`, `#livestockLotWithdrawalBlock`.
  - Processing/auction: `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `#beefCarcassGrade`, `#auctionSale`.
  - Machine/collateral: `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement`; `src/farmbench/engine/lender.ts#lienSaleGuard`, `#fishLienSaleGuard`.
  - Consumption: `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`.
- No caller price/grade override path was found in these readers; caller-attestation keys are dropped by `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`.
