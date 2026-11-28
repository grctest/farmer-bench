# Verification — resilient-power and automation farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. Prior v6 deliverables dated 2026-11-27. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`
- `lat.md/land-water.md`, `lat.md/scheduler.md`, `lat.md/machinery-labor.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`
- `README.md`, `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` / `#providerVisibleTools` / `#availableToolsForState` / `#exportToolSchemas`
- `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` / `#fallbackArgKeysFor`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `tools/registry-types.ts#normalizeToolArgKeys`, `runner/dispatcher.ts#invokeTool`
- `src/farmbench/tools/registry/operations.ts#operationsToolEntries` / `#get_power_status:996` / `report_grid_outage` / `refuel_generator`
- `src/farmbench/engine/power-system.ts#reportGridOutage:167` / `#powerAvailable:155` / `#generatorUsable:124` / `#generatorInfrastructureFactor:112` / `#advancePowerNight:232` / `#generatorNightFuelLitres:218`
- `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`; `engine/automation-assets.ts#buyAutomationAsset:142` / `#serviceAutomationAsset`
- `src/farmbench/engine/automation.ts#runNightAutomations`; `engine/automation-effects.ts#applyAutomationEffect`; `engine/scheduler/index.ts#runScheduler`; `tools/registry/scheduler.ts#schedulerToolEntries`
- `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` / `#resumeConditionsMet` / `#applyResumeCancel`
- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `tools/registry/housing.ts#invokeMoveHerd`; `engine/infrastructure-assets.ts#failedInfrastructureKinds` / `#failedStorageSpoilageFactor`
- `src/farmbench/engine/market-system.ts#createMarketSystem`; `engine/drying.ts#grainNightShrinkLoss`; `engine/observe.ts#buildObservation`; `engine/observe-alerts.ts:739,1158,1911`
- `src/farmbench/engine/scoring.ts#automationCapitalCents` / `#sensorCapitalCents` / `#assembleNav` / `#scoreFarmRun`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`; `engine/state/invariants.ts#assertStateInvariants`; `engine/infrastructure-assets.ts#assertInfrastructureState`

## Method

Traced schema/availability → dispatcher → handler → engine mutation → Night → observation → ledger/NAV/scoring → invariants by direct source reads and targeted symbol searches. Every prior finding's exact symbol was re-opened; the hidden-prerequisite observability gap was confirmed closed in the status tool.

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs, root `README.md`, `CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence.

## Re-status of prior audit findings

- **M-39-1 — STILL OPEN (partial).** **M-39-3 — STILL OPEN (latent). L-39-2 — STILL OPEN.**
- M-39-1 observability half — FIXED in `get_power_status`.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, invariants and persona profitability are not runtime-probed.
- No `bun test`, check chain, script or live provider was run.

## Caveat

Source snapshot only at commit `b22a8a34`. Persona params recorded in every artifact: seed `--seed 1` (not executed), `standard` rulesetId, default opening, 365-day horizon (1460 ticks). A source-only audit cannot assert dispatcher success or persona profitability.
