# 08 — Evidence and settlement

## Scope

Does a fixed-seed 365-day year produce observable evidence that the gate holds,
or is the gate cosmetic?

## What the gate is

`src/farmbench/runner/dispatcher.ts#invokeToolCore` (~1280-1300) rejects any
non-read-only tool when the clock is not in an interactive phase
(`src/farmbench/engine/clock.ts#isInteractivePhase` → `night.interactive === false`)
unless it is `end_phase` or `end_day`. It is a real dispatcher guard, not a
notice-only result: rejected calls never reach the handler and never change the
state hash (see [05-mutation-block.md](05-mutation-block.md)).

## Runtime evidence (seed 1)

| Probe | Result |
|---|---|
| `probes/probe-night-gate-surface.seed1.out` | 9/9 mutation tools refused at Night; `end_phase` escapes to morning; batches and aliases re-enter the gate |
| `probes/probe-night-gate-sweep.seed1.out` | 221 night-declared tools: 38 non-read-only → 0 admitted; 183 read-only → 0 blocked; 0 read-only state mutations |
| `probes/probe-night-gate-multiday.seed1.out` | 10-day walk: 10/10 Night mutations blocked, 0 state leaks; day-365 Night `end_phase` rolls to `{yearIndex: 1, day: 1, phase: 'morning', ticks: 1460}` |

## What the committed seed-1 year does and does not prove

`docs/reference/scripted-year-baseline.json` is the committed seed-1 year-scale
artifact:

```
seed "1": outcome "completed", openingNavCents 35110638, terminalNavCents 12064668,
profitCents -23045970, harvestedCropLots 0, finalHash "362bcd64…"
```

It proves that a 365-day seed-1 dispatcher year runs and settles, and that the
clock reaches tick 1460. It does **not** prove the Night gate holds:

- `src/farmbench/runner/scripted-day-loop.ts:675-681` drives the day with
  `end_phase` from evening (which internally commits Night and Morning in one
  call) and `end_day` in reflection.
- The scripted driver therefore never makes a tool call while `clock.phase ===
  'night'`.
- `probes/probe-night-gate-surface.seed1.ts` confirms the same for the
  interactive loop: three `end_phase` calls move `morning → afternoon → evening
  → morning` with no observable Night.

So the gate is **cosmetic in the standard 365-day loop**: it is never reached.
It is only a defensive invariant for a resumed/forced Night session, and there
is no public tool path that puts an agent into such a session (finding F1).

## What would be needed for real evidence

1. A deterministic seed-1 scenario that resumes (or constructs) a session with
   `clock.phase === 'night'` and publishes the resulting dispatcher transcript,
   so the 365-day record contains at least one `PHASE_NOT_ALLOWED` entry.
2. Or an explicit, documented `night` turn in the season loop so the gate is
   exercised by the agent every day.

## Verdict

**The gate holds where it is reachable; the standard 365-day loop never reaches
it, and the committed seed-1 year cannot evidence it.**
