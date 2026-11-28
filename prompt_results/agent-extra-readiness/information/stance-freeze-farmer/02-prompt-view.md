# Stage 2 — Prompt view

**Question:** does the line enter the model prompt through `buildDayPrompt` without touching canonical state?

## What works

- The only prompt injection sites are `src/farmbench/providers/prompt.ts` (stance line appended in `buildDayPrompt`); no tool schema or canonical state carries stance. `lat.md/design-decisions.md#Evidence over claims` requires stance be pinned as a fairness knob, which `src/farmbench/validity/gates.ts` does (`model.stance`). **[source-verified]**

## What is broken / missing

- **F3 (LOW, residual):** `src/farmbench/providers/prompt.ts#PROMPT_TEMPLATE_HASH` is a template constant; the stance line is appended after fingerprint computation. Fairness V1 pins stance as a separate knob, so comparability is preserved there, but a transcript-level fingerprint comparison (`comparePromptParity`) cannot detect stance divergence on its own. **[source-verified]**

## How to fix

- Include the resolved stance line in the per-request fingerprint used by `comparePromptParity`.
