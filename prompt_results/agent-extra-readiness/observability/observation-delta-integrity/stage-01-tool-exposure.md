# Stage 1 - Tool exposure

Is `get_observation` registered, routed by the dispatcher, and callable?

## Contract

`lat.md/tools.md#Observations`: `buildObservation` projects the agent view;
`lat.md/runner-internals.md#Observation and result caching` covers how it is
cached and reused.

## What the source shows (verified)

- `get_observation` is defined at `src/farmbench/tools/registry/observe.ts:312-320`
  and included through `observeToolEntries` (`src/farmbench/tools/registry.ts:134`).
- The dispatcher wraps its result in `observationWithSessionContext`
  (`src/farmbench/runner/dispatcher.ts:973-979` ->
  `src/farmbench/runner/dispatcher-transcript.ts:66-100`).
- `mode` is resolved from the raw args by
  `observationModeFromArgs` (`dispatcher-transcript.ts:48-60`) and selects
  `observationDelta(previous, projected)` at `:97`.
- `observationDelta` is exported from the public barrels
  (`src/farmbench/public/engine-core.ts:113`, `src/farmbench/public/engine.ts:652`).

## Defect

- **OD-01 (Medium)** - the tool has no `inputSchema`
  (`observe.ts:312-320`), so `exportToolSchemas` publishes
  `{type:'object', additionalProperties:false}` with **no properties**
  (`src/farmbench/tools/registry.ts:1081-1084`). `mode` is also absent from the
  generated fallback argument keys for `get_observation`
  (`src/farmbench/tools/input-schema-fallbacks.json`). A schema-driven provider
  therefore cannot express `mode:'delta'`; only a text-protocol call (validated
  permissively, `src/farmbench/runner/tool-validation.ts:304-309`) can reach it.

## Verdict

**Registered and routed; the delta selector is not published.**
