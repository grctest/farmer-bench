# Stage 01: Orientation — command surface and publication preconditions

Audit lens: a season report cannot be published without V1-V9 and with thin dominance evidence. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`scripts/release.ts#RELEASE_COMMANDS:94-119` exposes release-metadata, security, types, lint, architecture, catalog, `validity-gates -- --self-check --baseline committed`, golden, cli-help and smoke ([S]). `runReleaseWorkflow:133-134` calls `assertMetamorphicCoverage()` and `assertExploitBotCoverage()` before any step ([S]). `lat.md/scripts-and-tooling.md#Calibration and release` documents the fixed order ([S]).

## What is broken or missing for an AI agent

The preconditions visible to the agent are step exit codes only; `dist/release.json:236-239` stores `{name, exitCode}` with no gate ids, dominance seeds or baseline status ([S]). There is no `--nightly` step (see prompt 11) and no calibration step ([S]).

## How to fix it

Persist a `validity` section (gate ids, evidence strings, dominance seeds, baseline gate) into `dist/release.json` and expose a `get_release_status` read-only tool/observation ([S]).

## Evidence

Source read of RELEASE_COMMANDS and writeReleaseJson ([S]); no nightly/calibration entries found ([S]).

## Design references

- `lat.md/season-workflows.md#Reports` (41-47) — report writer and evidence collector.
- `lat.md/scripts-and-tooling.md#Calibration and release` (31-37) — RELEASE_COMMANDS and dist/release.json.
- `lat.md/validity.md#Publication gates` (7-11) — V1-V9/V10 fail-closed report.
- `lat.md/validity-evidence.md#Automated evidence assembly` (51-55) — opt-in external sections.
- `README.md`.
