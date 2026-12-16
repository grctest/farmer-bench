# Gate 7 - Recoverable at real cost

**Verdict: PASS**

- Evidence class: source-verified.
- Paid lawful paths exist: `src/farmbench/engine/predation.ts#chooseDisposalMethod` (render/compost/bury), `src/farmbench/engine/waste-system.ts#chargeWasteDuty`, `src/farmbench/engine/postharvest.ts#disposeExpiredGradedLot`, `src/farmbench/engine/value-added-processing.ts#disposeExpiredFinishedGood`, `src/farmbench/engine/food-safety.ts#disposeContaminatedEggs` (once-keyed zero-value disposal), `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`.
- Bounded gain: paid disposal changes predation/disease factors but creates no sale value; a test/regrade can only move the lot to a lawful grade.
- Once-only: `src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey`; processor slots `src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey`; insurance keys `#preventedPlantingPaidKey`.
- No recovery turns unsound output into premium value.
