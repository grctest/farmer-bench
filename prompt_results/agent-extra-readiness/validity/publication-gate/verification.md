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
