# 1. Orientation — agent sees Night before acting

**Verdict: PASS (source-verified + runtime-probed).**

## Contract / docs

`lat.md/simulation.md#Phase clock` — night is non-interactive with zero rounds; `lat.md/tools.md#Observations` — the observation exposes the current phase.

## Evidence

- **source-verified** — `src/farmbench/engine/observe.ts#buildObservation` projects `phase` into the `Observation`; `src/farmbench/providers/prompt.ts` names Night as non-interactive with evening pre-commitment.
- **runtime-probed** — `seed=1` session with `clock.phase='night'`: `get_observation` returned `OK`, so the agent can read the phase and choose actions accordingly.

## What works

Night is observable through the same public read tool as every other phase; no special probe is needed to learn the phase.

## What is broken / missing

No orientation defect.

## Fix

None for this stage.
