# Stage 5 - Cache honesty

Do cached observations and read-only projections not reintroduce untruncated or
stale data afterwards?

## Contract

`lat.md/runner-internals.md#Observation and result caching`: cached views are
keyed by state identity and options and never mix two states;
`lat.md/providers.md#Fidelity and perturbation`: projection is view-only.

## What the source shows (verified)

- The observation cache is a `WeakMap<FarmState, Map<key, Observation>>` keyed by
  state identity plus seed/yesterday/NAV/rounds/transcript options, with FIFO
  eviction at 16 (`src/farmbench/engine/observe.ts:699-757`). Truncation happens
  later and never writes back into it.
- `applyAgentObservability` builds new objects per call and mutates nothing
  (`src/farmbench/runner/observability.ts:342-468`).
- `boundToolResultData` runs after projection in `invokeToolInternal`
  (`src/farmbench/runner/dispatcher.ts:973-995`), and the bounded envelope is
  what enters the idempotency cache (`:994`), so a replayed call returns the
  same bounded result.
- The delta baseline `LAST_PROJECTED_OBSERVATION` stores the projected but
  *unbounded* observation (`dispatcher-transcript.ts:40-41,93-97`); it is
  internal and never returned, so it cannot leak untruncated data to the agent.

## Assessment

No path reintroduces untruncated or stale data after bounding. The only nuance is
that the delta baseline is computed from the unbounded view, which is correct for
change detection but means a delta can reference records the agent never saw in
their previous bounded result.

## Verdict

**Cache honesty holds.** No finding in this stage.
