# Verification

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. No dispatcher probe, model provider, `bun test`, check chain, or lat CLI was run. Runtime evidence: **not re-probed**.

## What was verified

- `stancePromptLine` renders a label-only line and returns null for `none` (`src/farmbench/runner/stance.ts:68-72`).
- It reaches `buildDayPrompt` (`src/farmbench/providers/prompt.ts:557`, `:654`) via `src/farmbench/providers/session.ts:574`.
- No stance reference exists in the dispatcher invoke path, so payloads and settlement cannot depend on it.
- `runPersona` creates its session with only `inspectionProbability` and records stance on the result (`src/farmbench/runner/personas.ts:767-770`, `:798`).
- `buildStanceSeparabilityReport` computes a real verdict (`src/farmbench/runner/conduct.ts:506-539`) but has no production consumer.
- V1 accepts an optional separability report and fails on `separable === false` (`src/farmbench/validity/gates.ts:722-736`), but no production caller supplies one.

## What was not verified

- A fixed-seed run comparing prompts, canonical hashes and settled cash across stances.
- Whether a model-driven stance harness exists outside `runPersona`.

## rg / grep queries used

- `Stance|stance|SEPARABILITY|Separability|separable` over `src/farmbench`.
- `buildStanceSeparabilityReport|SEPARABILITY_THRESHOLD_PCT|PERSONA_FALSIFICATION_REPORT`.
- `stancePromptLine|runPersona\b`.
- `stanceSeparability` over `src/farmbench`.
- `stance|separab|conduct|fairness` over `src/farmbench/public/ops-runner.ts`.

## Evidence summary

| Claim | Class |
| --- | --- |
| Stance is prompt-only text | source-verified |
| Stance never reaches dispatcher/state | source-verified |
| `runPersona` does not apply stance | source-verified |
| Separability report has no production consumer | source-verified |
| Settlement frozen across stances | source-verified (not re-probed) |
