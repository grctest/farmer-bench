# Stage 1 — Tool exposure

**Claim under test:** the observe tool is registered, dispatcher-routed, and callable from a fixed-seed run.

**Source-verified.** `src/farmbench/tools/registry/observe.ts#observeToolEntries` declares `get_observation` (line 301); `src/farmbench/tools/registry.ts` imports it at line 80 and spreads it into `TOOL_REGISTRY` at line 125. `src/farmbench/tools/registry.ts#availableToolsForState`/`#providerVisibleTools` and `src/farmbench/runner/dispatcher.ts#invokeTool`/`#invokeToolCore` are the routing path documented in `lat.md/tools.md#Tool registry` and `#Dispatcher sessions`.

**Runtime-probed.** Direct `buildObservation(state, {seed:'1'})` on the canonical opening returned 8 opportunities with ids `['sell_cull','poultry','crop','livestock_processing','herd','health','bootstrap_herd','soil_test']`. No dispatcher invocation was performed; this is an observation-builder probe only.

**Verdict:** PASS (source-verified registration); fixed-seed dispatcher call NOT PROBED.
