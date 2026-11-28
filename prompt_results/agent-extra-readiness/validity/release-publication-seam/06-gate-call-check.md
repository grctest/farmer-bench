# Stage 06: Gate call check — is the validity release report on the report/release path?

Audit lens: a season report cannot be published without V1-V9 and with thin dominance evidence. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`validityReleaseReport` is called by `evidence.ts:94,103`, `publish-gate.ts:49` and `scripts/validity-gates.ts:134,299,581` ([S]: caller grep), and its results feed real exit codes in those scripts ([R]).

## What is broken or missing for an AI agent

Neither `writeSeasonReport` nor `season/cli.ts` calls it ([S]). The report/release seam therefore bypasses the release report entirely even though the helper exists and works elsewhere ([S]).

## How to fix it

Thread the gate result from `validity-gates --collect --out` (or call `validityReleaseReport` directly) into `writeSeasonReport` and `runReleaseWorkflow`, and refuse to write on `publishable:false` ([S]).

## Evidence

Caller grep + runtime gate artifacts ([S]/[R]).

## Design references

- `lat.md/season-workflows.md#Reports` (41-47) — report writer and evidence collector.
- `lat.md/scripts-and-tooling.md#Calibration and release` (31-37) — RELEASE_COMMANDS and dist/release.json.
- `lat.md/validity.md#Publication gates` (7-11) — V1-V9/V10 fail-closed report.
- `lat.md/validity-evidence.md#Automated evidence assembly` (51-55) — opt-in external sections.
- `README.md`.
