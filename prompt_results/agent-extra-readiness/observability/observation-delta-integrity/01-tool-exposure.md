# 01 — Tool exposure

**Question:** is `get_observation` registered, routed by the dispatcher, and
callable from a fixed-seed run?

**Result: PASS (with a discoverability defect, F-01).**

## Source trace (live caller chain)

1. `lat.md/tools.md#Observations` — the observation contract says
   `buildObservation` projects fields, herds, work orders, notices, postings
   and the previous-day result into one `Observation`, and that a bounded
   notice slice is computed from the merged list.
2. `lat.md/runner-internals.md#Observation and result caching` — documents
   `observationWithSessionContext` storing the last projected view in a
   `WeakMap` so `mode:'delta'` returns only changes for that session, and
   `lat.md/providers.md` names `get_observation({mode:'delta'})` as routed
   through the dispatcher.
3. Registry: `src/farmbench/tools/registry/observe.ts#observeToolEntries`
   (`name: 'get_observation'`, phase `'*'`, `invoke` calls
   `buildObservation` at line ~350) → `src/farmbench/tools/registry.ts#TOOL_REGISTRY`
   → `providerVisibleTools()`.
4. Dispatcher: `src/farmbench/runner/dispatcher.ts#invokeTool` calls
   `observationWithSessionContext(session, name, result.data, observationModeFromArgs(args))`
   at lines 1086-1090. `observationModeFromArgs` is
   `src/farmbench/runner/dispatcher-transcript.ts:322`; the delta decision is
   `dispatcher-transcript.ts:370` → `src/farmbench/engine/observe.ts#observationDelta`
   (line 6598).
5. Public surface: `src/farmbench/public/engine-core.ts` exports
   `observationDelta`; `src/farmbench/api-manifest.json` lists it.

## Probe — `probes/probe-01-tool-exposure.seed1.ts`

Evidence class: `runtime-probed-seed1`.

| Check | Observed |
|---|---|
| `findTool('get_observation')` | registered |
| `providerVisibleTools()` includes it | yes |
| phase | `*` |
| published input schema keys | `cursor, days, from_day, limit, mode, to_day, year_index, zone_id` |
| schema admits `mode` | **yes** (`mode` is in the published schema) |
| `get_observation {}` | `ok: true`, `code: OK`, `noticeCount` present |
| `get_observation {mode:'delta'}` after a baseline | `ok: true`, `code: OK`, delta keys `yearIndex, day, phase, date, fromTick, toTick` |
| `get_observation {mode:'bogus'}` | `ok: true`, `code: OK` (silently full view) |

## What works

- `get_observation` is registered, provider-visible and callable on a fresh
  seed-1 dispatcher session.
- The delta route is wired: the package `mode` argument reaches
  `observationModeFromArgs`, which returns `'delta'` for `{mode:'delta'}` and
  `'full'` otherwise.

## What is broken or missing for an agent

- **F-01 (Medium):** delta mode is not advertised. The published tool
  description is only `"Return the current agent-visible observation."` and the
  schema fragment for `mode` is `{"not":{"type":"null"}}` with no description
  and no `enum: ['full','delta']` (generated through
  `toolArgSchema` in `src/farmbench/tools/input-schema-fallbacks.ts:2034`,
  where `mode` is an untyped arg). A text-only agent has no way to discover
  the delta contract.
- **F-05 (Low):** `mode:'bogus'` validates and returns `OK` full view, so a
  typo silently produces a large full payload instead of a validation error.

## Fix

- `src/farmbench/tools/registry/observe.ts`: change the `get_observation`
  description to mention `mode:'delta'`; add an explicit
  `mode: { type: 'string', enum: ['full','delta'], description: ... }` to the
  tool's hand-written `inputSchema` (or a typed schema-extras entry).
- `src/farmbench/runner/dispatcher-transcript.ts#observationModeFromArgs`:
  return full only for undefined/`'full'`, and reject unknown values in
  `validateToolArgs` through the enum above.
