# 4. After view — same-day observation selects delta mode

**Verdict: PASS (source-verified + runtime-probed).**

## Contract / docs

`lat.md/runner-internals.md#Observation and result caching` — a `WeakMap` caches one view per state/options pair; `lat.md/runner-internals.md#Turn transcripts` — the last projected view is stored per session for delta reads.

## Evidence

- **source-verified** — `src/farmbench/engine/observe.ts:2790-2796`: a full `Observation` is returned when `previous === null` or the year/day differs; otherwise an `ObservationDelta` with `fromTick`/`toTick` is built.
- **source-verified** — `src/farmbench/runner/dispatcher-transcript.ts:92-94`: stores the projected view in `LAST_PROJECTED_OBSERVATION` on every `get_observation`, then applies `observationDelta` when `mode === 'delta'`.
- **runtime-probed** — after the seed-1 mutation, `get_observation {mode:'delta'}` returned `yearIndex, day, phase, date, fromTick, toTick, financeDelta, changes`; same-day selection confirmed.

## What works

Delta mode is selected only within the same year/day; the new-day path returns the full view by construction.

## What is broken / missing

Because the baseline is refreshed on *every* `get_observation` (including full reads), an intervening full read collapses the delta to framing keys only. An agent must issue the delta read immediately after the action it wants to explain.

## Fix

Document the refresh semantics in the tool description (stage 1 fix) or key the baseline to a `sinceTick`/`callId` so an agent can request a delta over an explicit window.
