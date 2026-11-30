# Verification — rotation-planner farmer audit (v6 re-run, 2026-11-29)

Audit control: seed **1** (recorded, not executed); ruleset `standard` (`realism_v1` zones opt-in); opening scenario `standard`; horizon 365 days / 1460 ticks.

## What was done

- Direct reads of the prompt, non-test `lat.md/*.md` (incl. `land-water.md`, `crops.md`, `crop-operations.md`, `spatial-realism.md`, `spatial-internals.md`, `scheduler.md`, `finance.md`, `finance-night.md`, `scoring.md`, `invariants.md`, `tool-domains.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`), root `README.md` and `CHANGELOG.md` — **source-verified / committed-artifact**.
- Source reads/symbol searches for every prompt section-4 symbol: `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`, `fieldWorkToolEntries`, `farmPlanToolEntries`, `recordCropPlan`, `cropPlanBudget`, `latestCropPlan`, `recordFarmPlan`, `farmPlanVariance`, `withFieldHistory`, `yearsSinceHistoryCrop`, `rotationAcceptance`, `rotationDiversityIndex`, `plantingRotationQuality`, `withPlantingHistoryQuality`, `historyForFieldZone`, `mergeFieldZoneHistoriesToField`, `rotationPenaltyForFieldZone`, `zonedRotationPenaltyFactor`, `rotationPenaltyForZone`, `plantZone`, `harvestZone`, `rotationPenaltyForZone`, `ROTATION_INTERVAL_YEARS`, `refinedRotationQualityFactor`, `rotationPathogenPressure`, `rotationWeedPressure`, `continuousCornFactorForHistory`, `continuousCornYieldFactor`, `soilMemoryYieldFactor`, `createAgronomySystem`, `createPlantingWorkOrder`, `runScheduler`, `applyCropWorkOrderCompletion`, `harvestToInventory`, `settledLotPriceCents`, `buildObservation`, `buildZoneAlerts`, `postLedgerEntry`, `accountBalanceCents`, `scoreFarmRun`, `assertStateInvariants`, `assertFarmPlanState`, `assertTillageState` — **source-verified**. Confirmed the harvest split into `crop-completion-harvest.ts` and its 3-argument `harvestedYield` call at `:539`.
- Counterfactual lane `v6-rotation-diversity-farmer` (`runner/lifecycle-drivers-environmental.ts:1659-1666`) and `CHANGELOG.md:16` — **committed-artifact**. Prior v6 folder used only as **historical** lead.

## What was NOT done

- No `bun test`, full check chain, CLI command or scripted driver run.
- No fixed-seed public-dispatcher probe (no operator authorization) — runtime **not runtime-probed**; no runtime success claimed.
- No live model provider invoked.
- No source, test, config, catalog, `lat.md/`, prompt, golden or reference artifact modified.

## Evidence-class legend

- **source-verified** — read directly from current `src/`/`lat.md/` on 2026-11-29.
- **committed-artifact** — checked-in CHANGELOG/reference artifact (dated evidence).
- **runtime-probed** — reserved; not used.
- **historical** — prior report, used only as a lead.

## Finding-status changes versus the prior audit

| Prior finding | Status now | Evidence |
|---|---|---|
| R-01–R-04 | still open | source-verified |
| R-05 dormant helpers | still partially closed; `zonedRotationPenaltyFactor` live | source-verified |

No `lat.md/` changes were made, so `lat check` was not run. No files outside the eight assigned folders were modified.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: engine/crop-zones.ts:1166 rotationAcceptance returns penalty/reasons only; engine/yield.ts#continuousCornFactorForHistory (62-85) not wired into live harvest context. New/relevant symbols: `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity`, `src/farmbench/engine/soil.ts#coverFractionForField`.
Changed files: `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/soil.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
