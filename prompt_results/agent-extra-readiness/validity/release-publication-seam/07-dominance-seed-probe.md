# Stage 07: Dominance-seed probe — default 2 vs V7 minimum 4

Audit lens: a season report cannot be published without V1-V9 and with thin dominance evidence. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`collectSeasonEvidence` default is now **4** ([S], `reports.ts:275`); `collectDominanceEvidence` also defaults to 4 (`exploits.ts:844`) and `evaluateDominance` requires `seeds >= 4` (`gates.ts:474-478`) ([S]). The stale 'default 2 cannot satisfy V7' claim is fixed at the helper level.

## What is broken or missing for an AI agent

The default is only reachable through tests/the public barrel ([S]), so the fix does not change the shipped publication path. No report artifact records a dominance seed count ([S]).

## How to fix it

Wire the collector into the report path and surface `dominance.seeds` in the persisted report and `dist/release.json` ([S]).

## Evidence

Source reads confirm default 4 in both collectors and threshold 4 in V7 ([S]).

## Design references

- `lat.md/season-workflows.md#Reports` (41-47) — report writer and evidence collector.
- `lat.md/scripts-and-tooling.md#Calibration and release` (31-37) — RELEASE_COMMANDS and dist/release.json.
- `lat.md/validity.md#Publication gates` (7-11) — V1-V9/V10 fail-closed report.
- `lat.md/validity-evidence.md#Automated evidence assembly` (51-55) — opt-in external sections.
- `README.md`.
