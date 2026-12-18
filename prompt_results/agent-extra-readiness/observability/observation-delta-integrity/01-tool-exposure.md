# Stage 1 - Tool exposure

**Question:** is `get_observation` registered, routed by the dispatcher, and
callable from a fixed-seed run - and is delta mode part of that exposure?

## Contract (what the docs promise)

- `lat.md/tools.md#Observations`: "Compact agent views expose farm truth without
  leaking internal or operator-only state". The tool surface is the provider's
  only view of the farm.
- `lat.md/runner-internals.md#Observation and result caching`: "for
  `get_observation` it injects the current-day transcript, applies observability,
  and stores the last projected view in a `WeakMap` so `mode:'delta'` returns only
  changes for that session."
- `lat.md/tools.md#Tool contracts and perception`: provider schemas are derived
  from handler keys by `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, and
  `lat.md/tool-domains.md#Ignored argument policy` promises every declared
  argument is honoured, echoed, or rejected - no silent ignores.

So the documented contract is that `mode:'delta'` is a supported argument of
`get_observation`, and the schema an agent sees is supposed to describe the
arguments the handler/dispatcher accepts.

## Implementation

- Registration: `src/farmbench/tools/registry/observe.ts#observeToolEntries`
  declares `get_observation` at order 0, domain `observe`, phase `'*'`,
  description "Return the current agent-visible observation.", and no
  `inputSchema` (lines 313-362).
- Assembly: `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (844-905) wraps it via
  `fallbackInputSchema` (435-465) because no hand-written schema exists.
- Availability: `src/farmbench/tools/registry.ts#availableToolsForState`
  (1054-...) has no `available`/`prerequisite` gate for it, and `get_observation`
  is in `INFORMATION_DOMAIN_TOOL_NAMES` (registry.ts 221-229), so it is
  provider-visible in every phase.
- Routing: `src/farmbench/runner/dispatcher.ts#invokeToolCore` resolves it with
  `findTool(name)` and runs the handler through `tool.invoke` (1536-1556), after
  guards and `validateToolArgs` (1361-1381).
- Delta projection: `src/farmbench/runner/dispatcher-transcript.ts#observationModeFromArgs`
  reads `args.mode === 'delta'` (49-55), and `observationWithSessionContext`
  stores the baseline in `LAST_PROJECTED_OBSERVATION` (46, 63-98).

## What works

- The tool is registered exactly once, sorted into the canonical registry, and
  callable in every phase including Night and reflection (read-only by name
  prefix through `src/farmbench/tools/registry-types.ts#isReadOnlyTool`, line
  131-134).
- The full-view handler returns a real `buildObservation` of the live state
  (`src/farmbench/tools/registry/observe.ts`, 334-359), plus `rounds` telemetry
  injected by `src/farmbench/runner/dispatcher.ts#invokeToolCore`
  (`withObservationRounds`, dispatcher.ts 1644-1650).
- The dispatcher routes the call by name; there is no missing-tool or dead-route
  defect for the full view.

## What is broken or missing

**`mode` is not part of the published schema and is rejected before dispatch.**
`src/farmbench/tools/registry.ts#readToolArgKeys` (346-389) keeps only
`READ_ARG_ALLOWLIST` keys (304-328), id-shaped keys named in the description, and
environment-readiness keys. `mode` is in none of those sets, so even though it is
in `COMMON_TOOL_ARG_KEYS` (input-schema-fallbacks.ts 1199+), it is filtered out of
the generated `get_observation` schema. The provider therefore never sees it, and
the tool description never mentions it. Worse, `validationInputSchema` is
`aliasExpandedSchema(inputSchema)` for read tools (registry.ts 882-884) with
`additionalProperties: false`, so a caller that supplies `mode` anyway is rejected
by `src/farmbench/runner/tool-validation.ts#validateToolArgs` (Ajv check,
290-316) with `VALIDATION_ERROR`.

**The rejection is then fed into the delta machinery.** In
`src/farmbench/runner/dispatcher.ts#invokeToolDispatch` (997-1071) the projection
is applied unconditionally after `invokeToolCore`:

- `const result = invokeToolCore(...)` (1047);
- `const projected = observationWithSessionContext(session, name, result.data, observationModeFromArgs(args))` (1048-1053).

