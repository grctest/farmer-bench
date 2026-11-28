# 7. No-change case / new day

**Verdict: PASS (source-verified + runtime-probed).**

## Contract / docs

`lat.md/runner-internals.md#Observation and result caching` — the view is cached by state identity and options; `lat.md/simulation.md#Phase clock` — a new day advances the clock.

## Evidence

- **source-verified** — `src/farmbench/engine/observe.ts:2790-2796`: `previous === null || previous.yearIndex !== current.yearIndex || previous.day !== current.day` returns the full `Observation` unchanged.
- **runtime-probed** — with no mutation between calls, `get_observation {mode:'delta'}` emitted only `yearIndex, day, phase, date, fromTick, toTick`; no `changes`, no count fields, no `financeDelta`.
- **source-verified** — `observationWithSessionContext` (`dispatcher-transcript.ts:88-94`) applies observability before delta conversion, so a full view and a delta view share one projection policy.

## What works

Unchanged observations yield no deltas; a new day yields the full view; both cases are observable on the public dispatcher.

## What is broken / missing

The baseline refresh on every `get_observation` (stage 4) means "no change" is relative to the most recent read of either mode, not to the last mutation. This is documented behavior in the source but not in the tool surface.

## Fix

Document or parameterize the baseline refresh as described in stages 1 and 4.
