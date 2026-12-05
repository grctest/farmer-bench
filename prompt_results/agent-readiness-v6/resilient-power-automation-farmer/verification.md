# Verification - resilient-power and automation farmer

## What was done

- Read the full prompt and the existing top-level `lat.md/*.md` design docs
  (`land-water`, `scheduler`, `machinery-labor`, `finance`, `finance-night`,
  `scoring`, `tool-catalog`, `tool-plumbing`, `tools`, and others as needed).
- Traced `TOOL_REGISTRY` -> schema export -> availability -> validation -> dispatch ->
  handler -> engine -> Night/scheduler -> observation -> ledger/NAV -> invariants.
- Grep-verified every symbol named in prompt §4 (below).
- No tests, lint, check chain, script, provider or runtime probe was run. Runtime is
  **not re-probed**; no seed/ruleset/opening scenario/horizon was executed.

## Symbol existence check (prompt §4)

| Symbol | Found at | Export |
| --- | --- | --- |
| `registry.ts#TOOL_REGISTRY` | `tools/registry.ts:584` | exported |
| `registry.ts#providerVisibleTools` | `tools/registry.ts:771` | exported |
| `registry.ts#availableToolsForState` | `tools/registry.ts:745` | exported |
| `registry.ts#exportToolSchemas` | `tools/registry.ts:837` | exported |
| `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | `tools/input-schema-fallbacks.ts:280` | exported |
| `input-schema-fallbacks.ts#fallbackArgKeysFor` | `tools/input-schema-fallbacks.ts:966` | exported |
| `tool-validation.ts#validateToolArgs` | `runner/tool-validation.ts:106` | exported |
| `registry-types.ts#normalizeToolArgKeys` | `tools/registry-types.ts:358` | exported |
| `dispatcher.ts#invokeTool` | `runner/dispatcher.ts:967` | exported |
| `operations.ts#operationsToolEntries` | `tools/registry/operations.ts:78` | exported |
| `power-system.ts#reportGridOutage` | `engine/power-system.ts:227` | exported |
| `power-system.ts#powerAvailable` | `engine/power-system.ts:215` | exported |
| `power-system.ts#advancePowerNight` | `engine/power-system.ts:342` | exported; live caller `engine/automation.ts:807` |
| `infrastructure.ts#infrastructureToolEntries` | `tools/registry/infrastructure.ts:108` | exported |
| `automation-assets.ts#buyAutomationAsset` | `engine/automation-assets.ts:142` | exported |
| `automation-assets.ts#serviceAutomationAsset` | `engine/automation-assets.ts:458` | exported |
| `automation.ts#runNightAutomations` | `engine/automation.ts:499` | exported; live caller `engine/scheduler/index.ts:2041` |
| `automation-effects.ts#applyAutomationEffect` | `engine/automation-effects.ts:567` | exported; live caller `engine/automation.ts:201` |
| `scheduler/index.ts#runScheduler` | `engine/scheduler/index.ts:678` | exported |
| `scheduler.ts#schedulerToolEntries` | `tools/registry/scheduler.ts:184` | exported |
| `carry-over.ts#autoResumeDecision` | `engine/scheduler/carry-over.ts:640` | exported; live callers in `scheduler/index.ts` and `scheduler.ts` |
| `carry-over.ts#resumeConditionsMet` | `engine/scheduler/carry-over.ts:228` | exported |
| `carry-over.ts#applyResumeCancel` | `engine/scheduler/carry-over.ts:759` | exported |
| `field-work.ts#fieldWorkToolEntries` | `tools/registry/field-work.ts:265` | exported |
| `housing.ts#invokeMoveHerd` | `tools/registry/housing.ts:295` | module-local, dispatched at `:785` |
| `infrastructure-assets.ts#failedInfrastructureKinds` | `engine/infrastructure-assets.ts:1203` | exported |
| `infrastructure-assets.ts#failedStorageSpoilageFactor` | `engine/infrastructure-assets.ts:1172` | exported |
| `market-system.ts#createMarketSystem` | `engine/market-system.ts:303` | exported |
| `drying.ts#grainNightShrinkLoss` | `engine/drying.ts:388` | exported |
| `observe.ts#buildObservation` | `engine/observe.ts:2965` | exported |
| `scoring.ts#automationCapitalCents` | `engine/scoring.ts:221` | module-local |
| `scoring.ts#sensorCapitalCents` | `engine/scoring.ts:234` | module-local |
| `scoring.ts#assembleNav` | `engine/scoring.ts:679` | module-local, called from `computeNav` at `:778` |
| `scoring.ts#scoreFarmRun` | `engine/scoring.ts:1033` | exported |
| `ledger.ts#postLedgerEntry` | `engine/ledger.ts:147` | exported |
| `invariants.ts#assertStateInvariants` | `engine/state/invariants.ts:118` | exported |
| `infrastructure-assets.ts#assertInfrastructureState` | `engine/infrastructure-assets.ts:2949` | exported; called at `invariants.ts:203` |

No named symbol from prompt §4 is missing. Two are module-local rather than
exported (`automationCapitalCents`, `sensorCapitalCents`, `assembleNav`,
`invokeMoveHerd`), which is a visibility note, not a missing symbol.

## What this audit can establish

- Source-verified defects: PA39-H1, PA39-M1, PA39-M2, PA39-L1..L3.
- Source-verified working seams: outage bounds, generator usability/load coverage,
  nightly fuel burn and ledger cost, automation rule execution with real effects,
  resume/cancel with priced sunk cost, residual NAV, failed-asset gates.
- It cannot establish that a 365-day uptime season succeeds or is profitable. That
  needs a fixed-seed run with recorded seed, ruleset, opening scenario and horizon.

## Confidence and limits

- High confidence in the call graph and symbol existence (current source).
- Medium confidence in economic conclusions: arithmetic from published constants,
  not a run.
- The implementation map named by the prompt is partially absent (PA39-L3).
