# Stage 1 — Tool exposure

## Question

Is the observe tool registered, routed by the dispatcher, and callable from a fixed `--seed 1` run through the public tool surface?

## Intended contract (docs)

`lat.md/tools.md#Tool registry` says one immutable catalog declares every tool and `findTool` resolves by name; `lat.md/tools.md#Dispatcher sessions` says `invokeTool` enforces round budgets, phase gates and validation; `lat.md/tools.md#Observations` promises a compact agent view rebuilt each provider round. `lat.md/tool-catalog.md#Observation and memory` names `src/farmbench/tools/registry/observe.ts#observeToolEntries` as the observation-tool group, and `lat.md/tool-domains.md#Schema fallbacks` says generated schemas expose handler arguments through `input-schema-fallbacks.ts`.

## What works

- `get_observation` is registered at order 0 of `observeToolEntries` with `phase: '*'` and a handler that calls `buildObservation` and appends seeded rumours (`src/farmbench/tools/registry/observe.ts:247-274`).
- `findTool('get_observation')` returns the entry; `availableToolsForState(seed1State,'morning')` includes it among 406 morning tools; `invokeTool(session,'get_observation',{})` returns `ok:true`, `code:OK`, 32 data keys (`--seed 1` probe1).
- The corrected full-year probe served **1460/1460** successful observations with zero failed calls across 1460 distinct phase coordinates (probe4b).
- `get_observation` is treated as a read-only tool by `isReadOnlyTool` via the `get_` name prefix (`src/farmbench/tools/registry-types.ts:103-105`), so the dispatcher does apply observability projection and transcript context to it (`src/farmbench/runner/dispatcher.ts#invokeToolInternal:852-853`).

## What is broken or missing for an AI agent

- **The provider-facing schema is polluted with mutation arguments.** `get_observation` has no hand-written `inputSchema`, so `src/farmbench/tools/registry.ts#buildFallbackSchema:238-243` builds one from `fallbackArgKeysFor`, which unconditionally merges `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:376-383`, `#COMMON_TOOL_ARG_KEYS:251`). Probe: `get_observation` schema has **334** optional properties (`additionalProperties:false`) — `mm`, `headCount`, `priceCentsPerBu`, `insuredAcres`, `appealDay`, … — none of which the observe handler reads. A native tool caller is offered a misleading 334-key argument surface for a no-argument read.
- **`get_observation` is the only read tool blocked during reflection.** `src/farmbench/runner/dispatcher.ts#availableToolsForSession:482-497` filters out exactly `get_observation` while allowing all other `get_*` tools, memory tools, `reflect` and `end_day`. Probe5: at `0:2:morning` in reflection, `get_observation` and `end_phase` both return `PHASE_NOT_ALLOWED` while the header still advertises a morning round. The agent cannot re-read its ground-truth view while deciding whether to reflect.
- The tool's `ToolDefinition.readOnly` flag is undefined (probe1 `toolReadonly:null`), so observability/readonly handling rests entirely on the `get_` name convention rather than the declared flag.

## Fix

1. Give `get_observation` an explicit empty closed schema (`inputSchema: { type:'object', additionalProperties:false, properties:{} }`) in `src/farmbench/tools/registry/observe.ts#observeToolEntries`, or exempt no-argument read tools from `fallbackArgKeysFor`'s `COMMON_TOOL_ARG_KEYS` merge in `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
2. Set `readOnly: true` on the `get_observation` entry so the contract does not depend on a name prefix.
3. In `src/farmbench/runner/dispatcher.ts#availableToolsForSession`, remove the `if (tool.name === 'get_observation') return false;` exclusion (line 494) so the observation remains readable in reflection like every other read tool, and update `lat.md/agent-readiness.md#Agent readiness audits` which already claims read-only tools in reflection are supported.

## Evidence citations

`src/farmbench/tools/registry/observe.ts#observeToolEntries:247-274`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:376-383`, `#COMMON_TOOL_ARG_KEYS:251`; `src/farmbench/tools/registry.ts:238-243`; `src/farmbench/tools/registry-types.ts#isReadOnlyTool:103-105`; `src/farmbench/runner/dispatcher.ts#availableToolsForSession:482-497`; seed-1 probe fields `toolRegistered`, `toolPhase`, `toolAvailableMorning`, `schemaProps`, `invokeOk`, `observationsOk`, `obsCode:PHASE_NOT_ALLOWED`.
