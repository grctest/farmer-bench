# Stage 07: Release wiring — does release run the nightly gate?

Audit lens: the seeded nightly validity artifact is actually reviewed and can block a release on regression. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`RELEASE_COMMANDS` (`release.ts:94-119`) contains a validity-gates `--self-check --baseline committed` step but no `--nightly` step ([S]). `runReleaseWorkflow:133-134` does assert coverage before steps ([S]).

## What is broken or missing for an AI agent

Nightly runs only when explicitly invoked (`validity-gates.ts#main:102-104`) ([S]). `dist/release.json` has no nightly gate entry ([A]: `checks` names list from source). The design doc's claim that the release gate passes `requireMinimums:true` is not implemented ([S]).

## How to fix it

Add `{name:'nightly-gate', command:['bun','run','validity:gates','--','--nightly','--require-minimums','--master-seed','1']}` to `RELEASE_COMMANDS` and persist `blocked`/`reportHash` in the release artifact ([S]).

## Evidence

Source read of RELEASE_COMMANDS + main routing ([S]); runtime nightly exit code ([R]).

## Design references

- `lat.md/validity.md#Nightly harness` (13-17) — sample counts, blocked conditions, hashed artifact.
- `lat.md/validity-evidence.md#Baselines` (7-11) — baseline regression evidence.
- `lat.md/validity.md#Publication gates` (7-11) — blocking result reaching publish decision.
- `lat.md/scripts-and-tooling.md#Calibration and release` (31-37) — release steps.
- `README.md`.
