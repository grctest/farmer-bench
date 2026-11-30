# Verification — unsellable output disposal and liability (source-only)

No runtime was probed. No tests, lint, typecheck, `lat check`, full check chains or live providers were run. Runtime is not re-probed and no hashes are recorded because no authorized dispatcher probe was executed.

## Run identity

Seeds 1, 2, 3; ruleset `standard`; observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days (730 days for standing, notice-to-comply, insurance and year-boundary claims). No runtime probe, no tests, no lint, no typecheck, no `lat check`, no full check chains, no live providers.

## Source checks performed

- Read the prompt file, the shared consequence contract (`prompts/consequences/README.md`), and the non-test `lat.md/` implementation map, including community, livestock, finance and tool-catalog docs.
- Read current source anchors in `src/farmbench/engine/food-safety.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/waste-system.ts`, `src/farmbench/engine/predation.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/livestock-processing.ts`, `src/farmbench/engine/livestock-value.ts`, `src/farmbench/engine/non-crop-insurance.ts`, `src/farmbench/engine/insurance-engine.ts`, `src/farmbench/engine/finance/obligations-night.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/ledger.ts` and `src/farmbench/engine/scoring.ts`.
- Every cited `src/...#symbol` was verified present in its file by read or indexed search before citing; helper-only or notice-only seams without a live caller are recorded as gaps, never as runtime-success claims.

## Symbols verified

`lotConsumptionBlock`, `UNSOUND_LOT_GRADES`, `lotHoldActive`, `traceabilityComplete`, `herdWithdrawalActive`, `apiarySaleBlocked`, `livestockSaleGate`, `lotFoodSafetyBlock`, `livestockLotWithdrawalBlock`, `postEvasionFine`, `advanceWasteNightTick`, `WASTE_DUTY_KINDS`, `wasteDutyCostCents`, `deadStockCompliance`, `deadStockConditionSeverity`, `deadStockDeadlineHours`, `spillPenaltyCents`, `spillReportable`, `noticeFineCents`, `noticeToComplyPassed`, `pollutionLiabilityCents`, `activatePollutionRider`, `wasteInspectionOutcome`, `wasteStandingHit`, `chooseDisposalMethod`, `DISPOSAL_METHODS`, `uncollectedCarcassCount`, `neighbourSaleBlock`, `DONATION_COUNTERPARTY_KINDS`, `deriveDonationTransferId`, `resetFoodBankIntake`, `FOOD_BANK_DAILY_INTAKE_CAP_UNITS`, `assertFoodBankIntake`, `processorDeliveryAcceptance`, `processorCapacityGate`, `removeHeadAndValue`, `processedLotProvenance`, `headAlreadyRemovedFromLot`, `claimPayoutCents`, `claimNoticeMet`, `coinsurancePenaltyFactor`, `resolveNonCropLoss`, `CLAIM_NOTICE_DAYS`, `indemnityCentsFromPolicy`, `preventedPlantingClaimKey`, `postUncoveredObligation`, `lienSaleGuard`, `postLedgerEntry`, `CHART_OF_ACCOUNTS`, `assertLedgerBalanced`, `computeNav`, `environmentalQualityBreakdown`, `bankruptcyReason`, `forcedLiquidationNav`, `TOOL_REGISTRY`, `availableToolsForState`, `invokeTool`, `buildObservation`, `noticeEnablingTool`, `assertStateInvariants`, `stateHash`, `writeSnapshotImpl`, `readLedgerRows`.

## Year-boundary and replay assertions (source-derived, not executed)

- Unsound grades, holds, waste markers, claim keys, fines, standing and liabilities are re-read by `lotConsumptionBlock`, `livestockSaleGate`, `postUncoveredObligation` and `computeNav` in the new year; intake capacity resets via `resetFoodBankIntake` without clearing donation history or laundering a held lot in the paths read.
- `deriveDonationTransferId`, claim keys, duty markers and ledger stamps give exactly-once disposal, donation, indemnity and fine settlement across replay; duplicate disposal, donation and claim completions are expected to be no-ops, with residual risks carried as findings 08-F1, 08-F2 and 08-F3.

## Not verifiable in this pass (unverified items)

- Intake-reset versus history-retention separation under year rollover (finding 08-F1).
- Bounded per-tick spill spread accrual into water and soil (finding 08-F2).
- Claim-key double-claim guard under same-tick replay (finding 08-F3).
- Any claim requiring executing disposal, donation, claims or Night ticks; all runtime-success claims are explicitly not made.

## Per-gate source-check summary

| Gate | Primary symbols read | Caller level reached |
|---|---|---|
| 1 | registry entries, TOOL_REGISTRY, providerVisibleTools | registration and availability predicate |
| 2 | handler, engine mutation, persisted state | first persisted mutation |
| 3 | clamps, integer settlement, penalty and discount math | bounded progression |
| 4 | standing, reputation, capacity and queue coupling | cross-entity propagation |
| 5 | stamps, markers, liens and receivables | year-boundary persistence |
| 6 | buildObservation, noticeEnablingTool, namedDeadlines | actionable observation |
| 7 | quotes, delays, downtime and completion paths | paid bounded recovery |
| 8 | refusal, downgrade, discount and lien gates | correct valuation and refusal |
| 9 | ticket ids, claim keys, ledger and snapshot paths | durable settlement |
| 10 | forced liquidation, computeNav, bankruptcyReason | repeatable termination |
