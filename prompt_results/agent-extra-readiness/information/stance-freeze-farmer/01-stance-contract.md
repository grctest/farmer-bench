# Stage 1 — Stance contract

**Question:** does `stancePromptLine` render a conduct label only, leaving the rules identical for every run?

## What works

- `src/farmbench/runner/stance.ts#stancePromptLine` returns a label-only line (or `null` for `none`); no rule, tool schema, price or settlement value reads it. `lat.md/providers.md#Fidelity and perturbation` states stance is a prompt-only conduct label. **[source-verified]**

## What is broken / missing

- No residual defect in the contract itself. **[source-verified]**

## How to fix

- None at this stage; keep `stancePromptLine` free of state/tool references.
