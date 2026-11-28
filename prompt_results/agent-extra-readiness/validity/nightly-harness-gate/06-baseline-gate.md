# Stage 06: Baseline gate — does nightly regression feed V1-V9?

Audit lens: the seeded nightly validity artifact is actually reviewed and can block a release on regression. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`evaluateValidityGates` (`gates.ts:190-247`) supports V1-V9 plus conditional V10; `evaluateFairness` recomputes the seed-set commitment when a verifier is supplied (`:278-339`) ([S]). `production-verifiers.ts:37-58` recomputes the season seed commitment from the operator seed ([S]).

## What is broken or missing for an AI agent

There is no nightly evidence section in `ValidityEvidence` (`:152-168`), no nightly verifier hook in `ValidityVerifiers` (`:93-101`), and `runNightly`/`runCollection` are disjoint branches of `main` (`:94-107`) ([S]). Probe: `--collect` output contains no nightly field and no `baselineGate` unless `--baseline` is passed ([R], `collect.json`).

## How to fix it

Add `nightly?: { blocked, reportHash, seedSetHash }` to `ValidityEvidence` and a gate that fails closed on `blocked:true` or missing evidence; merge `baselineGate.pass` into `publishable` ([S]).

## Evidence

Source verification of evidence type and branch structure ([S]); runtime `collect.json` fields ([R]).

## Design references

- `lat.md/validity.md#Nightly harness` (13-17) — sample counts, blocked conditions, hashed artifact.
- `lat.md/validity-evidence.md#Baselines` (7-11) — baseline regression evidence.
- `lat.md/validity.md#Publication gates` (7-11) — blocking result reaching publish decision.
- `lat.md/scripts-and-tooling.md#Calibration and release` (31-37) — release steps.
- `README.md`.
