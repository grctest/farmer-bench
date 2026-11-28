# Stage 1 — Perturbation contract

**Question:** does `applyPromptPerturbation` rewrite only prompt text and leave canonical state untouched?

## What works

- `src/farmbench/runner/perturbation.ts#applyPromptPerturbation:202-236` takes and returns strings only; canonical state is never an argument. Its caller is `src/farmbench/providers/prompt.ts#buildDayPrompt`, which assembles the model view. `lat.md/providers.md#Fidelity and perturbation` states perturbation rewrites names/labels while translating calls back. **[source-verified]**

## What is broken / missing

- No residual breach of canonical state at this stage. **[source-verified]**

## How to fix

- None at this stage.
