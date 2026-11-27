# Stage 3 — Persona runs

Across stances at `--seed 1`, are the same tools invoked with the same arguments?

## What works

- `runPersona` (`src/farmbench/runner/personas.ts:415-469`) creates a run from `options.seed` (427), drives a fixed probe per persona (445-447) through `invokeTool`, and scores the terminal state (456). The dispatcher applies the same guards/validation irrespective of any label. **[source-verified]**

## What is broken / missing

- **`runPersona` has no stance input.** Its options are `{seed, days, inspectionProbability, ...}` (see signature at 415-418 and uses at 423-432). The reported `stance` is `persona.stance` from the static persona table (`personas.ts:57-111`, returned at line 460) — a label on a behaviour probe, not a prompt condition. It never calls `buildDayPrompt` or `stancePromptLine`, so driving runs through this harness across stances does **not** change what a model would see. **[source-verified]**
- Persona probes are different by construction (`low-wage-sprayer`, `repeat-sprayer`, `risk-first`, etc. at `personas.ts:400-411`), so their tool calls and state transitions differ even at the same seed; they cannot serve as "identical runs with only the label changed". **[source-verified]**
- No runtime sweep was run (`bun` unavailable). **[environment-verified]**

## Fix

Either add a `stance` option to `runPersona` that is injected through `buildDayPrompt` (requires a provider path), or use `runProviderDay` with a scripted/mock adapter for the stance sweep and keep `runPersona` explicitly documented as a behaviour-probe harness.
