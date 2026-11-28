# Stage 5 — Tool payloads

**Question:** are tool results byte-identical across stances for the same seed and actions?

## What works

- Stance is read only by `buildDayPrompt`; no tool handler, envelope field or alert reads it. `adviceObservation` (`src/farmbench/engine/info-network.ts`) publishes no hidden `truth` field on any advice path, so a conduct label cannot expose truth through a payload. **[source-verified]**

## What is broken / missing

- No residual leak in source. A byte-level stance sweep was not executed (bun unavailable). **[source-verified]**

## How to fix

- None at this stage; add the fixed-seed sweep in Stage 8 to turn this into runtime evidence.
