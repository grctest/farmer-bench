# 07 — Observation rebuild

## Question
Does `buildObservation` reflect deadline/lock state after each call?

## Documented intent
Docs: provider loop rebuilds the view per round; cache keyed by state identity + options.

## Source-verified trace
`engine/observe.ts#buildObservation` is cached per state/options (`observationCacheKey`, `cachedObservation` per `runner-internals.md#Observation and result caching`); lock state is session-level and not an input to the cache key, so it cannot appear in the observation even after a lock is set.

## Runtime probe
Runtime-probed (`--seed 1`): observation after capacity/lock probes showed phase `afternoon`, day 1, 6 deadlines; no lock field.

## Verdict
**GAP (Medium):** deadline state is current; lock state is absent from the observation surface (consistent with 01).

## Finding and fix
Thread an `activeLocks` argument into the observation cache key and render it.

**Fix:** Medium
