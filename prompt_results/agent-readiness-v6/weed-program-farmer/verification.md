# Verification — weed-program farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. Prior v6 deliverables dated 2026-11-27. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`
- `lat.md/crops.md`, `lat.md/compliance-trade.md`, `lat.md/precision-agronomy.md`, `lat.md/land-water.md`, `lat.md/crop-operations.md`
- `README.md`, `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` / `#providerVisibleTools` / `#availableToolsForState` / `#exportToolSchemas`
- `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` / `#fallbackArgKeysFor`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `tools/registry-types.ts#normalizeToolArgKeys`, `runner/dispatcher.ts#invokeTool`
- `src/farmbench/tools/registry/observability.ts#observabilityToolEntries:427` (`projectWeedSeedbank` caller); `tools/registry/field-work.ts#fieldWorkToolEntries`; `tools/registry/info-economy.ts#infoEconomyToolEntries`; `engine/observe.ts#buildObservation`
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` / `#fieldMoaResistance` / `#weedCompletionCharges:412`; `engine/soil.ts#advanceWeedSeedbank` / `#decayHerbicideCarryover` / `#projectWeedSeedbank:1158`
- `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` / `#createOperationWorkOrder`; `tools/registry/field-work-resistance.ts#withRecordedSprayMode:36`; `engine/application-constraints.ts#resistanceFactorAfterSpray`
- `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `engine/crop-operations.ts#applyFieldOperationCompletion`; `engine/application-constraints.ts#weedToolDecision`
- `src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement` / `#tillageSystemForbids`; `engine/field-history.ts#rotationAcceptance` / `#plantingRotationQuality`; `engine/crop-quality.ts#rotationWeedPressure` / `#refinedRotationQualityFactor`
- `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`; `engine/application-constraints.ts#checkApplicationLabel` / `#reiOverrideConsequence`
- `src/farmbench/engine/harvest.ts#harvestGrade`; `engine/markets.ts#sellSpotLot`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants`

## Method

Traced schema/availability → dispatcher → handler → engine mutation → Night → observation → ledger/NAV/scoring → invariants by direct source reads and targeted symbol searches. Whole-tree grep confirmed `projectWeedSeedbank` now has a live caller and `weedCompletionCharges` still uses memo-substring dedupe.

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs, root `README.md`, `CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence.

## Re-status of prior audit findings

- **M-41-1 — STILL OPEN. M-41-2 — STILL OPEN. L-41-3 — FIXED.**

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, invariants and persona profitability are not runtime-probed.
- No `bun test`, check chain, script or live provider was run.

## Caveat

Source snapshot only at commit `b22a8a34`. Persona params recorded in every artifact: seed `--seed 1` (not executed), `standard` rulesetId, default opening, 365-day horizon (1460 ticks). A source-only audit cannot assert dispatcher success or persona profitability.
