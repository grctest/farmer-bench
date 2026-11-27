# Stage 1 — Tool exposure

## Question

Is the observe tool registered, routed by the dispatcher, and callable from a fixed-seed run so an agent can read the merged alerts before acting?

## Intended contract (docs)

`lat.md/tools.md#Agent tools` states that tools are the sole mutation path and that the registry declares what exists while the dispatcher decides what is allowed now and observations decide what the agent sees. `lat.md/tool-domains.md#Registry groups` names `src/farmbench/tools/registry/observe.ts#observeToolEntries` as the common observe group. `lat.md/tool-catalog.md#Observation and memory` says `observeToolEntries` exposes farm and document reads. `lat.md/simulation.md#Phase clock` fixes four phases with per-phase tool gating.

## What works

- `src/farmbench/tools/registry.ts#listTools:452` returns 419 tools; `get_observation` and `get_zone_alerts` are registered with `domain: 'observe'`, `phase: '*'`, sourced from `src/farmbench/tools/registry/observe.ts#observeToolEntries:247` and `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`.
- `src/farmbench/tools/registry.ts#availableToolsForState:474` includes both in the morning tool set (probe: `morningVisibleObserve: ["get_observation","get_zone_alerts"]`).
- `src/farmbench/runner/dispatcher.ts#invokeTool:803` is live: probe `invokeTool(session0,'get_observation',{})` returned `ok:true`, `code:"OK"`, with observation keys including `alerts`, `notices`, `workOrders`, `cashFlow`, `deadlines`, and `activity`.
- The observation is built by the live `src/farmbench/engine/observe.ts#buildObservation:667` and cached by `src/farmbench/engine/observe.ts#cachedObservation:89`. `buildBriefing:1375` forwards to the same builder, so briefing and tool views cannot diverge.

## What is broken or missing for an AI agent

- There is no dedicated `get_alerts` tool. An agent must call the broad `get_observation` (which returns 32 keys in the probe) and pick out `alerts` itself, or use `get_zone_alerts` which only covers zone/pen truth. On a text-only provider, a single broad observation competes with notices, postings, and transcript for the 12k-character window before alerts are even considered (see stage 4).
- Enabling tools named inside alerts are reachable but their generated schemas are extremely broad: `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:376` merges `COMMON_TOOL_ARG_KEYS:251` into every tool, so `get_observation`, `borrow_operating_line`, `activate_work_order`, `repair_machine`, and `respond_to_complaint` all advertise ~250 keys (probe). `lat.md/tool-domains.md#Schema fallbacks` claims per-tool narrowing via `TOOL_ARG_KEYS_BY_NAME:11`, but the merge dilutes it; an agent gets the argument names but no required/optional guidance.

## Fix

1. Add a narrow read-only `get_alerts { severity?, limit? }` tool to `observeToolEntries` that returns only `Observation.alerts` with severity preserved, so an agent can poll alerts without paying for the whole observation.
2. In `input-schema-fallbacks.ts#fallbackArgKeysFor`, stop merging the entire `COMMON_TOOL_ARG_KEYS` set for tools that have an explicit `TOOL_ARG_KEYS_BY_NAME` entry; keep `required` markers for the identity arguments (`machineId`, `operatorId`, `amountCents`, `complaintId`) named by alert messages.

## Evidence citations

`src/farmbench/tools/registry.ts#listTools:452`, `#availableToolsForState:474`; `src/farmbench/tools/registry/observe.ts#observeToolEntries:247`; `src/farmbench/runner/dispatcher.ts#invokeTool:803`; `src/farmbench/engine/observe.ts#buildObservation:667`, `#cachedObservation:89`, `#buildBriefing:1375`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:11`, `#COMMON_TOOL_ARG_KEYS:251`, `#fallbackArgKeysFor:376`; `--seed 1` probe fields `toolCount`, `morningVisibleObserve`, `getObservation`, `registry`, `schemas`.
