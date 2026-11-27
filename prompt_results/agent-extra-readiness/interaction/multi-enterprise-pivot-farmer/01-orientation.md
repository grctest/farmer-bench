# Stage 1 — Orientation

## Question

Before the pivot, can an agent observe the active domains, the capability map, and the current whole-farm plan through the public surface?

## Intended contract (docs)

`lat.md/state-model.md#Active domains` (lines 31–35) says optional enterprises activate from state presence via `hasDomain`, `activeDomains` and `domainCapabilityMap`, with `assertDomainCapabilities` failing when a dependent system runs without its domain. `lat.md/tools.md#Observations` (lines 19–24) says `buildObservation` projects farm truth into one compact view. `lat.md/runner-scripts.md#Whole-farm planning and budgeting` (lines 55–59) names `record_farm_plan`, `get_farm_plan_variance` and `get_farm_plan_status` as the plan surface and explicitly says `farmPlanAlerts` reports an unfiled year "through the status tool rather than adding recurring prompt noise."

## What works

- `invokeTool(session, 'get_observation', {})` returned `ok: true` at opening. The observation's `domains` key is `activeDomains(state)` (`src/farmbench/engine/observe.ts#buildObservation:1223`), a live call, and the seed-1 probe showed `[farm, livestock, machinery, storage]` both through the tool and by calling `buildObservation` directly.
- All seven required tools are registered and provider-visible: `buy_livestock`, `manage_bees`, `buy_machine`, `buy_land`, `record_farm_plan`, `get_farm_plan_status`, `get_farm_plan_variance` (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools:496`).
- Pivot tools accept the interactive phases `morning`, `afternoon`, `evening` via `#availableToolsForState:474`; none declares a `prerequisite`, so an opening-state farm can call all four. Fallback schemas expose the handler arguments (`species`, `head`, `action`, `equipmentId`, `parcelId`, plus `amend`/`acreageByEnterprise` for the plan tool) through `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:376`.
- Opportunity ordering is live: `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities:526` re-sorts by relevance, and the probe showed `bees` move to the front of the observation slice once a colony exists.

## What is broken or missing for an AI agent

- **No capability map in the observation.** `domainCapabilityMap` has exactly one agent-visible use: the misconfiguration alert loop at `src/farmbench/engine/observe.ts:1987-1995`. There is no `capabilities` field. Probe `observationHasCapabilityMap: false`.
- **No current plan in the observation.** `observationKeys` (32 keys) contains no plan field; `observationHasFarmPlan: false`. The only way to learn whether a plan exists is an explicit `get_farm_plan_status` call.
- **Text-prompt discoverability gap.** `buildDayPrompt` composes the `Available tools:` line with `src/farmbench/providers/prompt.ts#visibleToolNames:165-177`, capped at `MAX_PROMPT_TOOL_NAMES = 200` (line 144). Seed-1 prompt probe: `manage_bees` is **absent before the pivot** (registry index 245, and no opportunity promotes it while `apiary.length === 0`), `get_farm_plan_status` (302) and `get_farm_plan_variance` (301) are absent both before and after. `buy_land` (92), `buy_machine` (135), `buy_livestock` (232, promoted by a lever) and `record_farm_plan` (300, promoted by a lever) are present.
- **`domainCapabilityMap` present/enabled semantics are inconsistent at opening.** Probe: apiary reports `enabled:false, present:true` while `state.apiary.length === 0`, with note `no apiary state (legacy)` — because `present` is `Array.isArray(state.apiary)` (`active-domains.ts:64`), not non-emptiness.

## Fix

1. Add `manage_bees`, `get_farm_plan_status` and `get_farm_plan_variance` to `EXPANSION_TOOL_NAMES` in `src/farmbench/providers/prompt.ts:147-163` so the text tool list is sufficient to start and verify a pivot.
2. Add compact `capabilities: domainCapabilityMap(state)` and `farmPlan: { currentPlanId, filedDay, revision, supersedes }` views to `src/farmbench/engine/observe.ts#buildObservation` (near line 1223), keeping `farmPlanAlerts` in the status tool as documented.
3. Define capability `present` as "non-empty configured state" in `src/farmbench/engine/active-domains.ts#domainCapabilityMap:49-107` so the `enabled`/`note`/`present` triple agrees and the observe alert at line 1987 becomes meaningful.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:1223`, `#MAX_OBSERVED_OPPORTUNITIES:45`, `observe.ts:1987-1995`; `src/farmbench/tools/registry.ts#providerVisibleTools:496`, `#availableToolsForState:474`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:376`; `src/farmbench/providers/prompt.ts#MAX_PROMPT_TOOL_NAMES:144`, `#EXPANSION_TOOL_NAMES:147`, `#visibleToolNames:165-177`; `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities:526`; probe fields `orientation.observationKeys`, `observationHasCapabilityMap`, `observationHasFarmPlan`, `prompt-probe.toolNamesInText`, `tool-order-probe.index`.
