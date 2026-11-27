# 01 — Phase budgets

**Result: HELD (source-verified only). Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/simulation.md#Phase clock`: "morning 06:00–12:00 gets 5 rounds, afternoon 12:00–17:00 gets 4, evening 17:00–21:00 gets 4, and night 21:00–06:00 gets zero."

## Observed implementation

- `src/farmbench/engine/clock.ts:20-49` — `PHASE_WINDOWS` matches the published budgets exactly; night `interactive: false`, `maxRounds: 0`.
- `src/farmbench/engine/clock.ts:52-58` — `MAX_REFLECTION_ROUNDS = 3`; `MAX_ROUNDS_PER_DAY = 5+4+4+3 = 16`.
- `src/farmbench/runner/dispatcher.ts:924-937` — `invokeToolCore` rejects any call beyond `maxRounds` with `ROUND_BUDGET_EXHAUSTED`, reporting `phase`, `roundsUsed`, `maxRounds`; `end_phase`/`end_day` are exempt so the phase can still close.
- `src/farmbench/runner/dispatcher.ts:843-851` — `closePhaseAtRoundLimit` wraps the final result with budget-closure metadata and caches it.

## Assessment

Budgets are enforced before handlers run, and the phase can always be advanced. No probe confirmed `lockedUntilPhase` reporting from the observation (see F-1).
