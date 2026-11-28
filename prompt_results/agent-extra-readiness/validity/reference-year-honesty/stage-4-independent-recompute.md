# Stage 4 — Independent recompute

Numbers must be derived from the seed and artifact, not copied from an assertion.

## What works

`computeReferenceAttempts` (`:22-59`) derives `profitCents` from `result.score.profitCents`, NAVs from `score.opening/terminal.total`, `harvestedCropLots` from the driver result and `finalHash` from the dispatcher run. Its live callers are `scripts/reference-year.ts:24` (generate) and `scripts/check-reference-year.ts:29` (verify) — both real. `ReferencePolicyEvidence` (`gates.ts:114-118`) is a separate, opt-in gate type with no live producer.

## What is broken or missing for an AI agent

The recomputation is honest, but V5 publication gating does not consume it: `collectAutomatedValidityEvidence` (`evidence.ts:123-151`) leaves V1–V5 opt-in, and `scripts/validity-gates.ts` does not supply `referencePolicy`.

## How to fix it

Add a `collectReferencePolicyEvidence()` that runs the drift check and produces `ReferencePolicyEvidence`, wiring it into V5 and `runReleaseWorkflow`.

## Evidence

[source-verified] `reference-year-common.ts:22-67`; callers at `reference-year.ts:24`, `check-reference-year.ts:29`; `evidence.ts:123-151`. [runtime-probed] drift detected from recomputed numbers.
