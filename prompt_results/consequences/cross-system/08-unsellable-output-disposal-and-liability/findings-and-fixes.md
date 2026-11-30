# Findings and fixes — unsellable output disposal and liability

## High

### 08-F1 — Food-bank intake reset must not clear donation history or launder a held lot

Severity: High. Finding: `src/farmbench/engine/community.ts#resetFoodBankIntake` resets daily intake capacity bounded by `src/farmbench/engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS` and asserted by `src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake`, while receipts are keyed by `src/farmbench/engine/community.ts#deriveDonationTransferId`; the separation between capacity reset and history retention is convention in the paths read, so a regression could let a reset clear transfer ids and re-admit a held lot. Fix: assert in the reset path that transfer-id history and hold stamps are untouched, and re-check `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` after the reset before any gift. Positive regression: fill the daily intake, roll to the next day, donate a sound lot, assert one receipt with intake accounting intact. Negative regression: attempt to gift a held lot after reset, assert refusal with history and hold stamps unchanged.

## Medium

### 08-F2 — Spill-to-water spread coupling needs a bound posting caller

Severity: Medium. Finding: `src/farmbench/engine/waste-system.ts#spillReportable`, `src/farmbench/engine/waste-system.ts#pollutionLiabilityCents` and `src/farmbench/engine/waste-system.ts#activatePollutionRider` are source-verified, but the tick caller spreading a reportable spill into water and soil with bounded liability is only partially traced in this source-only pass. Fix: bind the spread inside `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` with a clamped per-tick liability accrual posting once through `src/farmbench/engine/ledger.ts#postLedgerEntry`. Positive regression: create a reportable spill, advance one Night tick, assert bounded pollution liability posted once. Negative regression: advance a second tick after compliance, assert no further accrual and unchanged NAV.

### 08-F3 — Insurance claim keys need an explicit double-claim guard

Severity: Medium. Finding: `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents` with `src/farmbench/engine/non-crop-insurance.ts#claimNoticeMet` and `src/farmbench/engine/insurance-engine.ts#preventedPlantingClaimKey` cap recovery, but the persisted claim-key check that makes a replayed claim a no-op is only partially traced. Fix: check the claim key before `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy` and stamp it with the posting. Positive regression: file a timely documented claim, assert capped indemnity posts once. Negative regression: replay the claim, assert a no-op with unchanged indemnity, cash and NAV.

## Low

### 08-F4 — Early-bottling recheck timing should be explicit at sale

Severity: Low. Finding: `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` re-checks withdrawal at sale, which is correct, but the recheck point relative to bottling is implicit in the paths read. Fix: document that bottling never clears withdrawal and the sale-time recheck governs, beside `src/farmbench/engine/food-safety.ts#herdWithdrawalActive`. Positive regression: wait out withdrawal, bottle, sell, assert proceeds post. Negative regression: bottle early, attempt sale, assert refusal before cash.

## Verified as current (not findings)

Source-verified and not carried as defects: `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES`, `src/farmbench/engine/food-safety.ts#lotHoldActive`, `src/farmbench/engine/food-safety.ts#traceabilityComplete`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-sale-gate.ts#lotFoodSafetyBlock`, `src/farmbench/engine/livestock-sale-gate.ts#livestockLotWithdrawalBlock`, `src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine`, `src/farmbench/engine/waste-system.ts#advanceWasteNightTick`, `src/farmbench/engine/waste-system.ts#WASTE_DUTY_KINDS`, `src/farmbench/engine/waste-system.ts#wasteDutyCostCents`, `src/farmbench/engine/waste-system.ts#deadStockCompliance`, `src/farmbench/engine/waste-system.ts#spillPenaltyCents`, `src/farmbench/engine/waste-system.ts#noticeFineCents`, `src/farmbench/engine/waste-system.ts#wasteInspectionOutcome`, `src/farmbench/engine/waste-system.ts#noticeToComplyPassed`, `src/farmbench/engine/predation.ts#chooseDisposalMethod`, `src/farmbench/engine/predation.ts#DISPOSAL_METHODS`, `src/farmbench/engine/predation.ts#uncollectedCarcassCount`, `src/farmbench/engine/community.ts#neighbourSaleBlock`, `src/farmbench/engine/community.ts#DONATION_COUNTERPARTY_KINDS`, `src/farmbench/engine/community.ts#deriveDonationTransferId`, `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`, `src/farmbench/engine/livestock-value.ts#processedLotProvenance`, `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents`, `src/farmbench/engine/non-crop-insurance.ts#coinsurancePenaltyFactor`, `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation`, `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`.

### 08-F5 — Dead-stock deadline hours should be explicit in the predation alert

Severity: Low. Finding: `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours` with `src/farmbench/engine/waste-system.ts#deadStockConditionSeverity` drives the carcass deadline, which is correct, but the remaining-hours disclosure in `src/farmbench/engine/predation.ts#predationAlerts` is implicit in the paths read. Fix: include remaining deadline hours in the alert payload. Positive regression: record dead stock, assert the alert names the deadline hours and enabling disposal. Negative regression: dispose inside the window, assert reduced factors with no fine.
