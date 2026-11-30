# Verification — Integrated two-enterprise farmer (re-run)

**Re-run metadata:** 2026-11-28, current source `b170effb` (21:23 UTC). Re-verified after `d65e9624`, `b22a8a34`, `54238115`, `9fe6429a`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/environmental-systems.md`, `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, `lat.md/scheduler.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, root `README.md`, `CHANGELOG.md`.

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/engine/active-domains.ts#activeDomains`; `state/types.ts#FarmState`; `systems.ts#createStandardSystems`; `tick.ts#CANONICAL_SYSTEM_ORDER` / `#runTick`; `state/invariants.ts#assertStateInvariants`.
- `src/farmbench/engine/forage.ts#FORAGE_CROPS` / `#applyForageWorkOrderCompletion` / `#setForageBudget:1067-1092` / `#forageCoverDays:1114` / `#forageAlerts:1126-1183`; `tools/registry-work-order-forage.ts#forageToolEntries`; `livestock-ration.ts#evaluateRation`; `tools/registry/inputs.ts#inputsToolEntries`.
- `src/farmbench/engine/intercropping.ts#grazeCoverCrop`; `grazing.ts#grazePaddock`; `soil.ts#applyNutrients`.
- `src/farmbench/engine/bees.ts#pollinationFactor` / `#effectiveHives:672`; `tools/livestock/registry-livestock-bees.ts#manageBees` / `registry-livestock-bees-actions.ts#manageBeesPlace`; `agronomy.ts#fieldPestQuality`; `crop-completion-harvest.ts:1004-1047` (`harvestPollination` → `settledValueFactor`, F19-01 current owner).
- `src/farmbench/engine/manure-application.ts#calculateManureNutrients` / `manure-storage.ts#advanceManureStorageNight` / `#applyFinishedCompost`; `tools/registry/manure-storage.ts#manureStorageToolEntries` / `manure.ts#manureToolEntries`; `soil-amendments.ts#applySoilAmendment`.
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`; `apiary-quality.ts#honeyGrade`; `registry-livestock-sales.ts#sellLivestockProduct`.
- `src/farmbench/engine/scheduler/index.ts#runScheduler` / `capacity.ts#capacityResourcesForState` / `carry-over.ts#autoResumeDecision`; `tools/registry/scheduler.ts#schedulerToolEntries`; `dispatcher.ts#invokeTool`.
- `src/farmbench/tools/registry/markets.ts#marketsToolEntries`; `engine/markets.ts#sellSpotLot`; `storage-logistics.ts#consumeInventoryQuantity`; `market-sale-paths.ts#settledLotPriceCents`; `scoring.ts#scoreFarmRun`; `observe.ts#buildObservation`.

## Method

Traced registry → schemas → availability → dispatcher → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants by direct reads and symbol searches. Checked cross-domain seams, shared capacity, separate lot settlement, caller-controlled prices and budget enforcement. Callers of `setForageBudget`/`forageAlerts`/`forageCoverDays` and `harvestPollination` were searched.

## Evidence classes used

- **source-verified** for current traces and finding status.
- **committed-artifact** for `lat.md/` docs and root docs.
- **historical** for prior-audit leads.
- **runtime-probed**: none (no dispatcher probe, test, check chain, script or live provider).

## Re-status of prior findings

- **F19-02 — STILL OPEN:** forage head-day budget is advisory; feed handler does not enforce it.
- **F19-01 — FIXED (re-verified):** pollination settled at harvest; current owner `crop-completion-harvest.ts:1004-1047`.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, invariants and combined profitability **not runtime-probed**.
- No tests/check chain/live provider (per prompt guardrails).

## Caveat

Source snapshot at `b170effb`. Other agents may edit source in parallel. A source-only audit cannot assert dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`; changed files `src/farmbench/engine/bees.ts`, `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/engine/forage.ts`, `src/farmbench/engine/scheduler/capacity.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
