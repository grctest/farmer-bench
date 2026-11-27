# Stage 1 — Tool exposure

## Question

Are the observe/discovery tools registered, routed by the dispatcher and callable from a fixed `--seed 1` run?

## Intended contract (docs)

`lat.md/tools.md#Tool registry` (lines 7–11) says one immutable catalog declares every tool, resolves by name, and filters by phase/state. `lat.md/tools.md#Observations` (lines 19–25) says `buildObservation` is rebuilt per round and that the `opportunities` list comes from the same catalog the `get_profit_levers` tool publishes. `lat.md/tool-catalog.md#Info, compliance, and systems` (line 41) declares `get_profit_levers` as a read-only lever list, and `lat.md/tool-domains.md#Schema fallbacks` (line 35) says fallback schemas expose real handler arguments.

## What works

- `TOOL_REGISTRY` holds 419 tools and `exportToolSchemas()` returns 419 schemas; both `get_observation` and `get_profit_levers` are registered (probe `stage1_exposure`).
- Live wiring: `src/farmbench/tools/registry.ts#TOOL_REGISTRY` spreads `observeToolEntries` (line 111) and `profitLeversToolEntries` (line 183); `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries:13` is the `get_profit_levers` definition.
- `src/farmbench/runner/dispatcher.ts#invokeTool` routes both: the probe's `invokeTool(session,'get_observation',{})` and `invokeTool(session,'get_profit_levers',{})` both returned `ok:true`, `code:'OK'`; the lever call returned 37 levers.
- `availableToolsForState(state,'morning')` includes both tools, and `get_profit_levers`'s `focus` argument is present in its exported schema — the fallback path at `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:240` is live via `src/farmbench/tools/registry.ts:11`. `focus='bees'` correctly filters to 0 levers before an apiary exists and to 1 after establishment.
- A third live caller exists beyond the two docs name: `src/farmbench/providers/prompt.ts#visibleToolNames:171` feeds `visibleProfitOpportunities` tool names into the prompt's priority slice, so rotation also affects what a model can call.

## What is broken or missing for an AI agent

- No tool-exposure defect found. The suspected "observe tool not registered or not callable" failure does not reproduce on seed 1.
- The returned observation's `opportunities` field is the only agent-visible rotation signal; `get_profit_levers` returns the full 37-item list, so the two surfaces disagree on breadth by design (see [stage 4](04-slice-selection.md)).

## Fix

1. None required for exposure. Optionally document in `lat.md/tools.md#Observations` that two read surfaces exist and differ in breadth, so an agent knows to call `get_profit_levers` for the full candidate set.

## Evidence citations

`src/farmbench/tools/registry.ts#TOOL_REGISTRY:66-72,111,183`; `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries:13-43`; `src/farmbench/tools/registry/observe.ts#observeToolEntries:247`; `src/farmbench/runner/dispatcher.ts#invokeTool`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:240`; `src/farmbench/providers/prompt.ts#visibleToolNames:166-176`; probe fields `stage1_exposure.toolCount`, `.get_observation_registered`, `.get_profit_levers_registered`, `.schemas`, `.get_profit_levers_focus_in_schema`, `.availableMorning`, `.obs_call`, `.levers_call`.
