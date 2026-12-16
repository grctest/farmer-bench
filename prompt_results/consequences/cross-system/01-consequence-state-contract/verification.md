# Verification - consequence state contract

## Source-derived checks performed
- Read `src/farmbench/engine/soil-grading.ts` (compactionUplift, carryover ids, `deepCompactionCarryover`), `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts`, `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`.
- Read `src/farmbench/engine/waste-system.ts` (duty costs, liability cap, accrual helper, Night tick).
- Read `src/farmbench/engine/livestock-movements.ts#transferMaterialVectorExposure`, `#migrateHerdHealthStamps`, `#activeMaterialVectorEpisode`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.
- Read `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#sharedOutletLotBlock`, `#apiarySaleBlocked`, `#clearApiaryResidueViolation`; `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue`.
- Read `src/farmbench/engine/care.ts` (careStatus, claim guards), `src/farmbench/engine/scheduler/carry-over.ts` (pausedDays, autoResumeDecision, cancelParityKindForOrder).
- Read `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState`, `src/farmbench/engine/state/record-state.ts#NoticeState`.
- Read `src/farmbench/providers/prompt.ts` (selectPromptAlerts, visibleToolNames, truncatePromptToFloor).
- Symbol existence checked for every anchor: `TOOL_REGISTRY`, `availableToolsForState`, `invokeTool`, `runTick`, `CANONICAL_SYSTEM_ORDER`, `endPhase`, `createStandardSystems`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `bankruptcyReason`, `assertStateInvariants`, `assertFieldChemicalState`, `writeSnapshotImpl`, `parseSnapshotRow`, `noticeEnablingTool`, `namedDeadlines`, `herdDecisionProjection`, `buildObservation`, `assertRegisteredToolsInstalled`, `validateRegisteredToolReferenceStrict`, `careTaskClaimedThisTick`, `careTaskClaimedThisDay`.

## Replay / year-boundary assertions
- `field.deepCompaction` survives rollover by persistence but is never decayed by `DEEP_COMPACTION_ANNUAL_PERSISTENCE` (F-01-01).
- `HealthEpisodeState` absolute ordinals survive rollover, but `herdId` is not re-keyed on replacement (F-01-02).
- `wasteLiabilityStamp` is year-scoped, so it re-arms next year but cannot accrue a remainder (F-01-03).

## Explicit non-re-probed statements
- No dispatcher call, test, lint, typecheck, `lat check`, full check or live provider was run.
- No runtime claim is made for any gate; verdicts are source-derived.
- Seeds 2/3 and the 730-day horizon were reasoned about from absolute-ordinal code, not executed.
