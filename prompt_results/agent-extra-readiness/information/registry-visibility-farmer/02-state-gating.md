# Stage 2 — State gating

Does `availableToolsForState` filter by phase and farm state without hiding callable tools?

## What works

- `availableToolsForState` (`src/farmbench/tools/registry.ts:714-733`) narrows `toolsForPhase(phase)` by `tool.available(state)`, `prerequisite` domain, the `hire_contractor` external-labour rule and `LIVESTOCK_ONLY_TOOLS`. **[source-verified]**
- Neither `get_info_network` nor `scout_field_visit` declares `available`, `prerequisite`, or a livestock-only name, so no state predicate hides them. **[source-verified]**
- Live caller chain: `availableToolsForState` → `dispatcher.availableToolsForSession` (`src/farmbench/runner/dispatcher.ts:491-508`) and `dispatcher.availableTools` (line 1580). **[source-verified]**

## What is broken / missing

- `providerVisibleTools` (`src/farmbench/tools/registry.ts:736-738`) filters only `placeholder === true`; it does not call `availableToolsForState`. A consumer using that helper directly sees tools that are not callable in the current phase/state. **[source-verified]**

## Fix

Document `providerVisibleTools` as "all non-placeholder declarations" and add `providerVisibleToolsForState(state, phase)` for consumers that need the discoverable/callable set.
