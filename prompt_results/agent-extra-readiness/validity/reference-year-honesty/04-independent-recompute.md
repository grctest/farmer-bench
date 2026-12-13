# Stage 4 - Independent recompute

Trace `computeReferenceAttempts`; are the numbers derived from the seed and artifact, not copied from an assertion?

## Trace

`computeReferenceAttempts` (`reference-year-common.ts:22-59`) ignores the committed artifact entirely. It re-runs the shipped driver through the dispatcher for fixed seeds 1-3 (`runScriptedFarmYears`, `:37-46`) and derives every number from the returned `score` and run state:

- `outcome` from `result.score.outcome`
- `openingNavCents` from `result.score.opening.total`
- `terminalNavCents` from `result.score.terminal.total`
- `profitCents` from `result.score.profitCents`
- `profitable` from `result.score.profitable`
- `harvestedCropLots` from `result.harvestedCropLots` (`src/farmbench/runner/scripted.ts:996`)
- `finalHash` from `result.finalHash`

## What works

- The recompute is genuinely independent: no recorded value is read to produce the expected attempt.
- It uses the same `'dispatcher'` execution path and `allFields: true` as the generator, so it exercises the public tool path rather than a private shortcut.
- Live callers exist: `scripts/reference-year.ts:24` (generator) and `scripts/check-reference-year.ts:118` (checker).

## What is broken or missing for an agent

1. `boundedReferenceAttempts` (`check-reference-year.ts:55-70`) duplicates the same loop for partial mode instead of parameterizing `computeReferenceAttempts(limit)`. The two copies can drift; the partial path also trusts `artifact['years']` (`:119`) while the full path uses the hardcoded 1.
2. The recompute only covers the scripted driver; it does not cover `sell/dry/deliver` settlement beyond whatever the scripted driver performs, and it does not produce V5 evidence (stage 8).

## How to fix

- Add an optional `limit`/`years` parameter to `computeReferenceAttempts` and delete `boundedReferenceAttempts`.
- Feed the recomputed attempt into `ReferencePolicyEvidence` (ticks, navCents, viable) so the same numbers gate V5.

## Evidence class

Source-verified. Runtime not re-probed.
