# Stage 1 — Tool exposure

**Claim under test:** the observe tool is registered, routed by the dispatcher, and callable from a fixed-seed run.

**Source-verified.** `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_observation`, line 301) → `src/farmbench/tools/registry.ts` line 80 / line 125 (`TOOL_REGISTRY`), with `availableToolsForState`/`providerVisibleTools` and `src/farmbench/runner/dispatcher.ts#invokeTool` as the routing layer (`lat.md/tools.md#Tool registry`, `#Dispatcher sessions`). `Observation.alerts` is declared at `src/farmbench/engine/observe.ts#Observation` line 2177.

**Runtime-probed.** Direct `buildObservation(state, {seed:'1'})` on the canonical opening returned 16 alerts across several domains (`machine:condition_service:*`, `nutrient:status:*`, `species:H-001:*`, `reserve:feed:*`, `farmplan:unfiled`). No dispatcher round was executed.

**Verdict:** PASS (source-verified registration); dispatcher call NOT PROBED.
