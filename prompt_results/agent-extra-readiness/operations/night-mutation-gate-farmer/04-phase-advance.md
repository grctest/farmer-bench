# 4. Phase advance during Night

**Verdict: PASS (runtime-probed).**

## Contract / docs

`lat.md/simulation.md#Phase clock` — Night is non-interactive but the clock can still be advanced out of it; `lat.md/runner-internals.md#Phase control and reflection`.

## Evidence

- **source-verified** — `src/farmbench/runner/dispatcher.ts:1068-1074` explicitly exempts `end_phase` and `end_day` from the Night rejection.
- **runtime-probed** — with `clock.phase='night'`, `invokeTool(session,'end_phase',{})` → `OK`. (In the seed-1 four-phase trace, an evening `end_phase` crossed night and landed on day 2 morning, confirming the cascade.)

## What works

The agent can always leave Night; the gate does not deadlock the clock.

## What is broken / missing

No phase-advance defect.

## Fix

None for this stage.
