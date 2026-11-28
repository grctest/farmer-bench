# Stage 3 — Verifier wiring

Independent verifiers must be constructed and injected into the release path, not left null.

## What works

`createProductionVerifiers` (`validity/production-verifiers.ts:33-60`) recomputes a season-seed commitment with `commitSeasonSeed` and archive roots via `verifyRunArchiveManifest` (`recomputeArchiveRoots`, `:63-74`). `evaluatePublicationGate` (`publish-gate.ts:46-55`) injects them into `validityReleaseReport` and additionally checks `productionVerifiersSatisfied` (`:91-115`), which rejects null commitments and root mismatches. `verifierInputFromArgs` (`:114-140`) sources the seed from `--season-seed` or `FARMBENCH_SEASON_SEED` so the secret is not written into evidence.

## What is broken or missing for an AI agent

When no seed/archive flags are supplied, `createProductionVerifiers({})` returns null results; gates then fail V1/V3 closed. That is correct fail-closed behavior, but an agent has no tool to supply the operator-held inputs from inside a season.

## How to fix it

Document the required CLI flags in `README.md` and add a `--season-seed`-aware public tool or wrapper so an operator can complete the release without hand-editing evidence files.

## Evidence

[source-verified] `production-verifiers.ts:33-115`; `publish-gate.ts:46-55,114-140`. [runtime-probed] flat evidence without verifier → V1,V3 fail.
