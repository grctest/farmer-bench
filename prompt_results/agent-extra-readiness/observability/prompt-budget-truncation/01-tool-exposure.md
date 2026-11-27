# Stage 1 — Tool exposure

## Question

Are the observe and enabling tools registered, routed, and callable from a fixed-seed scripted run, and can a text-only agent actually see their names?

## Intended contract (docs)

`lat.md/tools.md#Tool registry` (9–11) declares one immutable `TOOL_REGISTRY` with `findTool`, `availableToolsForState`, `providerVisibleTools` and `exportToolSchemas`; `lat.md/tools.md#Dispatcher sessions` (13–17) says `createSession` binds run/systems/capacity and `invokeTool` enforces budgets and records transcripts. `lat.md/tool-catalog.md#Observation and memory` (7–11) names `observeToolEntries` and `observabilityToolEntries`; `#Work-order tools` in `lat.md/tool-domains.md` (25–29) names `activate_work_order`/`resume_work_order`. `lat.md/providers.md#Prompt module` (37–41) documents the text `Available tools:` line capped at 200 names while native schemas carry the complete surface.

## What works

- On `createRun({seed:'1'})` → `createSession`, `availableTools(session)` returns 406 tools; `get_observation` (index 0), `activate_work_order` (26), `repair_machine` (142) and every deadline enabling tool are registered and phase-available.
- The public tool is genuinely reachable and mutates/returns real data: `invokeTool(session, 'get_observation', {})` → `ok:true`, `code:"OK"`, data present (fixed-seed probe).
- `providerToolsForSession` (`src/farmbench/providers/prompt.ts#providerToolsForSession:470-489`) projects the complete native schema surface; `ScriptedProvider.invoke` receives both `prompt` and `tools`, so native callers see all 406.
- `get_observation` result data passes through `observationWithSessionContext` then `boundToolResultData` on the live path (`src/farmbench/runner/dispatcher.ts#invokeTool:851-853`) — the tool is wired end-to-end, not advisory.

## What is broken or missing for an AI agent

- The text-only surface is lossy: `visibleToolNames` (`prompt.ts#visibleToolNames:166-177`, `MAX_PROMPT_TOOL_NAMES=200` at line 144) emits only 200 of 406 names in `Available tools:`. There is no mechanism tying that cut to the deadline/alert enabling tools of the current observation.
- Enabling tools `refuel` (available index 211), `get_power_status` (232) and `file_labour_compliance` (297) are real, registered tools but are **absent** from the seed-1 text line (probe: all `false`). They are the named enabling tools for generator-refuel, power-outage-end and labour-filing deadlines when those seams exist.
- The registry has no read-only tool that surfaces prompt-window state (`window.trimmedSections`, overflow, discovered budget) to the agent, so trimming is not independently observable from inside the run.

## Fix

1. Seed the `visibleToolNames` priority set from the current observation's `deadlines[].enablingTool`, `alerts[].requires` and `notices[].enablingTool`, not only `EXPANSION_TOOL_NAMES` and profit-lever tools.
2. When native tool schemas are not sent (`toolMode:'session'`), raise or remove the 200-name cap so all phase-available tools are named; add a seed-1 regression test that every deadline enabling tool appears in the text line.
3. Add a read-only `get_prompt_window` observability tool exposing `maxPromptChars`, `estimatedChars`, `overflow` and `trimmedSections` so an agent can detect a degraded window.

## Evidence citations

`src/farmbench/tools/registry.ts#TOOL_REGISTRY`; `src/farmbench/runner/dispatcher.ts#createSession:360`, `#invokeTool:851-853`; `src/farmbench/providers/prompt.ts#providerToolsForSession:470-489`, `#visibleToolNames:166-177`, `MAX_PROMPT_TOOL_NAMES:144`; seed-1 probe fields `availableToolCount:406`, `visibleToolLineCount:200`, `visibleHasActivateWorkOrder:true`, `textLine{refuel:false,get_power_status:false,file_labour_compliance:false}`.
