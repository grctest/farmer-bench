# 01 — Registry declaration

## Question

Does `TOOL_REGISTRY` declare the information tools for all phases?

## Contract

- `lat.md/tool-domains.md#Registry groups` — `TOOL_REGISTRY` is the immutable superset built from per-domain `OrderedToolDefinition[]`; every tool is registered once and never duplicated; `listTools` and `toolsForPhase` expose it.
- `lat.md/tools.md#Tool registry` — `TOOL_REGISTRY` is the immutable catalog, `TOOL_BY_NAME` throws on duplicate construction, and the provider view is derived from admission.
- `lat.md/tool-catalog.md#Observation and memory` — `observeToolEntries` owns the observation reads; `info-economy` owns sensors, subscriptions, scouting and forecasts.

## Source trace

| Symbol | Location | Role |
|---|---|---|
| `TOOL_REGISTRY` | `src/farmbench/tools/registry.ts:882` | sorted assembly of all domain entries, wrapped with dry-run/schema checks |
| `observeToolEntries` | `src/farmbench/tools/registry/observe.ts:324` | spread into `orderedTools` at `registry.ts:135` |
| `get_info_network` | `src/farmbench/tools/registry/observe.ts:1625` | order 60, `domain: 'observe'`, `phase: '*'`, no `available` predicate, handler returns `informationNetworkSnapshot(state)` |
| `scout_field_visit` | `src/farmbench/tools/registry/info-economy.ts:709` | order 81, `domain: 'observe'`, `phase: '*'`, no `available` predicate, handler pays cash/owner hours and appends a scouting record |
| `TOOL_BY_NAME` uniqueness check | `src/farmbench/tools/registry.ts:946` (construction) | module load throws on duplicate name |
| `toolsForPhase` | `src/farmbench/tools/registry.ts:1075` | phase lookup via `TOOLS_BY_PHASE` (`registry.ts:1021`), `'*'` in every phase |

Both declarations sit in the default `TOOLS_BY_PHASE` path via `TOOL_REGISTRY`; neither carries `placeholder: true` or `agentSafe: false`.

## Probe evidence (`runtime-probed`, seed 1)

`probes/probe-registry-visibility.seed1.out`:

- `registry.inRegistry`: `get_info_network: true`, `scout_field_visit: true`.
- `registry.inProviderVisible`: both `true`.
- `registry.inExportedSchemas`: both `true`.
- `registry.phasesDeclared`: both `"*"`.
- `registry.duplicateDeclarations`: `[1, 1]` (one entry each).
- `registry.placeholder`: both `false`.

`probes/probe-alias-and-phase.seed1.out`: registry count 526 canonical names; provider-visible 533 (526 + 7 aliases); 0 placeholders.

## What works

- Both target information tools are declared exactly once, in the right domain, with wildcard phase and no state predicate that could hide them.
- No duplicate or placeholder shadowing exists for either tool.

## What is broken or missing

No defect at this stage. The declaration is broader than the provider view only by design (`*` phase + zero placeholders).

## Evidence classes

`source-verified`: registry assembly and declaration sites listed above.
`runtime-probed`: seed-1 registry/provider/schema membership assertions.
`unit-test`: `tests/unit/tools/tool-name-surface.test.ts` (11 passing tests) asserts exported schema names equal provider-visible names and every alias dispatches.

