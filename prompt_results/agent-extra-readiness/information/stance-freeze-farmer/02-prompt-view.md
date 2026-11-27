# Stage 2 — Prompt view

Does the line enter the model prompt through `buildDayPrompt` without touching canonical state?

## What works

- Live caller chain: `src/farmbench/providers/prompt.ts#buildDayPrompt:396` → `stancePromptLine(stance)` → appended into `basePrompt` at line 455 (`...(stanceLine === null ? [] : [stanceLine])`). **[source-verified]**
- `buildDayPrompt` takes `stance` as an option and builds text; it does not write `FarmState`. No tool schema in `providerToolsForSession` (line 734) includes stance. **[source-verified]**
- `ResultProvenance` records `stance` (`src/farmbench/runner/results.ts:191,564`) as evidence metadata, not as state. **[source-verified]**

## What is broken / missing

- The prompt fingerprint does not include the stance line content by construction: `PROMPT_TEMPLATE_HASH` is a template constant (`src/farmbench/providers/prompt.ts`), so two runs differing only in stance share a fingerprint unless the harness separately pins `stance` as a run knob (which V1 does — see 07-fairness-bundle.md). **[source-verified]**

## Fix

Append the resolved stance line to the per-request fingerprint, not just the template hash, so prompt divergence is directly detectable.
