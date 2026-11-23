# Stage 1 — Registry declaration

## Question

Does `TOOL_REGISTRY` declare `get_info_network` and `scout_field_visit` for all phases, as the registry contract implies?

## Intended contract (docs)

`lat.md/tool-domains.md#Registry groups:9-11` says domain entry arrays are spread into one canonical ordered registry and names `observeToolEntries`, `toolsForPhase`, and `listTools`. `lat.md/tools.md#Tool registry:9-11` states `TOOL_REGISTRY` is built once from per-domain entries and sorted into canonical order. `lat.md/tool-domains.md#Schema fallbacks:35` adds that `isToolAvailableInPhase` applies phase gating to every entry.

## What works

- `TOOL_REGISTRY` is assembled once, sorted by `order`, and uniqueness-asserted (`src/farmbench/tools/registry.ts#TOOL_REGISTRY:360-408`, `#TOOL_BY_NAME:410-418`). The seed-1 probe counted **403** registered tools.
- Both info tools are declared non-placeholder and ungated by state: `findTool('get_info_network')` → `phase:'*'`, `placeholder:null`, `availablePredicate:false`, `prerequisite:null`; `findTool('scout_field_visit')` → identical. Raw declarations: `src/farmbench/tools/registry/observe.ts#get_info_network:1200-1215` and `src/farmbench/tools/registry/info-economy.ts#scout_field_visit:519-528`.
- `listTools()` / `findTool()` / `toolsForPhase()` are live and expose the assembled view (`registry.ts:444-456`).

## What is broken or missing for an AI agent

- **The prompt's declaration citation is wrong.** The audit premise holds that `scout_field_visit` is declared in `observe.ts#observeToolEntries`; it is actually declared in `info-economy.ts#infoEconomyToolEntries` (domain is `observe`, but the module is `info-economy.ts`). `get_info_network` is in `observe.ts`. An agent reading `observe.ts` alone will not find the paid scouting tool.
- **Two scouting tools coexist with different data paths.** `scout_field` (`src/farmbench/tools/registry/field-work.ts#scout_field:438-450`) writes a treatment-bearing field-observation, while `scout_field_visit` writes a treatment-less one (see Stage 8). Both are `phase:'*'`; nothing in discovery distinguishes which one feeds a decision.

## Fix

1. Update the audit/design citation to `src/farmbench/tools/registry/info-economy.ts#scout_field_visit` (or co-locate both info tools in `observe.ts`) so source grounding is unambiguous.
2. Add a registry-level metadata tag (e.g. `infoTool: true` or `decisionRelevant: true`) to the two scouting tools so discovery can prioritize them and the agent can tell them apart.

## Evidence citations

`src/farmbench/tools/registry.ts#TOOL_REGISTRY:360-408`, `#findTool:444`, `#listTools:449`, `#toolsForPhase:454`; `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase:118-126`; `src/farmbench/tools/registry/observe.ts:1200-1215`; `src/farmbench/tools/registry/info-economy.ts:519-528`; `src/farmbench/tools/registry/field-work.ts:438-450`; `--seed 1` probe `probes/out-visibility.json` fields `registryDecl`, `counts.registry`.
