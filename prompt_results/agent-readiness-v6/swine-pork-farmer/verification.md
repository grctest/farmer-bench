# Verification — Swine/pork farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. Prior v6 deliverables were committed at `265dcc16`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`
- `lat.md/navigation.md`
- `lat.md/livestock.md`
- `lat.md/livestock-systems.md`
- `lat.md/nutrient-herd-detail.md`
- `lat.md/crop-operations.md`
- `lat.md/environmental-systems.md`
- `lat.md/events-markets.md`
- `lat.md/marketing-channels.md`
- `lat.md/enterprise-economics.md`
- `lat.md/finance.md`
- `lat.md/finance-night.md`
- `lat.md/scoring.md`
- `lat.md/state-model.md`
- `lat.md/state-seams.md`
- `lat.md/invariants.md`
- `README.md`
- `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` / `#availableToolsForState` / `#exportToolSchemas`
- `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`
- `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`
- `src/farmbench/runner/dispatcher.ts#invokeTool`
- `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`
- `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry`
- `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups`
- `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`
- `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS` / `#evaluateRation` / `#rationSwitchPenalty` / `#heatIntakeFactor` / `#assessBunkSpace`
- `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES` / `#weightAtAgeKg`
- `src/farmbench/engine/calibrated-livestock.ts#feedForGainKg:96`
- `src/farmbench/engine/livestock.ts#createLivestockSystem:351` (re-export at line 5)
- `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS`
- `src/farmbench/engine/livestock-nutrition.ts#giveColostrum`
- `src/farmbench/engine/livestock-health.ts#recordTreatment` / `#checkLivestockSaleAllowed`
- `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`
- `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure`
- `src/farmbench/engine/herd-work.ts#runWeighSession`
- `src/farmbench/engine/livestock-welfare.ts#welfareBand`
- `src/farmbench/engine/housing.ts#checkHousingCapacity`
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`
- `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`
- `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots` / `#processorDeliveryAcceptance`
- `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` / `#processValueAddedBatch` / `#advanceProcessingNight`
- `src/farmbench/engine/scoring.ts#scoreFarmRun` / `#computeDetailedNav`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`

## Method

Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV/scoring → invariants by direct source reads and targeted symbol searches. A helper, constant, state field or notice without a live caller is recorded as advisory, not as a working loop. `feedForGainKg` callers were searched repository-wide in current source.

## Evidence classes used

- **source-verified** for all current traces and finding status.
- **committed-artifact** for `lat.md/` docs, root `README.md`, `CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence: no dispatcher probe, test, check chain, script, CLI command or live provider was run.

## Re-status of prior audit findings

- **F13-01 — STILL OPEN:** `feedForGainKg` (`calibrated-livestock.ts:96`, re-export `livestock.ts:5`) has no live caller; growth uses `weightAtAgeKg`/cohort math.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and profitability are not runtime-probed.
- No `bun test`, check chain, script or live provider was run.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified during this audit. A source-only audit cannot assert that any dispatcher path succeeds or that the persona is profitable on a fixed seed.