`invokeToolCore` returns the `VALIDATION_ERROR` envelope for the rejected
`mode`, but `observationModeFromArgs(args)` still returns `'delta'`, so
`observationWithSessionContext` treats the failure payload (`ToolFailureData`:
`reason`, `message`, `tool`, `issues`, `harness` - `src/farmbench/runner/dispatcher.ts#ToolFailureData`,
353-371) as an `Observation`, injects `activity.transcript`, and stores it as
`LAST_PROJECTED_OBSERVATION`. On the first delta call after a valid full view,
`observationDelta` sees `yearIndex`/`day` undefined on the failure payload and
returns it as if it were a full view. On a second delta call in a later round
(rejections are round-charged by `rejectedToolEnvelope`, dispatcher.ts 763-773,
so the idempotency key changes), the baseline is that failure payload,
`previous.finance` is undefined, and
`src/farmbench/engine/observe.ts#observationDelta` throws a `TypeError` at
`previous.finance.cashCents` (4739). `src/farmbench/runner/dispatcher.ts#invokeBatch`
(1812-1822) does not catch, so the throw reaches
`src/farmbench/providers/session.ts#runProviderDay`, whose catch (1209-1259)
records a harness fault and ends the attempt as `agent_failure`/`harness_error` -
a non-rankable outcome.

**Live-caller chain:** `tools/registry/observe.ts#observeToolEntries` ->
`tools/registry.ts#TOOL_REGISTRY` (`fallbackInputSchema` -> `readToolArgKeys`) ->
`runner/dispatcher.ts#invokeToolCore` -> `runner/tool-validation.ts#validateToolArgs`
-> `runner/dispatcher.ts#invokeToolDispatch` -> `runner/dispatcher-transcript.ts#observationWithSessionContext`
-> `engine/observe.ts#observationDelta` -> `providers/session.ts#runProviderDay`.

**Related surface gaps on the same tool:**

- `get_observation` is the only observe entry without `readOnly: true`
  (compare `src/farmbench/tools/registry/observe.ts` 316-321 with the entries at
  372-373, 427-428, 456-457, 481-482). Behaviour is preserved only because
  `isReadOnlyTool` falls back to the `get_` prefix.
- The handler reads `includeProvenanceGapReport` from args or invoke context
  (registry/observe.ts 323-329), but the key is absent from the generated schema
  and no caller sets it on the context (`grep -rn includeProvenanceGapReport src`
  finds only that handler). The documented opt-in (`lat.md/provenance-integrity.md#Cross-linking`)
  is unreachable through the tool surface.
- The generated schema keeps paging/date/zone keys (`cursor`, `limit`,
  `from_day`, `to_day`, `yearIndex`, `zone_id`, ...) that the `get_observation`
  handler never reads. Because `src/farmbench/tools/input-schema-fallbacks.ts#handlerArgSurfaceFor`
  derives the "handler surface" from the same fallback table as the schema
  (680-698), `unsupportedToolArgs` classifies them as honoured (134-160) and they
  are silently ignored - contrary to `lat.md/tool-domains.md#Ignored argument policy`.

## Fixes

1. Declare `mode` on the `get_observation` entry (a hand-written schema or an
   explicit `READ_ARG_ALLOWLIST`-style entry) with enum `['full','delta']`, and
   document it in the description. Alternatively remove `observationModeFromArgs`
   from the dispatcher path entirely.
2. Make the projection conditional on a successful call
   (`if (name === 'get_observation' && result.ok)`) and never store a failure
   payload as the delta baseline.
3. Harden `observationDelta` against missing `finance`/`yearIndex`/`day` (treat as
   full view or return a typed unavailable marker) so a malformed baseline can
   never become a harness fault.
4. Add `readOnly: true` to the entry, remove or wire `includeProvenanceGapReport`,
   and drop unread paging/date keys from the generated observation schema (or
   mark them echoed/unsupported in `AUDITED_TOOL_ARG_KEYS`).

## Evidence

Source-verified: `src/farmbench/tools/registry/observe.ts`,
`src/farmbench/tools/registry.ts` (`readToolArgKeys`, `fallbackInputSchema`,
`TOOL_REGISTRY`), `src/farmbench/runner/tool-validation.ts`,
`src/farmbench/runner/dispatcher.ts`, `src/farmbench/runner/dispatcher-transcript.ts`,
`src/farmbench/engine/observe.ts`, `src/farmbench/providers/session.ts`.
Test-pinned gap: no test drives `mode` through `invokeTool`;
`tests/unit/engine/p0-observation-pipeline.test.ts` (133-167) tests
`observationModeFromArgs` and `observationWithSessionContext` directly.
Runtime-probed: none.
