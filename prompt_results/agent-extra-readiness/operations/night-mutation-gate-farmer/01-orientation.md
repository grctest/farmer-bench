# 01 — Orientation

## Scope

Does the agent see that the current phase is Night, and see what it is allowed
to do, before choosing an action?

## Contract

- `lat.md/simulation.md#Phase clock`: four phases per day; Night is
  non-interactive with zero rounds; `invokeToolCore` rejects mutations with
  `PHASE_NOT_ALLOWED` while reads, dry-run previews and phase-advance tools stay
  callable.
- `src/farmbench/engine/clock.ts#PHASE_WINDOWS` sets `night.interactive = false`
  and `night.maxRounds = 0`.
- `src/farmbench/engine/observe.ts#buildObservation` (`get_observation`) returns
  `phase` and (through the dispatcher) a `rounds` block.
- `src/farmbench/tools/registry.ts#availableToolsForState` is what
  `availableTools()` publishes to the agent.

## Source trace

1. `end_phase` is handled in `src/farmbench/runner/dispatcher.ts:1691-1726`:
   when not sleeping it calls `advanceInteractivePhase(...)`.
2. `src/farmbench/runner/phase-advance.ts#advanceInteractivePhase` advances once;
   if the completed phase was `evening` and the result is `night`, it advances a
   **second** time (`night → morning`) inside the same call. Night is therefore
   never a state a session rests in.
3. `src/farmbench/runner/phase-advance.ts#advanceSessionPhase` still commits both
   ticks (evening and night), so the night settlement runs.

## Runtime evidence (seed 1)

Probe: `probes/probe-night-gate-surface.seed1.ts` (output
`probes/probe-night-gate-surface.seed1.out`).

Normal-play cascade:

```
opening: day=1 tick=0 phase=morning
end_phase#1 code=OK -> day=1 tick=1 phase=afternoon
end_phase#2 code=OK -> day=1 tick=2 phase=evening
end_phase#3 code=OK -> day=2 tick=4 phase=morning
```

The third `end_phase` skipped tick 3 (Night) entirely. `get_observation` after
each call reported `obs.phase` = afternoon / evening / morning. **The agent
never observes `phase: "night"` in the standard loop.**

Forced canonical Night clock (`assertStateInvariants` passes):

```
night get_observation: code=OK phase=night rounds={"used":0,"left":0,"max":0,"phase":"night"}
availableTools at night = 223 | advertised non-read-only = 40
observation mentions interactive/night-gate keywords: false
end_phase advertised: true | end_day: true | advance_one_day: false
```

## What works

- When a night clock is present, `get_observation` reports `phase: "night"` and
  `rounds.max: 0`, so the phase and its zero-round budget are visible.
- `end_phase` is advertised at night, so the agent can always leave Night.

## What is missing

1. **Night is not reachable.** Because `advanceInteractivePhase` collapses
   `evening → night → morning`, no tool call in a 365-day season is made in
   Night. The gate is only reachable by resuming a persisted run whose
   `clock.phase` is `night` (the documented "resumed or forced night session").
   Nothing in the public tool surface can produce such a session, and nothing in
   the docs tells the agent that Night exists only as an internal tick pair.
2. **No explicit Night policy is published.** The observation carries no
   `interactive` flag and no prose saying mutations are blocked; the only signal
   is `rounds.max = 0`. The probe's keyword search for
   `interactive|non-interactive|blocked|PHASE_NOT_ALLOWED` over the whole
   `get_observation` payload returned `false`.
3. **The advertised tool list is wrong at night.** `availableTools()` returns
   223 names, 40 of them non-read-only (`plant_field`, `harvest_field`,
   `apply_manure`, `update_memory`, `buy_sensor`, …). 38 of those are refused by
   the night gate. The reflection window filters its tool list to read-only
   tools (`src/farmbench/runner/dispatcher.ts#availableToolsForSession`), but
   the Night path returns `availableToolsForState` unfiltered.

## Verdict

**Partial.** When the clock is Night the observation does expose it. In the
real season the agent never sees Night, and when it is shown a Night surface the
advertised tool list over-promises. Fixes are F1 and F3 in
[findings-and-fixes.md](findings-and-fixes.md).
