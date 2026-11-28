# 3. Phase windows — boundaries and budget enforcement

**Verdict: PASS (source-verified).**

## Contract / docs

`lat.md/simulation.md#Phase clock` — morning 5 rounds, afternoon 4, evening 4, night zero; `MAX_REFLECTION_ROUNDS = 3`, `MAX_ROUNDS_PER_DAY = 16`.

## Evidence

- **source-verified** — `src/farmbench/engine/clock.ts#PHASE_WINDOWS` and `#Phase` thread through the dispatcher, observation builder and provider loop; `src/farmbench/engine/clock.ts#MAX_REFLECTION_ROUNDS`.
- **source-verified** — `src/farmbench/runner/dispatcher.ts#invokeToolCore` enforces phase gates (night mutations → `PHASE_NOT_ALLOWED`) and, once `roundsUsed` reaches the phase limit, allows only `end_phase`/`end_day` (`ROUND_BUDGET_EXHAUSTED` otherwise).
- **runtime-probed** — a seed-1 `end_phase` trace advanced morning→afternoon→evening→night→morning at ticks 1,2,3,4 with `OK` codes, then the next `end_phase` on day 2 returned `PHASE_NOT_ALLOWED` because the day had already crossed.

## What works

Windows and per-phase round budgets are enforced at the dispatcher boundary and observable through tool codes.

## What is broken / missing

No phase-window defect for this lens.

## Fix

None for this stage.
