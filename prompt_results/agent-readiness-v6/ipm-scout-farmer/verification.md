# Verification — IPM threshold-scout farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. Prior v6 deliverables dated 2026-11-27. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`
- `lat.md/precision-agronomy.md`, `lat.md/compliance-trade.md`, `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/crop-operations.md`
- `README.md`, `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` / `#providerVisibleTools` / `#availableToolsForState` / `#exportToolSchemas`
- `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` / `#fallbackArgKeysFor`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `tools/registry-types.ts#normalizeToolArgKeys`, `runner/dispatcher.ts#invokeTool`
- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `tools/registry/info-economy.ts#infoEconomyToolEntries`; `engine/scouting.ts#createScoutingRecord` / `#appendScoutingRecord`
- `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice:107`; `engine/pests.ts#pestDegreeDayPressure:543` / `#diseaseInfectionPressure:504` / `#pestTreatmentDecision:583` / `#projectResistanceTrajectory:815`
- `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`; `tools/work-order-label-checks.ts#applySprayLabelChecks` / `#checkStandardSprayBlocks`; `tools/registry-work-order-activation.ts#activateOperationWorkOrder`
- `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock:101` (with `scoutingApplicable:107-114`) / `#withRecordedSprayMode:36`
- `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder:970`; `engine/crop-interventions.ts#sprayCoverageEfficacy`; `engine/agronomy.ts#fieldMoaResistance`; `engine/application-constraints.ts#resistanceFactorAfterSpray`
- `src/farmbench/engine/beneficials.ts#releaseBeneficials` / `#beneficialSuppression`; `tools/registry-work-orders.ts#createOperationWorkOrder`; `engine/agronomy.ts#weedCompletionCharges:412`
- `src/farmbench/engine/agronomy.ts#fieldPestQuality` / `#createAgronomySystem`; `engine/harvest.ts#harvestGrade`; `engine/markets.ts#sellSpotLot`; `engine/observe.ts#buildObservation`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants`

## Method

Traced schema/availability → dispatcher → handler → engine mutation → Night → observation → ledger/NAV/scoring → invariants by direct source reads and targeted symbol searches. `pestDegreeDayPressure` was confirmed to have zero callers by whole-tree grep; `sprayThresholdBlock` was re-read in its current owner.

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs, root `README.md`, `CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence.

## Re-status of prior audit findings

- **H-40-1 — STILL OPEN. M-40-2 — STILL OPEN. M-40-3 — STILL OPEN (partial mitigation added).**

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, invariants and persona profitability are not runtime-probed.
- No `bun test`, check chain, script or live provider was run.

## Caveat

Source snapshot only at commit `b22a8a34`. Persona params recorded in every artifact: seed `--seed 1` (not executed), `standard` rulesetId, default opening, 365-day horizon (1460 ticks). A source-only audit cannot assert dispatcher success or persona profitability.
