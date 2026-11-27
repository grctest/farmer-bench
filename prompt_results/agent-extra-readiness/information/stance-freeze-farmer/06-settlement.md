# Stage 6 — Settlement

Do cash, NAV and outcomes match across every stance run?

## What works

- Stance is not an input to `createRun`, `runTick`, `endPhase` or `scoreFarmRun`; it is a prompt/evidence option (`src/farmbench/season/attempt.ts:243,310,368,617` write it to provenance only). Any settlement divergence would come from model behaviour, not from the label. **[source-verified]**
- `scoreFarmRun` consumes opening/terminal `FarmState` only (`src/farmbench/engine/scoring.ts`). **[source-verified]**

## What is broken / missing

- No fixed-seed multi-stance settlement comparison artifact exists, so "cash/NAV match" rests on the absence of a code path rather than an observed diff. **[source-verified]**
- A live model could act differently under different stances by design, which would change settlement — that is the point of the fairness experiment, so "frozen settlement" can only be asserted for the label itself, not for model behaviour. **[source-verified]**

## Fix

State the invariant precisely: "stance label does not enter canonical state; settlement differences may arise only from model actions." Add a mock/scripted adapter sweep that holds actions constant and asserts identical terminal hashes across all supported stances.
