# 07 — Observation rebuild

## Question
Does `buildObservation` reflect deadline/lock state after each call?

## Documented intent
`lat.md/runner-internals.md#Observation and result caching`: observation cached per state identity/options; provider loop rebuilds each round.

## Source-verified trace
`src/farmbench/engine/observe.ts#buildObservation` derives deadlines from state (`:2210`, `:2435`, `:2768`, `:2830`) and is cached by state/options. Lock state is session-level (`dispatcher.ts#ToolSession:286-287`) and not an input to the observation cache key, so it cannot appear even after a lock is set. Deadlines, being state-derived, do update when state changes.

## Verdict
**GAP (Medium).** Deadline state is current; lock state is absent from the observation surface (consistent with `01-orientation.md`).

## Fix
Thread `activeLocks` into the observation builder/cache key and render it alongside deadlines.

**Evidence:** source-verified (`observe.ts#buildObservation`, `dispatcher.ts#ToolSession:286-287`, `runner-internals.md` committed-artifact). No post-lock observation probe was run.
