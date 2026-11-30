# Verification — IPM threshold-scout farmer (re-run 2026-11-29)

**Metadata:** HEAD `b170effb`; prior snapshot `b22a8a34`; `agronomy.ts` (+32) and `registry-work-order-activation.ts` (+69) changed in between. No source, test, config, catalog, `lat.md/`, prompt or reference artifact modified.

## Documents read (committed-artifact)
`lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `precision-agronomy.md`, `compliance-trade.md`, `crops.md`, `weather.md`, `crop-operations.md`, root `README.md`, `CHANGELOG.md`.

## Source modules inspected (source-verified)
- `tools/registry.ts#TOOL_REGISTRY:579`, `#availableToolsForState:715`, `#providerVisibleTools:741`, `#exportToolSchemas:807`; `tools/input-schema-fallbacks.ts:232,909`; `runner/tool-validation.ts:43`; `tools/registry-types.ts:357`; `runner/dispatcher.ts:901`.
- `tools/registry/field-work.ts#fieldWorkToolEntries`; `tools/registry/info-economy.ts#scout_field_visit:548`; `engine/scouting.ts#createScoutingRecord:237`, `#appendScoutingRecord:262`.
- `tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice:107` (degree-days `:145-150`, leaf wetness `:137-144`, pressure fallback `:157`, decision `:163-168`); `engine/pests.ts#diseaseInfectionPressure:504`, `#pestDegreeDayPressure:543`, `#pestTreatmentDecision:583`, `#projectResistanceTrajectory:815`.
- `tools/registry-work-orders.ts#createOperationWorkOrder:290`, `#createSprayWorkOrder:1411`, label checks `:1645,1667`; `tools/work-order-label-checks.ts#applySprayLabelChecks:91`, `#checkStandardSprayBlocks:514`; `tools/registry-work-order-activation.ts#activateOperationWorkOrder:129`; `tools/registry/field-work-resistance.ts#sprayThresholdBlock:102`, `withRecordedSprayMode:36`.
- `engine/crop-operations.ts#applySprayWorkOrderCore:534`, `#applySprayWorkOrder:970`, `#applyFieldOperationCompletion:1208`; `engine/crop-interventions.ts#sprayCoverageEfficacy:214`; `engine/agronomy.ts#fieldMoaResistance:300`, `#fieldPestQuality:557`, `#weedCompletionCharges:411`.
- `engine/application-constraints.ts#checkApplicationLabel:343`, `#resistanceFactorAfterSpray:1527`; `engine/beneficials.ts#releaseBeneficials:119`, `#beneficialSuppression:345`.
- `engine/harvest.ts#harvestGrade:172`; `engine/markets.ts#sellSpotLot:794`; `engine/observe.ts#buildObservation:2702`; `engine/ledger.ts#postLedgerEntry:141`; `engine/scoring.ts#scoreFarmRun:968`; `engine/state/invariants.ts#assertStateInvariants:115`.

## Method
Direct reads and whole-tree caller searches along registration → schema → dispatcher → handler → engine → Night → observation → ledger/scoring → invariants. Whole-tree grep confirmed `pestDegreeDayPressure` has no caller; prior findings re-opened in current owners.

## Evidence classes
**source-verified** for traces/statuses; **committed-artifact** for docs/baseline; **historical** for prior leads; **runtime-probed** none.

## Re-status of prior findings
H-40-1, M-40-2, M-40-3 still open (M-40-3 partially mitigated); E-40-1 not verifiable; no prior finding silently dropped.

## Unresolved checks / blockers
No fixed-seed 365-day dispatcher run; terminal state, invariants and persona profitability not runtime-probed. No test/check/script/provider execution.

## Caveat
Source snapshot at `b170effb`. Persona params: seed `--seed 1` (not executed), `standard`, default opening, 365 days (1,460 ticks). A source-only audit cannot assert dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/pests.ts#pestObservationAlerts`, `src/farmbench/engine/pests.ts#pestCropValueCentsPerAcre`, `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION`; changed files `src/farmbench/engine/pests.ts`, `src/farmbench/engine/beneficials.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/tools/registry/field-work-advisory.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
