# Verification — Integrated two-enterprise farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. Prior v6 deliverables were committed at `265dcc16`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`
- `lat.md/navigation.md`
- `lat.md/crops.md`
- `lat.md/crop-operations.md`
- `lat.md/livestock.md`
- `lat.md/livestock-systems.md`
- `lat.md/environmental-systems.md`
- `lat.md/state-model.md`
- `lat.md/state-seams.md`
- `lat.md/invariants.md`
- `lat.md/simulation.md`
- `lat.md/scheduler.md`
- `lat.md/marketing-channels.md`
- `lat.md/events-markets.md`
- `lat.md/finance.md`
- `lat.md/finance-night.md`
- `lat.md/scoring.md`
- `README.md`
- `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/engine/active-domains.ts#activeDomains`
- `src/farmbench/engine/state/types.ts#FarmState`
- `src/farmbench/engine/systems.ts#createStandardSystems`
- `src/farmbench/engine/tick.ts#runTick`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/engine/forage.ts#FORAGE_CROPS` / `#applyForageWorkOrderCompletion` / `#setForageBudget:1086` / `#forageCoverDays:1133` / `#forageAlerts:1189-1201`
- `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`
- `src/farmbench/engine/livestock-ration.ts#evaluateRation`
- `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`
- `src/farmbench/engine/intercropping.ts#grazeCoverCrop`
- `src/farmbench/engine/grazing.ts#grazePaddock`
- `src/farmbench/engine/soil.ts#applyNutrients`
- `src/farmbench/engine/bees.ts#pollinationFactor` / `#effectiveHives`
- `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees` / `registry-livestock-bees-actions.ts#manageBeesPlace`
- `src/farmbench/engine/agronomy.ts#fieldPestQuality`
- `src/farmbench/engine/crop-completion.ts:2127-2171` (`harvestPollination`, `settledValueFactor`)
- `src/farmbench/engine/manure-application.ts#calculateManureNutrients`
- `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` / `#applyFinishedCompost`
- `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` / `manure.ts#manureToolEntries`
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`
- `src/farmbench/engine/apiary-quality.ts#honeyGrade`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
- `src/farmbench/engine/scheduler/index.ts#runScheduler` / `capacity.ts#capacityResourcesForState` / `carry-over.ts#autoResumeDecision`
- `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`
- `src/farmbench/tools/registry/markets.ts#marketsToolEntries`
- `src/farmbench/engine/markets.ts#sellSpotLot`
- `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`
- `src/farmbench/engine/observe.ts#buildObservation`

## Method

Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV/scoring → invariants by direct source reads and targeted symbol searches. Every prior finding's exact symbol was re-opened; `forage.ts` was confirmed unchanged since `265dcc16`.

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs, root `README.md`, `CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence: no dispatcher probe, test, check chain, script, CLI command or live provider was run.

## Re-status of prior audit findings

- **F19-01 — FIXED:** harvest pollination reaches `settledValueFactor` at completion (`crop-completion.ts:2127-2171`).
- **F19-02 — STILL OPEN:** forage head-day budget is advisory; feed action does not enforce it.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and combined profitability are not runtime-probed.
- No `bun test`, check chain, script or live provider was run.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified. A source-only audit cannot assert that any dispatcher path succeeds or that the persona is profitable on a fixed seed.
