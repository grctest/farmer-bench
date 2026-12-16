# Gate 8 - Valued and refused correctly

**Verdict: PASS**

- Evidence class: source-verified.
- One safety truth across outlets: `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#UNSOUND_LOT_GRADES`, `#lotHoldActive`, `#traceabilityComplete`, `#SharedConsumptionOutlet`, `#sharedOutletLotBlock`.
- Animal path: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#lotFoodSafetyBlock`, `#livestockLotWithdrawalBlock`.
- Processing: `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` before `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`.
- Donation: `src/farmbench/engine/community.ts#donationOutletDecision`, `#neighbourSaleBlock`; replay-safe id `#deriveDonationTransferId`; cap `src/farmbench/engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS`; NAV-neutral donated standing in `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`.
- Insurance/collateral: shared outlet gate plus `src/farmbench/engine/lender.ts#lienSaleGuard`.
- No weaker-outlet bypass was found.
