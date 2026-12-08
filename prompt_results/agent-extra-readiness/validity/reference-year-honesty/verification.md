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

## Enhancement pass

Re-read every document in this report directory and re-derived each material claim against current source. No runtime was available or authorized; all new evidence is source-verified or committed-artifact.

- Re-verified: `scripts/reference-year-common.ts:16-19` (horizon), `:21-59` (shared recompute), `:62-67` (unvalidated read); `scripts/check-reference-year.ts:25-26`, `:115-119`, `:142-153`, `:160-175`, `:186-229`, `:232-257`, `:374-381`; `scripts/release.ts:183`, `:451-523`, `:497-506`; `src/farmbench/validity/gates.ts:16-18`, `:100-125`, `:138-142`, `:841-854`; `src/farmbench/cli.ts:273-306`; `docs/reference/scripted-year-baseline.json` attempts (all three seeds `profitable: false`, profits −23,045,970 / −27,508,202 / −16,597,981).
- Could not re-verify: the actual reference-year run output and the release chain (no dispatcher/`bun`/lat CLI allowed).
- Queries used: reads listed above plus `grep REFERENCE_TICKS` and `grep seeds 1|23,045,970` style lookups on the committed artifact and lat docs.
- Evidence classes: 6 source-verified dispositions (5 confirmed + NEW-01); 0 corrected; 0 invalidated; 0 runtime-probed; 0 historical.
