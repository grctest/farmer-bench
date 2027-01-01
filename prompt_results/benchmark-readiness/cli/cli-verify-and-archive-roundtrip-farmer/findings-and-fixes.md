# Findings and fixes — CLI verify-and-archive round-trip farmer

Severity: P0 blocks correctness, P1 misses a documented guarantee, P2 hardening.

## F1 (P1) — `replay --probe` is unreachable from the CLI
- **Where**: `src/farmbench/cli/commands/replay.ts#runReplay` gates the probe on `process.argv.includes('--probe')`; `src/farmbench/cli.ts` parses only `--frames/--resume/--offset/--limit/--until-day/--strict` and rejects any other flag via `flags.length !== 0`.
- **Live-caller chain**: `runCli(['replay', dir, '--probe'])` → router fails before calling `runReplay`.
- **Observed**: `replay /tmp/fb-cli/run --probe` → exit 2, `replay requires exactly one run directory`.
- **Fix**: parse `--probe` in the router, pass `probe: true` into `runReplay`, reject incompatible combinations, and remove the `process.argv` check. Add `--probe` to `HELP`.

## F2 (P1) — `verify-run` hides the typed mismatch code for archive/manifest failures
- **Where**: `src/farmbench/cli/commands/verify-run.ts#runVerifyRun` prints `Run archive or state manifest verification failed.` when `!manifestOk || !archiveOk`; only `PersistedDataError` prints `${error.code}: ...`.
- **Observed**: tampered run → exit 1 with the generic message; no `ROW_HASH_MISMATCH`/`STATE_HASH_MISMATCH`/`ARCHIVE_*` code.
- **Fix**: make `verifyRunManifest`/`verifyRunArchiveManifest` report a typed reason (or throw typed errors) and print the code in that branch.

## F3 (P2) — `compare-archives` exits 0 when bundles differ
- **Where**: `src/farmbench/cli/commands/compare-archives.ts#runCompareArchivesCommand` always `return 0` after printing; `ok` is `comparison.identical`.
- **Fix**: return 1 when `!comparison.identical` (or add `--fail-on-difference`) so drift is scriptable.

## F4 (P2) — `resolveRunDbPath` concatenates paths
- **Where**: `src/farmbench/cli/with-single-run.ts#joinRunDb` returns `${root}/run.sqlite`.
- **Fix**: use `node:path` `join` for portability; no behavioural issue on Linux.

## F5 (P2) — `runReplayResume` single-snapshot case exits 2
- **Where**: `src/farmbench/cli/commands/replay.ts#runReplayResume`; documented, but a resume on an uncommitted/new run is indistinguishable from a usage error.
- **Fix**: keep exit 2 (documented) or add a distinct message; not a defect.

## Checks that could not run
- `leaderboard` against a real sealed season manifest was not executed (requires a persisted season directory); `report` and all archive/verify/replay commands were exercised on a fixture run.
- `replay --resume --strict` and `--diff` require a multi-snapshot run; the single-snapshot fixture only exercised argument validation. No live model provider was invoked.


## Implementation status

### F1 (P1) — `replay --probe` is unreachable from the CLI
- **Status**: Implemented and verified.
- **Files/symbols changed**: `src/farmbench/cli.ts#runCli` (parses `--probe`, builds `probe: true`, rejects `--probe` combined with `--frames`/`--resume` with exit 2, adds usage lines and help); `src/farmbench/cli/commands/replay.ts#runReplay` (uses `options.probe` and no longer reads `process.argv`), `src/farmbench/cli/commands/replay.ts#runReplayResume` (removed the remaining `process.argv` fallback for `--strict`).
- **Evidence**: `bun test tests/unit/cli.test.ts -t "replay --probe|archives and verifies a scored run"` — `CLI > replay --probe is reachable from the router and rejects bad combinations` passes (exit 0, `equal: true`; `--probe --frames` exits 2).
- **Behaviour change**: `--probe` now routes directly; process-global argv sniffing is gone.

### F2 (P1) — `verify-run` hides typed mismatch codes
- **Status**: Implemented and verified.
- **Files/symbols changed**: `src/farmbench/persistence/run-manifest.ts#verifyRunManifestDetailed` (new typed result: `MANIFEST_MISSING`/`MANIFEST_INVALID`/`MANIFEST_MISMATCH`/`STATE_INVARIANT_FAILED`; `verifyRunManifest` delegates); `src/farmbench/persistence/archive.ts#verifyRunArchiveManifestDetailed` (new typed result: `ARCHIVE_MISSING`/`ARCHIVE_INVALID`/`ARCHIVE_MISMATCH`; `verifyRunArchiveManifest` delegates); `src/farmbench/cli/commands/verify-run.ts#runVerifyRun` (prints every failing code instead of a generic line).
- **Evidence**: `bun test tests/unit/cli.test.ts -t "replay --probe|archives and verifies a scored run"` asserts `ARCHIVE_MISMATCH` after adding `unexpected.txt` and `MANIFEST_MISMATCH` after tampering `manifest.json` (and re-sealing only the archive). `bun test tests/unit/persistence/run-manifest.test.ts` (6 pass) confirms the boolean `verifyRunManifest` contract is unchanged.
- **Behaviour change**: stderr now starts with the typed code; scripts matching the old generic sentence must match the code instead.

### F3 (P2) — `compare-archives` exits 0 when bundles differ
- **Status**: Implemented and verified.
- **Files/symbols changed**: `src/farmbench/cli/commands/compare-archives.ts#runCompareArchivesCommand` returns `comparison.identical ? 0 : 1`.
- **Evidence**: the same CLI test now exports a second bundle after adding `candidate-extra.txt` and asserts `compare-archives bundle candidate` exits 1 with `{ identical: false }`; identical comparison still exits 0.
- **Behaviour change**: non-identical comparison is now a scriptable failure.

### F4 (P2) — `resolveRunDbPath` concatenates paths
- **Status**: Implemented and verified.
- **Files/symbols changed**: `src/farmbench/cli/with-single-run.ts#joinRunDb` uses `node:path` `join`.
- **Evidence**: `bun test tests/unit/cli/with-single-run.test.ts` (2 pass). No Linux behaviour change.

### F5 (P2) — `runReplayResume` single-snapshot case exits 2
- **Status**: Already correct and verified (no change). The report itself marked this documented behaviour, not a defect.
- **Evidence**: `src/farmbench/cli/commands/replay.ts#runReplayResume` reports `replay --resume has no committed snapshot before the verification target to replay from` and returns 2 when there is no earlier frame.

### Verification notes
- No golden/reference numerical artifacts were touched; comparability is unaffected.
- `bunx biome check` on all touched TS files: exit 0, one pre-existing `noShadow` warning at `src/farmbench/persistence/archive.ts:622` (unrelated helper).
- `bunx lat check`: the repository has 289 pre-existing errors; filtering for the modified sections/symbols (`cli-commands`, `cli-and-operations`, `verifyRunManifestDetailed`, `verifyRunArchiveManifestDetailed`) produced no matches, i.e. the edited docs introduced no new errors.
- Unrelated pre-existing failures observed in the broader `tests/unit/cli.test.ts` run: version assertion expects `0.1.0` while `src/farmbench/version.ts` is `0.1.1`, and the scripted farm-year/years tests fail under the read-only environment (`EROFS ... ~/.local/share/farmbench`) or with `FROST_RISK`. Per scope, these were not changed.
