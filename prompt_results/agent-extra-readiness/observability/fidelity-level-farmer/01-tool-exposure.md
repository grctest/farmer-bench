# Stage 1 — Tool exposure

**Verdict: PASS with one defect.** `get_observation` is registered, provider-visible, available in every phase and routed through the dispatcher's read projection. Its documented `mode:'delta'` argument, however, is not expressible in the published tool schema (FB-11).

## What the docs promise

- `lat.md/tools.md#Tool registry` and `#Dispatcher sessions`: the registry is the immutable superset, `availableToolsForState` narrows by phase and farm state, and `invokeTool` admits a specific call.
- `lat.md/runner-internals.md#Turn transcripts`: `get_observation` is a read-only tool; its result is projected through the session observability level and `mode:'delta'` returns only changes since the last projected view.
- `lat.md/providers.md#Agent observability`: read tools are the agent's grounding surface, and read results are bounded without hiding decision-critical fields.

## What the code does

- `src/farmbench/tools/registry/observe.ts#observeToolEntries` registers `get_observation` at order 0, `phase: '*'`, with a handler that calls `buildObservation` and attaches `evidenceStatusSummary` and seeded rumours. It is not a placeholder and not `agentSafe: false`, so `src/farmbench/tools/registry.ts#providerVisibleTools` keeps it.
- `src/farmbench/tools/registry.ts#availableToolsForState` therefore offers it in morning, afternoon, evening and night; `src/farmbench/tools/registry-types.ts#isReadOnlyTool` classifies it read-only through the `get_` prefix, so the dispatcher's projection boundary applies.
- `src/farmbench/tools/registry.ts#INFORMATION_DOMAIN_TOOL_NAMES` includes it, and `src/farmbench/providers/prompt.ts#visibleToolNames` front-loads information-domain tools in the 200-name text slice.
- `src/farmbench/runner/dispatcher.ts#invokeTool` → `#invokeToolDispatch` → `#invokeToolCore` runs the handler; `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` special-cases `get_observation`, injects the current-day transcript, applies `applyObservability`, and remembers the projection for delta mode.
- `src/farmbench/runner/dispatcher.ts` (around `withObservationRounds`) also attaches round/limit telemetry to a successful `get_observation` result.

**Live-caller chain:** `runProviderDay` / agent → `invokeTool` (`dispatcher.ts`) → `invokeToolDispatch` → `invokeToolCore` → `tool.invoke` (`observeToolEntries`) → `observationWithSessionContext` (`dispatcher-transcript.ts`) → `applyObservability`.

## Defect

### FB-11 (Medium) — `get_observation({mode:'delta'})` is rejected by the published schema

`src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` contains `mode`, so it is a canonical key for `get_observation`. But `src/farmbench/tools/registry.ts#fallbackInputSchema` narrows read tools through `#readToolArgKeys`, which keeps only `#READ_ARG_ALLOWLIST` plus ids named in the description. `mode` is not in the allowlist and the description ("Return the current agent-visible observation.") never names it, so the key is dropped from the provider schema. For read tools the registry then sets `validationInputSchema` to `aliasExpandedSchema(inputSchema)` (`registry.ts`), which keeps `additionalProperties: false`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` compiles that schema and rejects `{mode:'delta'}` with an additional-properties issue before `src/farmbench/runner/dispatcher-transcript.ts#observationModeFromArgs` can ever see it.

The same narrowing drops `includeProvenanceGapReport`, which the handler reads (`observe.ts#observeToolEntries`) but no dispatcher context supplies, so that opt-in is also unreachable from the agent surface.

**Fix:** add `mode` to `READ_ARG_ALLOWLIST` (or give `get_observation` a hand-written schema with `mode: {enum:['full','delta']}`), record `mode`/`includeProvenanceGapReport` in the handler argument surface, and remove or wire the provenance-gap option.

## What works

- The observation tool exists, is provider-visible, is available in all four phases and is routed through the same dispatcher as every other tool.
- It is prioritized in the text prompt's 200-name slice.
- Its result is the only read routed through `applyObservability` (all other reads go through `applyAgentObservability`), which is the correct split.
