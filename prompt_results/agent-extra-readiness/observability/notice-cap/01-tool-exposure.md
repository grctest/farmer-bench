# Stage 1 - Tool exposure

Question: is the observe tool registered, routed by the dispatcher and callable
from a fixed-seed run?

**Result: works.** No finding.

## Evidence chain

1. **Registry entry.**
   `src/farmbench/tools/registry/observe.ts#observeToolEntries` registers
   `get_observation` at fractional order `0`, `domain: 'observe'`, `action: 'get'`,
   `phase: '*'`, description "Return the current agent-visible observation."
   (`observeToolEntries`, lines 312-361). No `available(state)` predicate and no
   `prerequisite` gate is attached, so `src/farmbench/tools/registry.ts#availableToolsForState`
   does not filter it by phase or farm state. It is not listed in
   `PLACEHOLDER_TOOL_NAMES`, so `src/farmbench/tools/registry.ts#providerVisibleTools`
   exposes it to providers.
2. **Read-only classification.**
   The entry has no explicit `readOnly` flag, but
   `src/farmbench/tools/registry-types.ts#isReadOnlyTool` returns true for a
   `get_*` name, and an explicit `readOnly: false` (as on the paid `get_advice`)
   is the only override. That classification is what admits the tool in the
   reflection window and in `observationWithSessionContext`.
3. **Dispatcher routing.**
   `src/farmbench/runner/dispatcher.ts#invokeTool` resolves the name through the
   registry, invokes the handler, then calls
   `observationWithSessionContext(session, name, result.data, observationModeFromArgs(args))`
   and finally `boundToolResultData(projected)` (dispatcher.ts, lines 1048-1054).
   `src/farmbench/runner/dispatcher-transcript.ts#observationModeFromArgs` reads
   `args.mode === 'delta'`; the generated provider schema for `get_observation`
   merges `COMMON_TOOL_ARG_KEYS`, which includes `mode`, so a schema-driven
   caller can express `{"mode":"delta"}` even though the tool declares no
   hand-written `inputSchema`
   (`src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`).
4. **Session context.**
   `observationWithSessionContext` injects the current-day transcript, applies
   `applyObservability`, stores the projected view in a per-session `WeakMap`
   and returns `observationDelta(previous, projected)` for `mode:'delta'`
   (`dispatcher-transcript.ts`, lines 63-98). `get_observation` is the only tool
   that receives this special projection; every other read tool goes through
   `applyAgentObservability`.
5. **Recovery surface.**
   `get_notices` (order 4, phase `*`, `readOnly: true`) pages the raw
   `state.notices` with `cursor`/`limit` capped at 200
   (`src/farmbench/tools/registry/observe.ts#get_notices`, lines 472-496), so a
   notice dropped from the observation view is still reachable by an explicit
   tool call. That mitigation is bounded by `get_notices` returning raw
   `NoticeState` rows - it does not re-resolve the enabling tool. See stage 6.

## Fixed-seed reachability

The dispatcher path above is seed-independent: `createSession` binds the run and
`invokeTool('get_observation', ...)` runs the same handler on any seed. The
observation handler forwards `context.seed` into `buildObservation` when the
session supplies it (`observeToolEntries`, lines 330-346), so the same call is
deterministic for a fixed seed. No probe was run per the operator brief.
