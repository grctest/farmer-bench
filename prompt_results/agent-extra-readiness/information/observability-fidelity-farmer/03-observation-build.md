# Stage 3 — Observation build

**Question:** is `buildObservation` derived from canonical state with fidelity applied only at presentation?

## What works

- `src/farmbench/engine/observe.ts#buildObservation` reads settled canonical state (architecture forbids engine ← observe imports, so state cannot depend on views). Fidelity is applied after the observation is built, at `src/farmbench/providers/prompt.ts` and in the dispatcher transcript. **[source-verified]**

## What is broken / missing

- No residual issue in `buildObservation` itself; the leakage concerns are in the dispatcher projection path (Stage 4/5). **[source-verified]**

## How to fix

- None at this stage.
