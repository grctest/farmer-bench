# Stage 1 — Orientation

## Question

Before each Night, does the agent see automation profiles, installed-asset condition/service state, and power status?

## Intended contract (docs)

`lat.md/scheduler.md#Capital automation` (lines 57–61) says `AUTOMATION_ASSET_PROFILES` publishes capital, maintenance, power and residual-labour bands, and that the `buy_automation`, `service_automation` and `get_automation_status` tools expose the layer. `lat.md/land-water.md#Farm utilities` (lines 51–56) says `powerAvailable` treats grid or an automatic-transfer generator as available and that `report_grid_outage` / `get_power_status` expose the power seam. `lat.md/tools.md#Observations` describes a compact per-round view; `lat.md/simulation.md#Phase clock` says Night has zero agent rounds, so the evening prompt must pre-commit.

## What works

- The public tool surface exists and is callable with real schemas. `--seed 1` P1 probe found exactly seven automation/power tools: `set_automation`, `refuel_generator`, `buy_automation`, `service_automation`, `get_automation_status`, `report_grid_outage`, `get_power_status`. Fallback schemas expose the handler args (`assetKind`, `assetId`, `days`) via `src/farmbench/tools/input-schema-fallbacks.json`, matching `lat.md/tool-domains.md#Schema fallbacks`.
- `get_automation_status` (`src/farmbench/tools/registry/operations.ts#get_automation_status:669-683`, phase `*`) returns the full nine-kind profile table and the installed-asset list including `conditionPct`.
- `get_power_status` (`operations.ts:715-729`, phase `*`) returns the raw `power` seam and a derived `available` boolean. With no power seam at opening, P1 observed `{power:null, available:true}` — the documented legacy "treated as supplied" default from `src/farmbench/engine/power-system.ts#powerAvailable:52-57`.

## What is broken or missing for an AI agent

- **No automation view in the observation.** P1's 36 `buildObservation` keys contain no asset list, condition, service state, or rule list; `observationMentionsAutomation:false`. Night is non-interactive, so an agent that does not proactively call `get_automation_status` cannot watch condition or know an asset is about to wear out.
- **`get_automation_status` has no service due signal.** Its data keys are only `{assets, profiles}` (P1), with no `serviceDueDay`, no `wornOut` flag, and no `enablingTool`. Condition is a bare number the agent must interpret itself.
- **No proactive alert.** A repo search finds no automation condition check in `src/farmbench/engine/observe.ts`; the only automation-derived notices are the `AUTOMATION_EXECUTED` ones produced at Night and capped by `MAX_OBSERVED_NOTICES` (P5 observed 56 of 730 execution notices in the final view).

## Fix

1. Add an `automation` slice to `src/farmbench/engine/observe.ts#buildObservation` carrying `assets:[{id,kind,conditionPct,serviceCostCents,wornOut,serviceDueDay}]` and `rules:[...]`, so a text-only agent sees condition before evening pre-commitment.
2. Extend `src/farmbench/tools/registry/operations.ts#get_automation_status` data with `serviceDueDay`, `annualMaintenanceCents`, and `enablingTool:'service_automation'` when `conditionPct <= 10`.
3. Emit a bounded high-severity `AUTOMATION_SERVICE_DUE` notice from the Night pass when an asset reaches a low-condition threshold, feeding `buildObservation` alerts.

## Evidence citations

`--seed 1` P1 fields `observationKeys`, `observationMentionsAutomation`, `automationStatusKeys`, `powerData`, `automationPowerToolNames`; `src/farmbench/tools/registry/operations.ts:669-729`; `src/farmbench/engine/power-system.ts#powerAvailable:52-57`; `src/farmbench/engine/observe.ts#buildObservation`; `lat.md/scheduler.md#Capital automation`, `lat.md/land-water.md#Farm utilities`.
