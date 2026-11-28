# Stage 2 — Prompt view

**Question:** does `applyObservability` change only the prompt view and leave canonical state untouched?

## What works

- `src/farmbench/runner/observability.ts#applyObservability:185-272` returns projected copies and has no `FarmState` parameter or write path. Live presentation callers are `src/farmbench/providers/prompt.ts` and `src/farmbench/runner/dispatcher-transcript.ts`, both view-layer. `lat.md/providers.md#Fidelity and perturbation` describes four levels (`full`, `noisy`, `delayed`, `missing`) and `observabilityReportKey` grouping by `level:seed`. **[source-verified]**

## What is broken / missing

- No residual breach of canonical state at this stage. **[source-verified]**

## How to fix

- None at this stage; keep `applyObservability` a pure projection of read data.
