# Stage 7 - Release wiring

Question: does `runReleaseWorkflow` actually run the nightly gate, or only check that a script named `validity:gates` exists?

## What works

`RELEASE_COMMANDS` contains a real `nightly-gate` entry running `bun run validity:gates -- --nightly --require-minimums --out dist/nightly-report.json` (`scripts/release.ts:171-182`). `runReleaseWorkflow` executes the commands in order and breaks on the first nonzero exit (`release.ts:290-299`), so a blocked nightly gate stops the release. `writeReleaseJson` records the nightly `blocked`/`reportHash` in `dist/release.json` (`release.ts:507-514`). The workflow is reachable via `package.json:45` (`release`) and `main` (`release.ts:561`).

## What is broken

The nightly step does not pass `--master-seed` (so it uses `'nightly'`, `scripts/validity-gates.ts:178`) and does not pass `--check`, so it cannot detect drift relative to a previous artifact - only absolute failures. It also runs after `validity-publish`, so a run can be "publishable" before the nightly gate has run; the release still fails overall, but `dist/release.json` can be written with `publishable: true` and `nightly.blocked: true` (release.ts:459-514 writes whenever the collection is publishable, regardless of `result.ok`).

## Fix

Pass `--check <baseline>` and `--master-seed` from the release step, and move the nightly gate before the publish step (or include `nightly.blocked` in the `publishable` computation).

Runtime: not re-probed.
