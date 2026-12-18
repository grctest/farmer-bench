# Stage 1 - Tool exposure

**Stage question (prompt section 3.1):** is the observe tool registered, routed
by the dispatcher and callable from a fixed-seed run?

## Contract from the docs

- `lat.md/tool-catalog.md#Observation and memory` (L15): `observeToolEntries`
  starts with `get_observation` at order 0; all observe/observability tools are
  phase `'*'`.
- `lat.md/tools.md#Agent tools` (L7): the registry declares what exists, the
  dispatcher decides what is allowed now, and observations decide what the
  agent sees.
- `lat.md/tools.md#Dispatcher sessions` (L21-L23): `invokeTool` enforces round
  budgets, validation, idempotency and transcript recording.
- `lat.md/simulation.md#Phase clock` (L13-L15): morning/afternoon/evening are
  interactive; night is non-interactive, but read-only reads stay callable.

## What works

**Registered.** `src/farmbench/tools/registry/observe.ts#observeToolEntries`
declares `get_observation` (`name: 'get_observation'`, domain `observe`,
phase `'*'`, order 0) at L316-L321. It is assembled into the immutable registry
by `src/farmbench/tools/registry.ts` (`observeToolEntries` imported L87 and
spread L134), and the name is deliberately in
`src/farmbench/tools/registry.ts#INFORMATION_DOMAIN_TOOL_NAMES` (L221-L229) so
the prompt's 200-name slice can never hide it.

**Visible to providers.**
`src/farmbench/tools/registry.ts#providerVisibleTools` filters with
`tool.placeholder !== true && tool.agentSafe !== false` (L959-L968);
`get_observation` is not a placeholder, so it is provider-visible.

**Routed by the dispatcher.** `src/farmbench/runner/dispatcher.ts#invokeTool`
resolves the call, runs `invokeToolCore` and projects the result through
`observationWithSessionContext` (L1047-L1054). `get_observation` is
special-cased after a successful call to attach round telemetry
(`withObservationRounds`, L1644-L1650), and `mode: 'delta'` is resolved by
`src/farmbench/runner/dispatcher-transcript.ts#observationModeFromArgs`
(L49-L55) and served by `observationWithSessionContext` (L63-L97), which keeps
one `LAST_PROJECTED_OBSERVATION` baseline per `ToolSession` (L46).

**Callable from a seeded run.** The handler invokes
`src/farmbench/engine/observe.ts#buildObservation` with
`includeYesterday`, `seed` and `systemNames` taken from the invoke context
(`registry/observe.ts` L338-L346). `ToolSession.seed` is the run seed
(`dispatcher.ts` L594-L596, assigned L652), and the provider loop passes the
same seed into `cachedObservation` when it builds the day prompt
(`src/farmbench/providers/prompt.ts` L523-L539). A fixed-seed run therefore has
one seed authority for both `get_observation` and the prompt.

**Argument surface.** `get_observation` has no hand-written `inputSchema`; its
closed schema is generated from
`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (L1401-L1420)
over the generated per-tool table plus
`src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`
(L1199+). `mode` is in the common set (L1272), so `get_observation({mode:
'delta'})` is expressible. The optional `includeYesterday` and
`includeProvenanceGapReport` knobs that the handler also reads are *not* in the
schema; they are context-driven (the dispatcher/provider sets them) rather than
advertised agent arguments, so this is a note, not a finding.

Live chain: `get_observation` -> `observeToolEntries` ->
`TOOL_REGISTRY` -> `dispatcher.invokeTool` -> `invokeToolCore` ->
`buildObservation` -> `Observation.alerts`.

## Gaps

None that block exposure. The stage passes: the tool exists, is visible,
dispatches in every phase, and receives the run seed on the main agent path.

## Verdict

**Works.** Tool exposure is live and complete for the alert surface.
