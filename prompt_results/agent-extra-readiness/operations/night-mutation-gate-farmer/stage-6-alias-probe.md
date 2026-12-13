# Stage 6 - Alias probe

Can a mutation slip through under an aliased tool name or argument variant?

## What works

- **Tool-name aliases resolve to the same tool object.** `findTool` maps through `CONSULTATION_TOOL_ALIASES` and then `ENV_ALIAS_TOOLS` (`src/farmbench/tools/registry.ts:902-907`). `ENV_ALIAS_TOOLS` is built as `{...tool, name: alias}` (`:865-875`), so `phase`, `readOnly` and the handler are inherited; `isReadOnlyTool` sees the same explicit flag, and every published alias either keeps the `get_` prefix or maps to a non-`get_` tool (`src/farmbench/tools/input-schema-fallbacks.ts:16-24`). There is no alias from a mutating tool to a `get_*` name.
- **Argument aliases cannot change the gate decision.** The Night gate is name-based (`src/farmbench/runner/dispatcher.ts:1164-1184`); `normalizeToolArgKeys` runs later (`:1283-1284`), and even a camelCase `dryRun` is ultimately validated against `tool.acceptsDryRun` (`src/farmbench/runner/tool-validation.ts:292-303`) - it cannot turn a mutation into a read.
- **No mutating `get_*` tool is misclassified today.** `isReadOnlyTool` trusts the `get_` prefix unless `readOnly: false` (`src/farmbench/tools/registry-types.ts:121-133`). A static scan of every `get_*` registry chunk found no tool returning a changed state, and the one paid `get_` read, `get_advice`, declares `readOnly: false` precisely because it charges cash/owner time (`src/farmbench/tools/registry/info-advice.ts:238-244`). A second scan found no `readOnly: true` tool that returns a new state object.

## What is broken or missing

- **`FB-02-04` (Low): alias-only tool names are published but unreachable through the dispatcher.** `exportToolSchemas` includes `ENV_ALIAS_TOOLS` and consultation aliases (`src/farmbench/tools/registry.ts:1052-1067`), yet `availableTools(session)` is built only from `TOOL_REGISTRY` (`:955-984`), so `providerToolsForSession` filters aliases out (`src/farmbench/providers/prompt.ts:1062-1082`) and `invokeToolCore` rejects an alias call at the availability check (`src/farmbench/runner/dispatcher.ts:1219-1248`). The alias mapping therefore has no live session caller - it is a published surface with no reachable effect. (It also means no alias can bypass the gate, which is why this is Low.)

## How to fix

- Either register alias entries in the phase index / available set so the published aliases are callable, or drop them from `exportToolSchemas` and document them as direct-engine-only. Keep the `readOnly: false` discipline: any future paid `get_*` tool must declare it, and a registry-construction assertion could enforce that every `get_*` tool whose handler returns a changed state has `readOnly: false`.

## Evidence

- `src/farmbench/tools/registry.ts:865-907,955-984,1052-1067`; `src/farmbench/tools/registry-types.ts:121-133`; `src/farmbench/tools/registry/info-advice.ts:238-244`; `src/farmbench/runner/dispatcher.ts:1164-1184,1219-1248,1283-1284`; `src/farmbench/runner/tool-validation.ts:292-303`; `src/farmbench/providers/prompt.ts:1062-1082`.
- `lat.md/tool-domains.md#Dry run`; `lat.md/simulation.md#Phase clock`.
- Runtime: not re-probed.
