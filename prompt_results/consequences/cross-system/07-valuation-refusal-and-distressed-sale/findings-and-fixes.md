# Findings and fixes — valuation, refusal and distressed sale

## Low

### F-07-05 — Forced-window timing disclosure is convention-only (new)

- Severity: Low
- Location: `src/farmbench/engine/scoring.ts#forcedLiquidationNav`
- Finding: Distressed pricing through the forced-liquidation path is source-verified, but the forced-window deadline with its enabling tool is disclosed by convention rather than an asserted observation; an agent may miss the last lawful sale window.
- Fix: Emit a named forced-window deadline with severity, affected ids and a registered enabling tool beside `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, and read it in `src/farmbench/engine/observe.ts#buildObservation`.
- Positive regression: enter the forced window; assert a deadline notice with ids and enabling tool, then settle at the haircut once.
- Negative regression: sell before the window; assert no forced notice and no haircut, with single cash and NAV.

## Resolved since prior audit

- 07-F1 processor capacity slot enforcement — resolved. `src/farmbench/engine/livestock-processing.ts#processorCapacityGate` and `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` now check a persisted per-processor-per-day booked-head ledger via `src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey` before `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`, returning a domain refusal on over-capacity delivery.
- 07-F2 reputation single application — resolved. `src/farmbench/engine/elevator.ts#elevatorSettlementWithReputation` asserts single application (`already adjusts the price`) and threads a precomputed `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` through `src/farmbench/engine/elevator.ts#buildSettlementTicket`, with `src/farmbench/engine/elevator.ts#applyReputationTermsToSettlement` settling standing once.
- 07-F3 custom-work idempotency — resolved. `src/farmbench/engine/finance.ts#recordCustomWorkSale` is keyed by `src/farmbench/engine/finance.ts#customWorkCompletionKey` and guarded by `src/farmbench/engine/finance.ts#isCustomWorkSettled`, with `src/farmbench/tools/registry/finance.ts#completedHarvestWorkEvidence` requiring evidence before `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- 07-F4 `_downgraded` fallback discount — resolved. `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade` `_downgraded` labels fall through to the bounded `src/farmbench/engine/market-sale-paths.ts#DEFAULT_GRADE_DISCOUNT` under `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`, with `src/farmbench/engine/specialty-contracts.ts#clampSpecialtyDiscountCents` preventing gross erasure.

## Verified as current (not findings)

- `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `src/farmbench/engine/elevator.ts#assertLotSaleable`, `src/farmbench/engine/elevator.ts#severeMoistureDisposition`, `src/farmbench/engine/elevator.ts#buyerDispositionForMoisture`, `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents`, `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents`, `src/farmbench/engine/market-sale-paths.ts#contractSaleRefusal`, `src/farmbench/engine/market-sale-paths.ts#unsellableCropRefusal`, `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock`, `src/farmbench/engine/market-sale-paths.ts#NON_BUSHEL_LOT_CODE`.
- `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`, `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade`, `src/farmbench/engine/specialty-contracts.ts#failedLotPriceCents`, `src/farmbench/engine/specialty-contracts.ts#contractSettlementCents`.
- `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`, `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`, `src/farmbench/engine/buyer-standing.ts#buyerStandingKey`, `src/farmbench/engine/market-system.ts#DELIVERY_MISS_PENALTY_CENTS_PER_BU`, `src/farmbench/engine/reputation.ts#reputationPriceMultiplier`.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-sale-gate.ts#lotFoodSafetyBlock`, `src/farmbench/engine/livestock-sale-gate.ts#livestockLotWithdrawalBlock`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool`, `src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine`.
- `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `src/farmbench/engine/livestock-processing.ts#beefCarcassGrade`, `src/farmbench/engine/livestock-processing.ts#processorCapacityGate`, `src/farmbench/engine/livestock-processing.ts#auctionSale`, `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`, `src/farmbench/engine/livestock-value.ts#headAlreadyRemovedFromLot`.
- `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `src/farmbench/engine/machinery.ts#auctionSettlement`, `src/farmbench/engine/lender.ts#lienSaleGuard`, `src/farmbench/engine/lender.ts#fishLienSaleGuard`, `src/farmbench/engine/lender.ts#recordLienRelease`, `src/farmbench/engine/lender.ts#borrowingBaseCents`, `src/farmbench/engine/lender.ts#eligibleCollateralCents`.
- `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `src/farmbench/engine/food-safety.ts#SharedConsumptionOutlet`, `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock`, `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`, `src/farmbench/runner/tool-validation.ts#callerAttestationIgnoredArgs`.
