# Stage 8 — Evidence and settlement

**Lens audit stage** of the phase-wake-farmer operational loop. Verdict: PASS — early wake and quiet-day behavior are live, observable and correct..

## What works
- `--seed 1` public-surface probe exercised `get_observation`, `end_phase` with sleep args, and helper-level wake decisions on a stressed realism state.
- `lat.md/runner-internals.md#Phase control and reflection` and `lat.md/engine-support.md#Zones and spatial readers` document the intended behavior.

## What is broken / missing for an AI agent
- No runtime evidence of a missed critical wake or a false quiet hint was found; the only open issue is the year-blind obligation check (stage 06).

## How to fix
- Apply the stage-06 year-aware comparison if cross-year obligations are possible; otherwise no change needed.

## Evidence
- runtime-probed: critical/none/quiet-hint matrix above.
- committed-artifact: `lat.md/runner-internals.md#Phase control and reflection`, `lat.md/engine-support.md#Zones and spatial readers`.

## Stage verdict
PASS — early wake and quiet-day behavior are live, observable and correct.
