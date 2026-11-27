# Stage 1 — Tool exposure

## Question

Is the observe tool registered, routed by the dispatcher, and callable from a fixed `--seed 1` run?

## Intended contract (docs)

`lat.md/tools.md#Tool registry` (lines 7–11) says one immutable `TOOL_REGISTRY` declares every tool and `findTool` resolves by name. `lat.md/tools.md#Observations` (lines 19–25) names `buildObservation` as the single projection of the agent-visible view. `lat.md/tool-catalog.md#Observation and memory` (lines 7–11) places `get_observation` in `observeToolEntries`. `lat.md/tool-domains.md#Registry groups` (line 11) lists `toolsForPhase` / `availableToolsForState` as the phase/state filters.

## What works

- `--seed 1` probe (`orient.ts`) confirmed `findTool('get_observation')` is truthy, `availableToolsForState(state,'morning')` contains `get_observation`, and `invokeTool(session,'get_observation',{})` returned `ok: true` with a 32-key observation carrying `deadlines` and `cashFlow`.
- The `createRun({seed:'1'})` → `createSession` → `invokeTool` path is the live production path used by `runner/dispatcher-scripted.ts#runDispatcherNoopYears` (lines 48–96); the probe mirrors it exactly.
- `get_upcoming_obligations` and `project_cash_flow` are likewise registered (`registry/finance.ts:825`, `:879`) and callable (`ok:true`). `exportToolSchemas()` exposes 419 schemas including these.

## What is broken or missing for an AI agent

- The observation is the only always-on deadline surface, but it is not the only named-deadline producer: `get_upcoming_obligations` also returns a `deadlines` field from a **different** helper (`registry/finance.ts#upcomingNamedDeadlines:101-133`). The two surfaces disagree (see [Stage 4](04-named-deadlines.md) and F1 in [findings-and-fixes.md](findings-and-fixes.md)).
- `get_observation` has no hand-written schema; its provider-facing schema is the generic `COMMON_TOOL_ARG_KEYS` bag (`input-schema-fallbacks.ts#fallbackArgKeysFor:240`, `#toolArgSchema:253`). This is expected per `lat.md/tool-domains.md#Schema fallbacks`, but it means the agent gets no typed deadline filter on the read.

## Fix

No fix needed for exposure itself. The exposure is real and reachable; the defects are in *what* is exposed downstream (Stages 2–8).

## Evidence citations

`--seed 1` probe fields `registry.get_observation_registered: true`, `get_observation_in_morning: true`, `observation.invoke_ok: true`, `key_count: 32`, `has_deadlines: true`; `src/farmbench/tools/registry/observe.ts#observeToolEntries:247-274`; `src/farmbench/tools/registry.ts#findTool:447`, `#availableToolsForState:474`; `lat.md/tools.md#Observations:19-25`.
