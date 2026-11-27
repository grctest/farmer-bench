# Stage 7 — Settlement

Do cash, NAV and outcomes match across fidelity levels for the same seed and actions?

## What works

- `ToolEnvelope` includes `navCents`, `stateHash`, `roundsUsed`/`roundsLeft` from canonical session state (`lat.md/public-api.md#Tool envelopes`, dispatcher envelope builder). Projection only replaces `data`, not these fields (`src/farmbench/runner/dispatcher.ts:888-893`). **[source-verified]**
- `scoreFarmRun` (`src/farmbench/engine/scoring.ts`) consumes opening and terminal `FarmState`, never `Observation`, so fidelity cannot reach scoring. **[source-verified]**

## What is broken / missing

- No fixed-seed multi-fidelity settlement report exists to display matched cash/NAV; the claim rests on the type/caller boundary, not an observed artifact. **[source-verified]**
- No runtime probe was run. **[environment-verified]**

## Fix

Publish a `--seed 1 --observability <level>` sweep with cash/NAV/stateHash per level and assert equality in a scripted regression.
