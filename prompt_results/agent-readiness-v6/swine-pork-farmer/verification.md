# Verification — Swine/pork farmer (re-run)

**Re-run metadata:** 2026-11-28, current source `b170effb` (2026-11-28 21:23 UTC). Re-verified after commits `d65e9624`, `b22a8a34`, `2d7e676d`, `54238115`, `9fe6429a`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/crop-operations.md`, `lat.md/environmental-systems.md`, `lat.md/events-markets.md`, `lat.md/marketing-channels.md`, `lat.md/enterprise-economics.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, root `README.md`, `CHANGELOG.md`.

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY:579` / `#availableToolsForState:715` / `#providerVisibleTools:741` / `#exportToolSchemas:807`
- `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys:357`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs:43`; `src/farmbench/runner/dispatcher.ts#invokeTool:901`
- `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries:81`; `registry-livestock.ts#manageLivestock:161`; `registry-livestock-sales.ts#buyLivestock:1404` / `#sellLivestockProduct`; `registry-livestock-husbandry.ts#manageLivestockHusbandry:74`; `registry-livestock-followups.ts#manageLivestockFollowups:76`; `registry-livestock-depth.ts#manageLivestockDepth:163`
- `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS` / `#evaluateRation` / `#rationSwitchPenalty` / `#heatIntakeFactor` / `#assessBunkSpace`; `livestock-growth.ts#weightAtAgeKg`; `calibrated-livestock.ts#feedForGainKg:96`; `livestock.ts:5`
- `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS`; `livestock-nutrition.ts#giveColostrum`; `livestock-health.ts#recordTreatment` / `#checkLivestockSaleAllowed`; `livestock-disease.ts#advanceHerdDisease`; `routine-husbandry.ts#applyRoutineProcedure`; `herd-work.ts#runWeighSession`
- `src/farmbench/engine/livestock-welfare.ts#welfareBand`; `housing.ts#checkHousingCapacity`; `housing-grazing.ts#overstockingConditionPenalty`; `livestock-husbandry.ts#disposalCompoundCharge` / `#arrivalStandstill`
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `livestock-movements.ts#issueMovementCertificate`; `livestock-processing.ts#processorDeliverySlots` / `#processorDeliveryAcceptance`; `value-added-processing.ts#PROCESSING_LINES` / `#processValueAddedBatch` / `#advanceProcessingNight`; `market-sale-paths.ts#settledLotPriceCents`
- `src/farmbench/engine/observe.ts#buildObservation`; `scoring.ts#scoreFarmRun` / `#computeDetailedNav`; `state/invariants.ts#assertStateInvariants`; `state/invariants-livestock.ts#assertLivestock`

## Method

Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV/scoring → invariants by direct reads and targeted symbol searches in current source. A helper, constant, state field or notice without a live caller is recorded as advisory, not as a working loop. `feedForGainKg` callers were searched repository-wide.

## Evidence classes used

- **source-verified** for all current traces and finding status.
- **committed-artifact** for `lat.md/` docs and root `README.md`/`CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- **runtime-probed**: none. No dispatcher probe, test, check chain, script, CLI command or live provider was run.

## Re-status of prior findings

- **F13-01 — STILL OPEN:** `feedForGainKg` (`calibrated-livestock.ts:96`, re-export `livestock.ts:5`) has no live caller; growth uses `weightAtAgeKg`/cohort math.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, invariants and profitability are **not runtime-probed**.
- No `bun test`, full check chain, script or live provider run (per prompt guardrails).

## Caveat

Source snapshot at `b170effb`. Other agents may edit source in parallel. A source-only audit cannot assert that any dispatcher path succeeds or that the persona is profitable on a fixed seed.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`; changed files `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-sale-gate.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
