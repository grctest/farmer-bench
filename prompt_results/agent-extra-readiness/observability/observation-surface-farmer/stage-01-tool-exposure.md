# Stage 1 - Tool exposure

## Contract

`lat.md/tools.md#Observations` and `#Tool registry` say the observe tool is part
of the immutable registry superset, is narrowed by phase/state, and is admitted
by the dispatcher. An agent must be able to call it in a fixed-seed run.

## What works (source-verified)

- `get_observation` is a first-class registry entry:
  `src/farmbench/tools/registry/observe.ts#observeToolEntries` (line 311,
  entry at 315) declares `name: 'get_observation'`, `domain: 'observe'`,
  `phase: '*'` and an `invoke` handler.
- The entry is assembled into the global registry:
  `src/farmbench/tools/registry.ts` imports `observeToolEntries` (line 85) and
  spreads it into the registry list (line 134). `TOOL_REGISTRY` is therefore the
  immutable superset the doc describes.
- It is provider-visible: the entry has no `placeholder: true`, so
  `providerVisibleTools()` (`src/farmbench/tools/registry.ts#providerVisibleTools`,
  line 986) keeps it.
- It is phase-unrestricted (`'*'`), and `isReadOnlyTool` classifies it read-only
  through the `get_` prefix rule
  (`src/farmbench/tools/registry-types.ts#isReadOnlyTool`, lines 128-131), so it
  also survives the reflection window that admits only memory, `end_day`,
  `reflect` and read-only tools.
- The dispatcher routes it through the same `findTool`/`invokeTool` path as any
  other tool (`src/farmbench/runner/dispatcher.ts#invokeTool`); the handler
  returns the state unchanged and only projects data.
- The tool handler does receive the run seed: it reads `context.seed`
  (`src/farmbench/tools/registry/observe.ts`, lines 329-341) and the dispatcher
  supplies `seed: session.run.seed` to tool contexts
  (`src/farmbench/runner/dispatcher.ts`, lines 630 and 1464).

## What is broken or missing

- **Discoverability:** the tool description is only "Return the current
  agent-visible observation." It does not advertise `mode: 'delta'`
  (`src/farmbench/runner/dispatcher-transcript.ts#observationModeFromArgs`,
  line 49, called from `dispatcher.ts` line 977) or
  `includeProvenanceGapReport` (read by the handler at
  `registry/observe.ts` lines 321-327). An agent cannot discover either
  capability from the tool surface; neither is in a declared `inputSchema`
  (the entry declares none), so the arguments are accepted only because
  validation is permissive for schema-less tools
  (`lat.md/runner-internals.md#Guards, limits, and validation`).
- The inline observation the model sees every round is *not* built by this
  tool: `src/farmbench/providers/prompt.ts#buildDayPrompt` calls
  `cachedObservation` directly (line 520). That path does not pass the seed, so
  the "one projection" claim in `observe.ts#buildObservation`'s doc comment is
  not literally true - see Stage 2 and Stage 8, finding F-01.

## Evidence

| Claim | Source |
| --- | --- |
| Registered, phase `*` | `tools/registry/observe.ts:311-360` |
| In global registry | `tools/registry.ts:85,134` |
| Not a placeholder | `tools/registry.ts#providerVisibleTools:986-989` |
| Read-only in reflection | `tools/registry-types.ts#isReadOnlyTool:128-131` |
| Seed reaches tool path | `tools/registry/observe.ts:329-341`; `runner/dispatcher.ts:630,1464` |
| Delta mode hidden from schema | `runner/dispatcher-transcript.ts:49-55`; `runner/dispatcher.ts:977` |

Runtime callability: **not re-probed** (batch rules forbid dispatcher probes).
