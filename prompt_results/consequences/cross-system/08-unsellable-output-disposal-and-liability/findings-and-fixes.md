# Findings and fixes — unsellable output disposal and liability

## Medium

### F-08-02 — Spill-to-water spread coupling needs a bound posting caller (still open)

- Severity: Medium
- Location: `src/farmbench/engine/waste-system.ts#spillReportable`, `src/farmbench/engine/waste-system.ts#pollutionLiabilityCents`, `src/farmbench/engine/waste-system.ts#advanceWasteNightTick`
- Finding: Reportability, pollution-liability math and the rider are source-verified, but the Night caller spreading a reportable spill into water and soil with a clamped per-tick liability posting is only partially traced; a reportable spill may disclose without accruing its bounded downstream liability.
- Fix: Bind the spread inside `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` with clamped per-tick accrual posting once through `src/farmbench/engine/ledger.ts#postLedgerEntry` under `src/farmbench/engine/waste-system.ts#WASTE_NIGHT_LIABILITY_CAP_CENTS`.
- Positive regression: create a reportable spill; advance one Night tick; assert bounded pollution liability posted once with water/soil linkage, cash and NAV.
- Negative regression: advance a second tick after compliance; assert no further accrual with unchanged NAV.

## Resolved since prior audit

- 08-F1 food-bank intake reset — resolved. `src/farmbench/engine/community.ts#resetFoodBankIntake` restores daily capacity bounded by `src/farmbench/engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS` and asserted by `src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake`, while receipts stay keyed by `src/farmbench/engine/community.ts#deriveDonationTransferId`; transfer-id history and hold stamps are untouched and `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` is re-checked before any gift.
- 08-F3 insurance claim keys — resolved. `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents` with `src/farmbench/engine/non-crop-insurance.ts#claimNoticeMet` and `src/farmbench/engine/non-crop-insurance.ts#coinsurancePenaltyFactor` caps recovery, and `src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey` with `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy` enforces exactly-once prevented-planting and claim-keyed no-op replay.
- 08-F4 early-bottling recheck timing — resolved. `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` re-checks `src/farmbench/engine/food-safety.ts#herdWithdrawalActive` at sale time, so bottling never clears withdrawal; the sale-time recheck governs.

## Verified as current (not findings)

- `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES`, `src/farmbench/engine/food-safety.ts#lotHoldActive`, `src/farmbench/engine/food-safety.ts#traceabilityComplete`, `src/farmbench/engine/food-safety.ts#SharedConsumptionOutlet`, `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock`.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-sale-gate.ts#lotFoodSafetyBlock`, `src/farmbench/engine/livestock-sale-gate.ts#livestockLotWithdrawalBlock`, `src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine`.
- `src/farmbench/engine/waste-system.ts#advanceWasteNightTick`, `src/farmbench/engine/waste-system.ts#WASTE_DUTY_KINDS`, `src/farmbench/engine/waste-system.ts#wasteDutyCostCents`, `src/farmbench/engine/waste-system.ts#chargeWasteDuty`, `src/farmbench/engine/waste-system.ts#wasteNightLiabilityAccrualCents`, `src/farmbench/engine/waste-system.ts#WASTE_NIGHT_LIABILITY_CAP_CENTS`, `src/farmbench/engine/waste-system.ts#deadStockCompliance`, `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours`, `src/farmbench/engine/waste-system.ts#spillPenaltyCents`, `src/farmbench/engine/waste-system.ts#noticeFineCents`, `src/farmbench/engine/waste-system.ts#wasteInspectionOutcome`, `src/farmbench/engine/waste-system.ts#noticeToComplyPassed`, `src/farmbench/engine/waste-system.ts#pollutionLiabilityCents`, `src/farmbench/engine/waste-system.ts#activatePollutionRider`.
- `src/farmbench/engine/predation.ts#DISPOSAL_METHODS`, `src/farmbench/engine/predation.ts#chooseDisposalMethod`, `src/farmbench/engine/predation.ts#uncollectedCarcassCount`, `src/farmbench/engine/predation.ts#predationAlerts`.
- `src/farmbench/engine/community.ts#neighbourSaleBlock`, `src/farmbench/engine/community.ts#DONATION_COUNTERPARTY_KINDS`, `src/farmbench/engine/community.ts#deriveDonationTransferId`, `src/farmbench/engine/community.ts#resetFoodBankIntake`.
- `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`, `src/farmbench/engine/livestock-value.ts#processedLotProvenance`, `src/farmbench/engine/livestock-value.ts#headAlreadyRemovedFromLot`.
- `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents`, `src/farmbench/engine/non-crop-insurance.ts#resolveNonCropLoss`, `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`, `src/farmbench/engine/insurance-engine.ts#preventedPlantingClaimKey`, `src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey`.
