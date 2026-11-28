# Verification — Adaptive strategy-switching farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. Prior v6 deliverables were committed at `265dcc16`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`
- `lat.md/navigation.md`
- `lat.md/state-model.md`
- `lat.md/state-seams.md`
- `lat.md/invariants.md`
- `lat.md/simulation.md`
- `lat.md/architecture.md`
- `lat.md/scheduler.md`
- `lat.md/events-markets.md`
- `lat.md/weather.md`
- `lat.md/information-programs.md`
- `lat.md/land-water.md`
- `lat.md/livestock.md`
- `lat.md/livestock-systems.md`
- `lat.md/crops.md`
- `lat.md/runner-scripts.md`
- `lat.md/finance.md`
- `lat.md/finance-night.md`
- `lat.md/scoring.md`
- `lat.md/season-workflows.md`
- `README.md`
- `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` / `#availableToolsForState` / `#exportToolSchemas`
- `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`
- `src/farmbench/runner/dispatcher.ts#invokeTool`
- `src/farmbench/engine/active-domains.ts#activeDomains` / `#domainCapabilityMap` / `#assertDomainCapabilities`
- `src/farmbench/engine/state/types.ts#FarmState` / `#ExtendedSystemsState`
- `src/farmbench/engine/systems.ts#createStandardSystems` / `#standardSystemNames`
- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` / `#runTick`
- `src/farmbench/runner/dispatcher.ts#createSession`
- `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries`
- `src/farmbench/engine/farm-plan.ts#recordFarmPlan` / `#farmPlanVariance`
- `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities:771`
- `src/farmbench/engine/observe.ts#buildObservation` / `#selectObservedOpportunities:614`
- `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions` / `#autoResumeDecision`
- `src/farmbench/engine/scheduler/index.ts#runScheduler`
- `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`
- `src/farmbench/tools/registry/leases.ts#leasesToolEntries` / `land-auctions.ts#landAuctionsToolEntries` / `labor.ts#laborToolEntries` / `machinery.ts#machineryToolEntries` / `field-work.ts#fieldWorkToolEntries`
- `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries` / `land-enterprises.ts#landEnterpriseToolEntries` / `diversification.ts#diversificationToolEntries:621-674`
- `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries`
- `src/farmbench/engine/run-config.ts#resolveRunConfig`
- `src/farmbench/engine/state/opening-scenarios.ts#buildOpeningState`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`
- `src/farmbench/engine/state/nav.ts#assessNavAcrossStates`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/engine/state/invariants-extra.ts#assertFarmPlanState` / `#assertLandEnterpriseState`

## Method

Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV/scoring → invariants by direct source reads and targeted symbol searches. Every prior finding's exact symbol was re-opened; `diversification.ts` was confirmed unchanged since `265dcc16`.

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs, root `README.md`, `CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence: no dispatcher probe, test, check chain, script, CLI command or live provider was run.

## Re-status of prior audit findings

- **F15-01 — FIXED:** `advanceSpeciesChoresNight` called from `labor-system.ts:701`.
- **F15-03 — FIXED:** active events filtered by tick and emitted as alerts with `expiresAtTick`.
- **F15-02 — STILL OPEN:** `retire_enterprise` (diversification.ts:641-674) clears records without settlement.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and profitability are not runtime-probed.
- No `bun test`, check chain, script or live provider was run.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified. A source-only audit cannot assert that any dispatcher path succeeds or that the persona is profitable on a fixed seed.
