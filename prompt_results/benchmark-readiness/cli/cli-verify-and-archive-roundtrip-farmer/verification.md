# Verification — CLI verify-and-archive round-trip farmer

All commands below were run from `/workspace/farmer-bench` on the current tree after the fixes.

## Targeted tests

| Command | Result | Evidence |
| --- | --- | --- |
| `bun test tests/unit/cli.test.ts -t "replay --probe\|archives and verifies a scored run"` | PASS (exit 0) | 2 pass, 12 filtered out. `replay --probe is reachable from the router and rejects bad combinations` (probe exit 0 with `equal: true`; `--probe --frames` exit 2); `archives and verifies a scored run using its stored run ID` asserts `compare-archives` identical exit 0, differing bundle exit 1 with `identical: false`, `verify-run` exit 1 with `ARCHIVE_MISMATCH` and `MANIFEST_MISMATCH`, plus existing round-trip checks. |
| `bun test tests/unit/persistence/run-manifest.test.ts` | PASS (exit 0) | 6 pass, 13 expect calls. Confirms `verifyRunManifest` boolean contract is unchanged after the detailed-result refactor. |
| `bun test tests/unit/cli/with-single-run.test.ts` | PASS (exit 0) | 2 pass, 6 expect calls. Confirms read-only open, single-run guard, and path joining. |

## Lint / docs checks

| Command | Result | Notes |
| --- | --- | --- |
| `bunx biome check src/farmbench/cli.ts src/farmbench/cli/commands/replay.ts src/farmbench/cli/commands/verify-run.ts src/farmbench/cli/commands/compare-archives.ts src/farmbench/cli/with-single-run.ts src/farmbench/persistence/run-manifest.ts src/farmbench/persistence/archive.ts tests/unit/cli.test.ts` | exit 0 | One pre-existing warning: `noShadow` at `src/farmbench/persistence/archive.ts:622` (unrelated `assertRegularExtractedFiles` helper). |
| `bunx lat check` | exit 1 (289 pre-existing errors) | Filtering the output for `cli-commands`, `cli-and-operations`, `verifyRunManifestDetailed`, `verifyRunArchiveManifestDetailed` returned no matches, so the edited docs introduced no new lat errors. |

## Observed limitations (pre-existing, unrelated to this report)

A full `bun test tests/unit/cli.test.ts` run hit failures outside this report's scope:

- `prints help and version`: test expects `0.1.0` while `src/farmbench/version.ts` exports `0.1.1`.
- `runs the dispatcher no-op driver by default...` and related run commands: `EROFS: read-only file system, mkdir '/home/opencode/.local/share/farmbench'`.
- `runs the scored scripted farm-year driver`: `scripted planting failed: FROST_RISK`.

These were left untouched. The targeted tests directly covering the changed behavior pass.
