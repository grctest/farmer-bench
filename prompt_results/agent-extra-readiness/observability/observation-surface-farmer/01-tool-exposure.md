# Stage 1 - Tool exposure

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `get_observation` is registered at order 0, phase `'*'`, `readOnly: true`, by
  `src/farmbench/tools/registry/observe.ts#observeToolEntries`
  (`lat.md/tool-catalog.md#Observation and memory`).
- It is routed through the dispatcher's tool registry and its session context
  is enriched by `observationWithSessionContext`
  (`src/farmbench/runner/dispatcher-transcript.ts`, dispatcher-transcript.ts:63-98).
- In a provider session, `get_observation` also supports the `delta` mode
  internally (`mode === 'delta' ? observationDelta(previous, projected) : projected`,
  dispatcher-transcript.ts:97), though `mode` is not in the published schema.
- The tool is available in every phase, including reflection reads.

## What is broken or missing

- `mode` is not advertised in the tool schema, so an agent can only use delta
  if it guesses the key; the schema surface does not match the dispatcher
  capability (see the observation-delta audit).
- In observability levels below `full`, the projected view replaces the raw one
  before the agent sees it, but the tool description does not say so.

## Fix

- Declare `mode: 'full' | 'delta'` in the `get_observation` schema (or remove the
  hidden branch) and describe the observability projection in its description.
