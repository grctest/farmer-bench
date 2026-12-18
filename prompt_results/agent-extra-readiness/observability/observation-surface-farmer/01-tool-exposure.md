# Stage 1 — Tool exposure

**Question:** is the observe tool registered, routed by the dispatcher and
callable from a fixed-seed run?

**Verdict:** works, with one schema-level gap (OBS-07).

## Contract

- `lat.md/tools.md#Observations` says the compact agent views are the observation
  surface, rebuilt by the provider loop each round and trimmed to the
  discovered context window.
- `lat.md/tools.md#Tool registry` says `TOOL_REGISTRY` is the immutable
  superset, `availableToolsForState` narrows by phase and state,
  `providerVisibleTools` hides placeholders and `findTool` resolves by name.
- `lat.md/tools.md#Dispatcher sessions` says `invokeTool` is the only admitted
  call path, and `lat.md/runner-internals.md#Turn transcripts` says
  `observationWithSessionContext` applies to read-only tools and routes
  `get_observation({mode:'delta'})`.

## Live chain (static)

1. **Registration.** `src/farmbench/tools/registry/observe.ts#observeToolEntries`
   registers `get_observation` at order 0, domain `observe`, phase `'*'`,
   description "Return the current agent-visible observation." It has no
   `available` predicate, no `prerequisite`, no `placeholder` flag and no
   hand-written `inputSchema`.
2. **Registry assembly.** `src/farmbench/tools/registry.ts#TOOL_REGISTRY`
   spreads the domain arrays and sorts them; `#findTool` resolves
   `get_observation`; `#availableToolsForState` keeps it in every phase because
   it has no gate and is not in `LIVESTOCK_ONLY_TOOLS`;
   `#providerVisibleTools` keeps it because `isAgentAdmitted` only rejects
   `placeholder === true` or `agentSafe === false`.
3. **Dispatcher.** `src/farmbench/runner/dispatcher.ts#invokeTool` →
   `#invokeToolCore` runs the guard chain (round budget, payload, unknown tool,
   phase, bankruptcy, schema validation) and then calls
   `tool.invoke(state, args, toolContext)` with `seed: session.run.seed`,
   `includeYesterday: shouldIncludeYesterday(session)`,
   `systemNames: session.expectedSystems` and the grid/catalog context.
4. **Projection.** The same call path runs
   `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext`
   on the result, injecting the current-day transcript, applying the
   observability level and returning a full or delta view.
5. **Provider loop.** `src/farmbench/providers/session.ts#runProviderDay` calls
   `src/farmbench/providers/prompt.ts#buildDayPrompt` each round;
   `buildDayPrompt` calls `src/farmbench/engine/observe.ts#cachedObservation` with
   the run seed, expected systems, NAV snapshot, round budget and transcript.
6. **Other live callers.** `src/farmbench/runner/play.ts#PlaySession`,
   `src/farmbench/runner/delegation.ts#workerObservation`,
   `src/_elysia/app/src/routes/runs.ts` (replay frame state) and
   `src/farmbench/season/human-baseline.ts#CURRICULUM_SCENARIOS` ("read-the-farm"
   calls `get_observation`).

## What works

- The tool is reachable in every phase and every farm state; there is no
  state-dependent gate that could hide it on a seeded opening.
- The dispatcher supplies the run seed and system list, so weather, forecast
  and system-index slices are seeded rather than defaulted in a provider run.
- Delta mode is implemented (`observationModeFromArgs`,
  `LAST_PROJECTED_OBSERVATION`) and the `get_observation` name is special-cased
  in `observationWithSessionContext`.
- Reflection-window admission works because the tool is read-only by its
  `get_` prefix (`src/farmbench/tools/registry-types.ts#isReadOnlyTool`), even
  though the registry entry does not set `readOnly: true`.

## What is broken or missing

### OBS-07 (Medium) — the provider schema cannot express `mode` or `includeProvenanceGapReport`

`src/farmbench/tools/registry.ts#fallbackInputSchema` narrows read tools with
`readToolArgKeys`. `READ_ARG_ALLOWLIST` has no `mode`, and the description has
no matching word, so the provider-facing schema for `get_observation` reduces to
`{ action }` with `additionalProperties: false`. The handler reads
`includeProvenanceGapReport` and the dispatcher reads `mode`, and dispatch
validation accepts both through the broad `validationSchemaFor` vocabulary, so
a text caller can use them but a schema-constrained native caller cannot.

**Fix:** declare a small `inputSchema` on the `get_observation` entry with
`mode: { enum: ['full', 'delta'] }` and
`includeProvenanceGapReport: { type: 'boolean' }`, and mention both in the
description.

### OBS-16 (Low) — `rounds` is never supplied on the tool path

The dispatcher context has no round budget, so `get_observation` never populates
`Observation.rounds`; only the prompt path does. **Fix:** thread `rounds`
through `ToolInvocationContext`.

## Seeded-run note

No dispatcher probe was run (operator constraint). The exposure argument is
static: the entry has no gate, the registry admits it unconditionally, and the
dispatcher's phase table gives it `'*'`. The opening state cannot make it
unavailable because nothing in `availableToolsForState` reads state for this
entry.
