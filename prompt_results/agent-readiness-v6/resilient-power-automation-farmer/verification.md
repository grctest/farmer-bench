# Verification — resilient-power and automation farmer (re-run 2026-11-29)

**Metadata:** HEAD `b170effb`; prior snapshot `b22a8a34`; `infrastructure-assets.ts` grew 252 lines in between. No source, test, config, catalog, `lat.md/`, prompt or reference artifact was modified.

## Documents read (committed-artifact)
`lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `land-water.md`, `scheduler.md`, `machinery-labor.md`, `finance.md`, `finance-night.md`, `scoring.md`, root `README.md`, `CHANGELOG.md`.

## Source modules inspected (source-verified)
- `tools/registry.ts#TOOL_REGISTRY:579`, `#availableToolsForState:715`, `#providerVisibleTools:741`, `#exportToolSchemas:807`; `tools/input-schema-fallbacks.ts:232,909`; `runner/tool-validation.ts:43`; `tools/registry-types.ts:357`; `runner/dispatcher.ts:901`.
- `tools/registry/operations.ts#get_power_status:1001`, switch disclosure `:1026-1037`; `engine/power-system.ts#generatorUsable:124`, `#powerAvailable:155`, `#reportGridOutage:167`, `#advancePowerNight:232`.
- `tools/registry/infrastructure.ts#inspect_infrastructure_asset:190`, `#repair_infrastructure_asset:230`; `engine/automation-assets.ts#buyAutomationAsset:142` (id `:172`, duplicate guard `:154-161`), `#serviceAutomationAsset:444`.
- `engine/automation.ts#runNightAutomations:376`; `engine/automation-effects.ts#applyAutomationEffect:507`; `engine/scheduler/index.ts#runScheduler`; `tools/registry/scheduler.ts#get_work_order_resume:1063`, `#set_resume_conditions:1137`, `#resume_work_order:1199`.
- `engine/scheduler/carry-over.ts#resumeConditionsMet:144`, `#autoResumeDecision:502`, `#applyResumeCancel:600`.
- `tools/registry/field-work.ts`, `tools/registry/housing.ts#invokeMoveHerd`; `engine/infrastructure-assets.ts#failedStorageSpoilageFactor:948`, `#failedInfrastructureKinds:972`, `#assertInfrastructureState:1543`.
- `engine/market-system.ts#createMarketSystem`; `engine/drying.ts#grainNightShrinkLoss:374`; `engine/observe.ts#buildObservation:2702`.
- `engine/scoring.ts#automationCapitalCents:220`, `#sensorCapitalCents:233`, `#assembleNav:654`, `#scoreFarmRun:968`; `engine/ledger.ts#postLedgerEntry:141`; `engine/state/invariants.ts#assertStateInvariants:115`.

## Method
Direct reads and whole-tree caller searches along registration → schema → dispatcher → handler → engine → Night → observation → ledger/NAV → invariants. Prior findings re-checked in current owners; observability fix re-confirmed by locating live code, not prior text.

## Evidence classes
**source-verified** for all traces/statuses; **committed-artifact** for docs/baseline; **historical** for prior leads; **runtime-probed** none.

## Re-status of prior findings
M-39-1 still open (observability half fixed); M-39-3 still open (latent); L-39-2 still open; E-39-1 not verifiable.

## Unresolved checks / blockers
No fixed-seed 365-day dispatcher run; terminal state, invariants and persona profitability not runtime-probed. No test/check/script/provider execution.

## Caveat
Source snapshot at `b170effb`. Persona params: seed `--seed 1` (not executed), `standard`, default opening, 365 days (1,460 ticks). A source-only audit cannot assert dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`, `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`; changed files `src/farmbench/engine/power-system.ts`, `src/farmbench/engine/automation-assets.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/infrastructure-assets.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
