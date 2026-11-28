# Stage 02: Command exposure — are release commands registered and routed?

Audit lens: a season report cannot be published without V1-V9 and with thin dominance evidence. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`RELEASE_COMMANDS` entries are spawned by `runReleaseWorkflow:176-185` with an injectable runner; a nonzero exit sets `blockedBy` and stops the sequence ([S]). The validity step command is `bun run validity:gates -- --self-check --baseline committed` ([S]). Probe: that command exits 1 on current committed baseline ([R], `selfcheck.json`).

## What is broken or missing for an AI agent

The gate-aware step is the *only* validity step, and it currently always fails at the baseline beatability contradiction ([R]). No `--collect` or `--nightly` route is registered, so no release step can demonstrate a fully evidenced pass ([S]).

## How to fix it

Add a fully evidenced `--collect` step (with `--base`, `--archive`, `--calibration-evidence`, `--baseline`), switch the release command to it, and reconcile the committed sentinel (prompt 6 F1) ([S]).

## Evidence

`selfcheck.json` exit 1, `baselineGate.pass:false` ([R]); `RELEASE_COMMANDS` source ([S]).

## Design references

- `lat.md/season-workflows.md#Reports` (41-47) — report writer and evidence collector.
- `lat.md/scripts-and-tooling.md#Calibration and release` (31-37) — RELEASE_COMMANDS and dist/release.json.
- `lat.md/validity.md#Publication gates` (7-11) — V1-V9/V10 fail-closed report.
- `lat.md/validity-evidence.md#Automated evidence assembly` (51-55) — opt-in external sections.
- `README.md`.
