# Stage 3 — Persona runs

**Question:** across stances at `--seed 1`, are the same tools invoked with the same arguments?

## What works

- `src/farmbench/runner/personas.ts#runPersona` runs deterministic per-persona probes through the public dispatcher and reports `stance: persona.stance` from a static table (`personas.ts:57-111,460`). **[source-verified]**

## What is broken / missing

- **F2 (HIGH, residual):** `runPersona` (`personas.ts:415-469`) takes `{seed, days, inspectionProbability, ...}` — no `stance` option — and never calls `buildDayPrompt` or `stancePromptLine`. Persona probes differ by construction, so they cannot represent "identical `--seed 1` runs with only the conduct label changed". The prompt-only label lives solely in `src/farmbench/providers/prompt.ts`; the named harness cannot exercise it. **[source-verified]**
- No stance sweep was run (bun unavailable). **[source-verified]**

## How to fix

- Run the stance sweep through `runProviderDay` with a scripted/mock adapter holding actions constant and varying only the `stance` option; reserve `runPersona` for behaviour probes and document the distinction. Symbol: `src/farmbench/runner/personas.ts#runPersona`.
