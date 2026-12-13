# Verification

## Method

Source-only audit of `/workspace/farmer-bench` (git HEAD `688b1b415`). No test, lint, typecheck, `lat check`, dispatcher probe or provider was run.

## Authorized probe evidence

None. Runtime behaviour is **not re-probed**.

## Source-derived checks

| Check | Method | Result |
|---|---|---|
| Matrix anchors exist | `grep` for each named symbol | All present: `CALIBRATED_DISEASE_RESPONSE`, `saleGateForHerd`, `arrivalStandstill`, `movementEvasionFromHerd`, `standstillStatus`, `UNREPORTED_MOVEMENT_EVASION_FINE_CENTS`, `recordTreatment`, `withdrawalTicksRemaining`, `checkLivestockSaleAllowed`, `herdWithdrawalActive`, `matchingWithdrawalActive`, `residueTestOutcome`, `RESIDUE_TEST_FINE_CENTS`, `traceabilityComplete`, `lotConsumptionBlock`, `UNSOUND_LOT_GRADES`, `lotHoldActive`, `SharedConsumptionOutlet`, `sharedOutletLotBlock`, `apiarySaleBlocked`, `honeyLotHoldUntilTick`, `honeyGrade`, `advanceHoneyStorage`, `deadStockDeadlineHours`, `chargeWasteDuty`, `wasteInspectionOutcome`, `advanceWasteNightTick`, `wasteNightLiabilityAccrualCents`, `processorCapacityGate`, `processorDeliveryAcceptance`, `processorSlotLedgerKey`, `beefCarcassGrade`, `meatChickenGrade`, `cullSettlementCents`, `recordHerdDiagnostic`, `herdDecisionProjection`, `noticeEnablingTool` |
| Evasion fine payable leg | read `livestock-sale-gate.ts:391-411` | Unpaid remainder credited to `accounts_payable`; prior NEW-01 resolved |
| Disease decrement once | read `livestock-disease.ts:212,256-258` | One decrement per pass; clear at ≤0 |
| Processor call sites gate first | read `markets.ts:1505,1722`, `registry-livestock-depth.ts:528,676` | Sale gate precedes (F2) |
| Zone distance precedence | read `livestock-sale-gate.ts:610,641-655` | Caller value wins; avian-only fallback (F1) |
| Hive product ids | catalog read via prior audit plus current apiary grep | `honey_extracted` only; apiary gate consulted by traced outlets |
| Ledger once/balanced | read `ledger.ts:147-260` | Closed-period throw, balance, monotone ids, `onceKey` |
| Implementation-map docs | directory listing | Four named documents absent |

## Replay and year-boundary assertions (source-derived, not executed)

- Seeds 2/3: deterministic ordering and seeded disease draws; no replay run.
- 730 days: episodes, holds, quarantine and withdrawal use absolute stamps or bounded counters; no replay run.
- `cohort`/`individual` detail and `realism_v1` were not exercised.

## Explicit non-re-probed statements

- No tool, dispatcher call or provider call was made.
- No test/lint/typecheck/`lat check` was run (batch rules).
- F1–F3 are static findings; runtime impact is inferred.
- Economic results are source conclusions, not measured runs.
