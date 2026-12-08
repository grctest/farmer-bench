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

## Enhancement pass

### Re-verified (source-verified)

- F-11-01: `runPersona` still creates the session with only `inspectionProbability` (`personas.ts:767-770`) and records `stance` on the result (`:798`); `PersonaRunOptions` is `:293-298` and has no stance field.
- F-11-01 scope: the stance line is consumed on the model-driven path - `play.ts:114-125, :323` and `lifecycle-drivers.ts:1269-1281` pass it to the prompt, and `prompt.ts:557` renders it.
- F-11-02: `stanceSeparability` still has no production supplier (`grep 'stanceSeparability'` hits only `validity/evidence.ts:95,151-153,277` and `validity/gates.ts:244,477,662,723,725`); absent means pass (`gates.ts:722-723`).
- F-11-03: the V1 knob check is still presence-only (`gates.ts:688-699`); the prompt fingerprint is `canonicalHash({ prompt })` (`session.ts:594`) over a prompt that already includes the stance line (`session.ts:570-575`, `prompt.ts:557`).
- F-11-04: the separability formula (`conduct.ts:527-529`) is stance-blind; `duplicateGroups` is the only stance-aware field (`:517-525, :537`).

### Could not be re-verified

- A fixed-seed prompt/hash/cash A/B across stances: no dispatcher probe authorized. Runtime not re-probed.
- Whether any external consumer (outside `src/farmbench`) supplies `stanceSeparability`: only the in-tree tree was searched.

### Read / grep queries used

- `grep 'stanceSeparability|buildStanceSeparabilityReport|PERSONA_FALSIFICATION_REPORT' src/farmbench`
- `grep 'stance' src/farmbench/runner`, `grep 'stance' src/farmbench/cli`
- `grep 'stancePromptLine' src/farmbench/providers`
- `grep 'promptHash' src/farmbench`
- Direct reads: `runner/personas.ts:40-79, 285-329, 740-829`, `runner/conduct.ts:430-605`, `validity/gates.ts:650-749`, `validity/evidence.ts:70-119`, `runner/stance.ts`, `providers/session.ts:540-599`, `providers/prompt.ts:545-569`.

### Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | 4 findings (all original) |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

Runtime not re-probed; fixed setup unchanged (seed 42, current ruleset, "standard diversified farm", 365 days).
