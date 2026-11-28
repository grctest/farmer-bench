# Stage 08: Evidence and settlement — is the seam cosmetic?

Audit lens: a season report cannot be published without V1-V9 and with thin dominance evidence. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

Observable effects today come from the script path: validity-gates exits 1 on failing gates/baseline, release stops at that step, and coverage assertions throw before the workflow starts ([S]/[R]). Those are real blocks, just not at the report writer ([S]).

## What is broken or missing for an AI agent

The report writer itself is ungated ([S]), `dist/release.json` carries no gate detail ([A]), and the only gate-aware release step currently fails for an unrelated baseline reason, so no clean end-to-end publication demonstration exists ([R]).

## How to fix it

Make the report writer gate-aware, persist gate evidence, reconcile the sentinel and add a fully evidenced collect step; then add an integration probe that publishes and verifies a seeded report ([S]).

## Evidence

Runtime exit codes + artifact read ([R]/[A]).

## Design references

- `lat.md/season-workflows.md#Reports` (41-47) — report writer and evidence collector.
- `lat.md/scripts-and-tooling.md#Calibration and release` (31-37) — RELEASE_COMMANDS and dist/release.json.
- `lat.md/validity.md#Publication gates` (7-11) — V1-V9/V10 fail-closed report.
- `lat.md/validity-evidence.md#Automated evidence assembly` (51-55) — opt-in external sections.
- `README.md`.
