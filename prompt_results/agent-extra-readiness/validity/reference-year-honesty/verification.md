# Verification - reference-year honesty

## What was verified

- `computeReferenceAttempts` derives attempts from `runScriptedFarmYears` and is shared by generation and checking (`scripts/reference-year-common.ts:21-59`, `scripts/reference-year.ts:24`, `scripts/check-reference-year.ts:116-119`).
- The drift check compares finalHash, profitable, outcome, opening/terminal NAV, profit and harvested lots (`check-reference-year.ts:186-229`), plus scenarios, bands, lenses and prose.
- No profitability floor: the 1-cent constant only enforces flag/sign consistency (`check-reference-year.ts:25-26`, `160-175`); the committed seeds are unprofitable (`lat.md/validity-evidence.md:11`).
- The check exits 1 on any problem (`check-reference-year.ts:374-381`).
- `readReferenceArtifact` performs no validation (`reference-year-common.ts:62-67`).
- V5 has no verifier and does not consult the reference artifact (`gates.ts:100-125`, `841-854`).
- `reference:check` is a release command step (`scripts/release.ts:183`) but is absent from `dist/release.json` validity (`release.ts:497-506`).

## What was not verified

- No runtime season or reference-year run: dispatcher probe not authorized; runtime "not re-probed".
- No `bun test`/release chain/model provider/lat CLI, per the shared brief.
- Cost and wall-clock of the full reference check.

## Evidence queries used

- Reads: `scripts/check-reference-year.md`, `scripts/reference-year-common.ts`, `scripts/reference-year.ts`, `scripts/release.ts`, `scripts/validity-gates.ts`, `src/farmbench/validity/gates.ts`, `lat.md/validity-evidence.md`, `lat.md/scripts-and-tooling.md`.
- `grep "computeReferenceAttempts|readReferenceArtifact|ReferencePolicyEvidence"` over `*.ts`.

## Evidence summary

| Claim | Evidence class |
|---|---|
| Numeric fields compared, not just boolean | source-verified (`check-reference-year.ts:211-228`) |
| No profitability floor | source-verified (`check-reference-year.ts:160-175`) |
| Artifact read without validation | source-verified (`reference-year-common.ts:62-67`) |
| V5 disconnected from reference year | source-verified (`gates.ts:841-854`) |
| Drift verdict not in release JSON | source-verified (`release.ts:497-506`) |
| Season produces drift pass/fail | not verified |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days - not re-probed.
