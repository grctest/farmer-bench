# Stage 1 — Registry declaration

**Question:** does `TOOL_REGISTRY` declare the information tools for all phases?

## What works

- `src/farmbench/tools/registry/observe.ts#observeToolEntries` declares `get_info_network` with `phase: '*'`, domain `observe`, no `available`/`prerequisite`/`placeholder` flags. `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` declares `scout_field_visit` similarly (`phase: '*'`). Live chain: entry → `TOOL_REGISTRY` → `toolsForPhase('*')` → `availableToolsForState`. **[source-verified]**
- `lat.md/tool-domains.md#Registry groups` documents that domain entry arrays are spread into one ordered registry. **[source-verified]**

## What is broken / missing

- No residual defect in declaration. **[source-verified]**

## How to fix

- None at this stage.
