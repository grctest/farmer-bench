# Stage 1 - Orientation

## What the docs promise

- `lat.md/season-workflows.md#Reports`: "Leaderboards and reports rank only
  rankable manifests and carry validity evidence." `buildSeasonLeaderboard`,
  `buildSeasonReport`, `collectSeasonEvidence` and `writeSeasonReport` are the
  named path.
- `lat.md/scripts-and-tooling.md#Calibration and release`: `runReleaseWorkflow`
  runs `RELEASE_COMMANDS` in a fixed order, including `validity:gates
  --collect`, `farmbench publish --evidence` and the nightly gate; `dist/release.json`
  records checks and validity/nightly results.

## Command surface the agent/operator sees

- CLI: `farmbench validity` and `farmbench publish` (`src/farmbench/cli.ts:47-48`,
  275-306); `publish` is a dry run that emits no artifact.
- Scripts: `bun run validity:gates -- ...` modes `--self-check`, `--nightly`,
  `--profile`, `--collect` (`scripts/validity-gates.ts:54-96`).
- Release: `bun scripts/release.ts` (or `bun run release`) executes
  `runReleaseWorkflow`.

## Preconditions

A clean git revision, a readable `bun.lock`, a valid `release-manifest.json`,
and (for the validity step) `dist/validity-evidence-input.json` plus operator
external evidence.
