# Stage 1 — Tool exposure

**Claim under test:** is the observe tool registered, routed and callable from a fixed-seed run?

**Source-verified.** `src/farmbench/tools/registry/observe.ts#observeToolEntries` declares `get_observation` (line 301) → `src/farmbench/tools/registry.ts` line 80 / line 125 (`TOOL_REGISTRY`). Dispatcher path: `src/farmbench/runner/dispatcher.ts#invokeTool` → `#invokeToolCore`. The observation is produced by `src/farmbench/engine/observe.ts#buildObservation` (line 2280), cached by `#cachedObservation` (`lat.md/runner-internals.md#Observation and result caching`), then projected by `applyObservability` in `src/farmbench/providers/prompt.ts` line 373 and `src/farmbench/runner/dispatcher-transcript.ts` line 88.

**Runtime-probed.** Direct `buildObservation(state, {seed:'1'})` succeeded and produced a full observation; no dispatcher round executed.

**Verdict:** PASS on registration/routing (source-verified); dispatcher call NOT PROBED.
