# Stage 05: Report write — does writing record gates and evidence?

Audit lens: a season report cannot be published without V1-V9 and with thin dominance evidence. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`writeSeasonReport` (`season/reports.ts:292-299`) calls `assertPublicArtifactDisclosesNoSeed(report)` and then `writeFileAtomic`; the artifact is schema-valid, seed-key-free JSON ([S]). Probe: private-key fields are rejected by the assertion ([R], `probe.json`).

## What is broken or missing for an AI agent

No `ValidityReleaseReport` is supplied to or consulted by the writer; `SeasonReport` has no gate/evidence field, and `validityReleaseReport` is not imported by `season/reports.ts` or `season/cli.ts` ([S]: caller grep). A report can be written with all V1-V9 failing ([S]).

## How to fix it

Change `writeSeasonReport(path, report, validityReport)` to refuse when `publishable === false`, and persist gate ids/evidence strings in `SeasonReport` ([S]).

## Evidence

Caller grep for `validityReleaseReport` shows evidence.ts, publish-gate.ts, validity-gates.ts and tests — none in season/ ([S]).

## Design references

- `lat.md/season-workflows.md#Reports` (41-47) — report writer and evidence collector.
- `lat.md/scripts-and-tooling.md#Calibration and release` (31-37) — RELEASE_COMMANDS and dist/release.json.
- `lat.md/validity.md#Publication gates` (7-11) — V1-V9/V10 fail-closed report.
- `lat.md/validity-evidence.md#Automated evidence assembly` (51-55) — opt-in external sections.
- `README.md`.
