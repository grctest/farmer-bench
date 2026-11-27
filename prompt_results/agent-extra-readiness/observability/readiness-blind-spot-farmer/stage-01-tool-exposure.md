# Stage 1 — Tool exposure

**Claim under test:** the observe tool is registered, routed by the dispatcher, and callable from a fixed-seed run.

**Source-verified.** `src/farmbench/tools/registry/observe.ts#observeToolEntries` declares the `get_observation` tool (line 301). `src/farmbench/tools/registry.ts` imports that entry set at line 80 and spreads it into `TOOL_REGISTRY` at line 125, so the agent-facing observation tool is part of the immutable superset described in `lat.md/tools.md#Tool registry`. `src/farmbench/tools/registry.ts#availableToolsForState` and `#providerVisibleTools` narrow it by phase/state and hide placeholders; `get_observation` is a read tool and therefore available in interactive phases and the reflection window (`lat.md/tools.md#Dispatcher sessions`). Dispatcher admission goes through `src/farmbench/runner/dispatcher.ts#invokeTool` → `#invokeToolCore`.

**Runtime-probed.** Direct `buildObservation(state, {seed:'1'})` on the canonical opening returned a populated observation: `day: 1`, `domains: ['farm','livestock','machinery','storage']`, 16 alerts, 6 deadlines, 8 opportunities, `readiness.herdCare.length === 1`, `readiness.crew.length === 0`. This confirms the observation builder is callable with a fixed seed, but **does not** prove a full dispatcher round — none was executed.

**Verdict:** exposure PASS (source-verified); fixed-seed dispatcher call NOT PROBED (no claim made).
