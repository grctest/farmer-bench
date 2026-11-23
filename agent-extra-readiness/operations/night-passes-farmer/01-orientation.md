# Stage 1 — Orientation

## Question

Before Night, does the agent see the registered standing rules and their kinds, and the tools that can create/resolve them?

## Intended contract (docs)

`lat.md/scheduler.md#Standing night automations` (lines 43–49) says Night has no agent rounds, and that the Evening prompt names `manage_water_ops`, `set_automation`, and standing drying/manure rules for the agent to commit before `end_phase`. `lat.md/tools.md#Tool registry` and `#Observations` (lines 7–24) say the registry filters tools by phase and the observation projects work orders, notices, alerts, and enabling tools. `lat.md/tool-domains.md#Schema fallbacks` (lines 31–35) says fallback schemas expose the handler argument surface for high-traffic tools including automation.

## What works

- The Evening prompt really names the Night-resolution tools: `src/farmbench/providers/prompt.ts:282` states Night is passive and that `manage_water_ops` frost arms, `set_automation` timers, and standing drying/manure rules resolve on the Night tick.
- `set_automation`, `buy_automation`, `service_automation`, `get_automation_status`, and `manage_water_ops` are all present in the 427-tool registry (`--seed 1` P1 probe: `automationTools` list). `set_automation.phase = 'M/A/E'`, matching the pre-Night commit contract.
- Fallback schemas expose the real arguments: `--seed 1` P1/P2 probes confirm `set_automation` advertises `ruleType`, `ruleId`, `fieldId`, `herdId`, `triggerPct`, `amount`, `cancel`, `enabled`; `buy_automation` advertises `assetKind`/`linkedId`; `get_automation_status` is callable. `src/farmbench/tools/input-schema-fallbacks.json` entries are live via `src/farmbench/tools/registry.ts`.
- `get_automation_status` (`src/farmbench/tools/registry/operations.ts#get_automation_status:666-684`) publishes the full `AUTOMATION_ASSET_PROFILES` including each asset's `ruleKind`, so an agent that reads it can learn the intended rule-kind → asset mapping.

## What is broken or missing for an AI agent

- **No standing-rule view in the observation.** `src/farmbench/engine/observe.ts#buildObservation` has no `automation` or `rules` key (`--seed 1` P1 probe: `observationMentionsStandingRules: false`, `observationMentionsRuleKinds: []`; the 36 keys include `workOrders`, `notices`, `alerts` but no rules).
- **`get_automation_status` reports assets, not rules.** Probe data keys are exactly `["assets","profiles"]`; `state.automation.rules` is never returned by any read tool. An agent that inherits a run, or loses its own notes, cannot enumerate its own standing rules or cancel them by discovered id — it must remember `AUTO-<kind>` ids it chose earlier.
- **The advertised asset map contains an invalid rule kind** (`robotic_milker.ruleKind = 'set_milking'`), so the one read surface that does describe kinds is itself internally inconsistent with the enum (see [02-rule-kinds.md](02-rule-kinds.md)).

## Fix

1. Add `automation: { rules: state.automation?.rules ?? [] }` to `src/farmbench/engine/observe.ts#buildObservation` so a text-only agent sees each rule's `id`, `kind`, `enabled`, `fieldId`/`herdId`, and trigger.
2. Add `rules: state.automation?.rules ?? []` to the `data` of `src/farmbench/tools/registry/operations.ts#get_automation_status` (line 678), keeping assets/profiles as-is.
3. Keep the Evening prompt line at `providers/prompt.ts:282`; point it at `get_automation_status`/the new observation field as the way to review committed rules.

## Evidence citations

`--seed 1` P1 fields `observationKeys`, `observationMentionsStandingRules`, `automationStatusDataKeys`, `automationTools`, `setAutomationPhase`; `src/farmbench/engine/observe.ts#buildObservation:667`; `src/farmbench/tools/registry/operations.ts#set_automation:285`, `#get_automation_status:669`; `src/farmbench/providers/prompt.ts:282`; `lat.md/scheduler.md#Standing night automations:43-49`.
