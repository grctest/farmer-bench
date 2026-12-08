# Verification - publication gate

## What was verified

- `evaluateValidityGates` returns V1-V9 and V13 unconditionally and V10-V12 conditionally (`src/farmbench/validity/gates.ts:469-551`).
- `validityReleaseReport` takes a mandatory `verifiers` argument and ANDs every gate result (`gates.ts:559-568`).
- `evaluatePublicationGate` builds real production verifiers and requires `report.publishable && verifiersSatisfied && evidenceComplete` (`src/farmbench/validity/publish-gate.ts:63-92`).
- Missing/null verifier results fail V1/V3/V9/V13 closed (`gates.ts:681-736`, `803-811`, `946-948`, `961-980`).
- The publish CLI withholds artifacts on success and on refusal (`src/farmbench/cli.ts:273-307`).
- The release workflow publish step supplies no seed, archive dirs or board (`scripts/release.ts:158-169`).

## What was not verified

- No runtime dispatcher probe (not authorized). No fixed-seed 365-day season was run. Runtime marked "not re-probed".
- No `bun test`, no release chain, no model provider, no lat CLI (per the shared brief).
- Whether an operator environment would export `FARMBENCH_SEASON_SEED` or a board in practice; F-01-01/F-01-02 are stated conditionally on those being absent.

## Evidence queries used

- `grep "evaluatePublicationGate"` over `*.ts`
- `grep "calibrationAcceptanceGate|evaluateCalibrationBands|deviationReviewFor|CALIBRATION_DEVIATION_REVIEWS|CALIBRATION_BANDS"` over `*.ts`
- `grep "assertFairnessSettings|evaluateDisclosureGate|buildSeedDisclosure"` over `*.ts`
- `grep "reference:check|validity:gates|calibration:report"` in `package.json`
- Reads: `gates.ts`, `publish-gate.ts`, `production-verifiers.ts`, `evidence.ts`, `disclosure.ts`, `scripts/release.ts`, `scripts/validity-gates.ts`, `src/farmbench/cli.ts`, `lat.md/validity.md`, `lat.md/validity-evidence.md`, `lat.md/design-decisions.md`.

## Evidence summary

| Claim | Evidence class |
|---|---|
| All mandatory gate ids iterated | source-verified (`gates.ts:469-533`) |
| Null verifier fails V1/V3/V9/V13 | source-verified (`gates.ts:681-736`, `803-811`, `946-948`, `961-980`) |
| Release publish lacks seed/archive/board | source-verified (`release.ts:158-169`) |
| Committed reference year unprofitable | committed-artifact (`docs/reference/scripted-year-baseline.json`, relayed by `lat.md/validity-evidence.md:11`) |
| Season produces gate inputs | not verified (no runtime probe) |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days - not re-probed.

## Enhancement pass

Re-verified every finding against current source; no runtime was run (no bash,
no dispatcher probe, no model provider, no lat CLI).

- F-01-01: release collect/publish steps pass no seed, archive dir or board
  (`scripts/release.ts:140-157,158-169`); `publish-gate.ts:190-229` reads
  `FARMBENCH_SEASON_SEED` from the environment; `production-verifiers.ts:68-105,125-127`.
- F-01-02: V10 always injected (`publish-gate.ts:149-161`);
  `gates.ts:534-536,570-581`; `rankability.ts:9`; `evidence.ts:327`.
- F-01-03: verifier hooks only for V1/V3/V6/V9/V11/V13 in the always-on set
  (`gates.ts:100-125,469-533`); V12 has an unsupplied `verifyProfileParity`
  hook (`gates.ts:611-618`; `production-verifiers.ts:98-113`).
- F-01-04: V12 conditional (`gates.ts:287-298,540-551`; `publish-gate.ts:72-80`).
- F-01-05: `buildSeedDisclosure` test-only; `assertFairnessSettings` has no
  reference outside its declaration (`disclosure.ts:135,223`).
- F-01-06: `GATE_NAMES` module-private (`gates.ts:270`).
- F-01-07: `coveragePass: true` literal (`scripts/validity-gates.ts:672`).
- NEW-01: portable-seal `matches` not consulted by `allowed`
  (`publish-gate.ts:76-80,97-104,114-115`).

Could not re-verify: whether an operator environment exports
`FARMBENCH_SEASON_SEED` or supplies a board, and whether a 365-day season
produces the gate inputs (runtime not re-probed).

Read/grep queries used:

- Reads: `src/farmbench/validity/gates.ts`, `publish-gate.ts`,
  `production-verifiers.ts`, `disclosure.ts`, `scripts/release.ts`,
  `scripts/validity-gates.ts`, `lat.md/validity.md`.
- Greps: `assertFairnessSettings|buildSeedDisclosure`;
  `rankedAttemptCount|normalizeEvidenceInput` in `evidence.ts`;
  `--profile|validity:gates|validity-gates` over the repo.

Evidence classes: every enhancement claim is source-verified; no new
committed-artifact, runtime-probed or historical claims. Counts: confirmed 7,
corrected 0, invalidated 0, new 1.
