# 02 — Command exposure

## Question

Are the release commands registered and routed from a `--seed 1` run?

## What is registered

- `package.json` scripts: `release` → `bun run scripts/release.ts`,
  `validity:gates` → `bun run scripts/validity-gates.ts`,
  `calibration:report` → `bun run scripts/calibration-report.ts`.
- `scripts/release.ts#RELEASE_COMMANDS`
  ([scripts/release.ts:116](/workspace/farmer-bench/scripts/release.ts:116)) is a
  fixed ordered list ending with `calibration-report`, `validity-gates`,
  `validity-publish` (`farmbench publish --evidence ...`), `nightly-gate`,
  `reference-check`, `golden`, `cli-help`, and `smoke --seed 1`.
  Its live callers are `runReleaseWorkflow` (`for (const step of RELEASE_COMMANDS)`
  at [scripts/release.ts:295](/workspace/farmer-bench/scripts/release.ts:295))
  and `runReleaseCheck` (`scripts/release-check.ts:84`); the script's own
  `import.meta.main` block calls `runReleaseWorkflow`
  ([scripts/release.ts:575](/workspace/farmer-bench/scripts/release.ts:575)).
  So the constant is not dead.
- `farmbench --help` (probed) lists `season`, `validity` and `publish`, and
  `farmbench season --help` (from `SEASON_HELP` in
  [src/farmbench/season/cli.ts](/workspace/farmer-bench/src/farmbench/season/cli.ts))
  documents `farmbench season evidence [--dominance-seeds <n>] [--out <path>]`.

## Routing

- `farmbench publish` and `farmbench validity` are routed by
  [src/farmbench/cli.ts:276](/workspace/farmer-bench/src/farmbench/cli.ts:276)
  into `evaluatePublicationGate` (`validity/publish-gate.ts:86`); `publish`
  is the same gate with a different output envelope and exit code 1 on refusal.
- `farmbench season evidence` is routed by `runSeasonCli` →
  `runSeasonEvidenceCli` ([src/farmbench/season/cli.ts:515](/workspace/farmer-bench/src/farmbench/season/cli.ts:515)).
- `runReleaseWorkflow` includes the `--seed 1` smoke step at the end, but the
  workflow cannot reach it in this tree:

## What is broken

1. **`calibration-report` release step cannot run (runtime-probed).**
   `RELEASE_COMMANDS` passes `--report-only --evidence-out dist/calibration-evidence.json`
   ([scripts/release.ts:128](/workspace/farmer-bench/scripts/release.ts:128)),
   which `calibration:report` rejects:
   `bun run calibration:report -- --report-only --evidence-out /tmp/rps-probe/cal8.json`
   → exit 1, `--report-only is for console inspection and cannot write --evidence-out evidence`.
   This aborts `runReleaseWorkflow` (`blockedBy = 'calibration-report'`) before
   `validity-gates`, `validity-publish`, the nightly gate, or the `--seed 1`
   smoke ever execute.
2. **The release workflow is also gated by a dirty working tree check**
   (`readRevision` in `scripts/release.ts#runReleaseWorkflow`), so a probe run
   from this workspace (which has unrelated deleted `frontend_reports/*`) would
   fail earlier still. That check is intentional; it means the workflow can
   only be exercised from a clean commit.

## Fixes

- Remove `--report-only` from the `calibration-report` step (the comment says
  the V8 red verdict should be recorded, which needs the evidence file), or
  make `--report-only` compatible with `--evidence-out` in
  [scripts/calibration-report.ts:1498](/workspace/farmer-bench/scripts/calibration-report.ts:1498).
- After that fix, exercise `bun run release` from a clean worktree and record
  the observed `blockedBy` at the validity steps.

## Status

- Evidence class: `runtime-probed` (help output + calibration step exit 1) +
  `source-verified` (`RELEASE_COMMANDS` callers)
- Outcome: commands are registered and routed; the release chain is exposed
  but stops before the validity/publication steps

