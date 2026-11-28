# Stage 04: Evidence collection — V1-V9 status and dominance seeds

Audit lens: a season report cannot be published without V1-V9 and with thin dominance evidence. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`collectSeasonEvidence` (`season/reports.ts:268-289`) now defaults `dominanceSeeds = 4`, matching `evaluateDominance`'s `seeds >= 4` requirement (`gates.ts:470-480`) ([S]). `validity/evidence.ts#collectAutomatedValidityEvidence:123-151` supplies V6/V7/V9 from live harnesses ([S]).

## What is broken or missing for an AI agent

`collectSeasonEvidence` has no production caller (only `public/ops-season.ts:77` and tests), and `SeasonReport` (`reports.ts:48-63`) has no validity field ([S]). Probe: V1,V2,V3,V4,V5,V8 missing from both automated gate artifacts ([R], `collect.json`/`selfcheck.json`).

## How to fix it

Wire `collectSeasonEvidence` into `season/cli.ts` and add a `validity` section to `SeasonReport` carrying the gate report and dominance seed count ([S]).

## Evidence

Caller grep ([S]); `collect.json` missing sections [R].

## Design references

- `lat.md/season-workflows.md#Reports` (41-47) — report writer and evidence collector.
- `lat.md/scripts-and-tooling.md#Calibration and release` (31-37) — RELEASE_COMMANDS and dist/release.json.
- `lat.md/validity.md#Publication gates` (7-11) — V1-V9/V10 fail-closed report.
- `lat.md/validity-evidence.md#Automated evidence assembly` (51-55) — opt-in external sections.
- `README.md`.
