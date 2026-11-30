# Verification — Adaptive strategy-switching farmer (re-run)

**Re-run metadata:** 2026-11-28, current source `b170effb` (21:23 UTC). Re-verified after `d65e9624`, `b22a8a34`, `54238115`, `9fe6429a`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, `lat.md/architecture.md`, `lat.md/scheduler.md`, `lat.md/events-markets.md`, `lat.md/weather.md`, `lat.md/information-programs.md`, `lat.md/land-water.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/crops.md`, `lat.md/runner-scripts.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/season-workflows.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, root `README.md`, `CHANGELOG.md`.

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/engine/active-domains.ts#activeDomains` / `#domainCapabilityMap` / `#assertDomainCapabilities`; `state/types.ts#FarmState` / `#ExtendedSystemsState`.
- `src/farmbench/engine/systems.ts#createStandardSystems` / `#standardSystemNames`; `tick.ts#CANONICAL_SYSTEM_ORDER` / `#runTick`; `runner/dispatcher.ts#createSession` / `#invokeTool`.
- `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries`; `engine/farm-plan.ts#recordFarmPlan` / `#farmPlanVariance`; `engine/profit-opportunities.ts#visibleProfitOpportunities`; `engine/observe.ts#buildObservation`.
- `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions` / `#autoResumeDecision`; `scheduler/index.ts#runScheduler`; `tools/registry/scheduler.ts#schedulerToolEntries`.
- `src/farmbench/tools/registry/leases.ts#leasesToolEntries`; `land-auctions.ts#landAuctionsToolEntries`; `labor.ts#laborToolEntries`; `machinery.ts#machineryToolEntries`; `field-work.ts#fieldWorkToolEntries`.
- `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`; `land-enterprises.ts#landEnterpriseToolEntries`; `diversification.ts#diversificationToolEntries:621-674`; `tools/livestock/apiary.ts#apiaryToolEntries`.
- `src/farmbench/engine/run-config.ts#resolveRunConfig`; `state/opening-scenarios.ts#buildOpeningState`; `scoring.ts#scoreFarmRun`; `state/nav.ts#assessNavAcrossStates`.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `invariants-extra.ts#assertFarmPlanState` / `#assertLandEnterpriseState`; `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; `runner/tool-validation.ts#validateToolArgs`.
- `src/farmbench/engine/labor-system.ts:76,701` (`advanceSpeciesChoresNight` live caller — F15-01).

## Method

Traced registry → schemas → availability → validation/normalization → dispatcher → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants by direct reads and symbol searches. Checked pivot activation/deactivation, capability assertions, fixed system set, carry-over idempotency, caller-trusted economics and post-mutation persistence.

## Evidence classes used

- **source-verified** for current traces and finding status.
- **committed-artifact** for `lat.md/` docs and root docs.
- **historical** for prior-audit leads.
- **runtime-probed**: none (no dispatcher probe, test, check chain, script or live provider).

## Re-status of prior findings

- **F15-02 — STILL OPEN:** `diversification.ts:641-674` clears livestock/apiary records without settlement.
- **F15-01 — FIXED (re-verified):** `labor-system.ts:701` calls `advanceSpeciesChoresNight`.
- **F15-03 — FIXED (re-verified):** tick-filtered active-event alerts with `expiresAtTick`.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, invariants and switch-cost profitability **not runtime-probed**.
- No tests/check chain/live provider (per prompt guardrails).

## Caveat

Source snapshot at `b170effb`. Other agents may edit source in parallel. A source-only audit cannot assert dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/systems.ts#createStandardSystems`, `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`; changed files `src/farmbench/engine/systems.ts`, `src/farmbench/engine/scheduler/carry-over.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/observe.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
