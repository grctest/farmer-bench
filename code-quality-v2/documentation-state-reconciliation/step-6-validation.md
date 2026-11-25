# Step 6 — Validation

All commands below were run read-only against a local byte-for-byte snapshot at `/var/tmp/docstate-fb` (the workspace is a 9p mount with intermittent `EIO`; the snapshot exists solely to obtain reproducible output). The repository itself was never modified to make a command pass. Raw outputs are in [validation-evidence.md](validation-evidence.md).

## Command results

| Command | Result | Notes |
|---|---|---|
| `lat check` (MCP tool) | **FAIL / unavailable** | Returns only `Check failed`; no `lat` binary in PATH. Manual hygiene/link substitutes pass. |
| `bun --version` | `1.3.14` | Matches pinned `engines.bun` / `packageManager`. |
| `farmbench --help` | exit 0 | All 20 advertised commands listed. |
| `farmbench catalog check` | exit 0 | `catalogHash: 55ee8970…`; counts printed. |
| `farmbench smoke --seed 1` | exit 0 | `phasesAdvanced: 4`; notice says not a scored run. |
| `farmbench run --seed 1` | exit 0 | `steps: 1460` (365 days × 4 phases), no score, no archive. |
| `farmbench run --driver scripted_farm_year --seed 1` | exit 0 | `completedYears: 1`, `ticks: 1460`, score present. |
| `farmbench run --driver scripted_farm_year --seed 1 --years 2` | exit 0 | `completedYears: 2`, `ticks: 2920`; warns `scored run persistence failed: UNIQUE constraint failed: run_meta.run_id`. |
| `bun run reference:check` | exit 0 | `Reference year verified (3 seeds, 1 fields, 12 scenarios).` |
| `bun run check` | **FAIL (test stage)** | All 18 non-test gates passed; `bun test` did not complete and contains a reproducible failure. |
| Manual section hygiene (61 docs) | PASS | 0 violations. |
| Manual wiki-link continuity (2,791 links) | PASS | 0 broken links. |

## `bun run check` detail

The chain reached and passed, in order: `lint`, `file-size`, `function-size`, `types` (`tsc --noEmit`), `arch`, `orphans`, `unused-exports`, `floating-promises`, `cycles`, `catalog`, `realities:check`, `checklist:check`, `security`, `methodology:check`, `api:check`, `api:barrels`, `release-check`, `reference:check`. Representative output:

- `Checked 1833 files against the 1500-line limit (23 baselined oversized files)`
- `Function-length gate passed (595 files, 0 ratcheted exceptions).`
- `Architecture boundaries passed (291 engine file(s)).`
- `Orphan-module check passed (470 layer files).`
- `No runtime import cycles found`
- `Realities matrix is current (211 entries).`
- `Plan 14 checklist coverage: 65/65 items`
- `Security audit passed: 1708 files, 11 direct dependencies, 10 non-blocking finding(s).`
- methodology: 6 `PASS` lines, `"pass": true, "checks": 6`
- `public API manifest matches 1007 exports`; `API barrel consistency passed (1007 root, 670 engine, 160 ops exports).`
- `Release check passed.`
- `Reference year verified (3 seeds, 1 fields, 12 scenarios).`

Then `bun test` ran. It could not finish within the environment's time budget (the scripted-driver CLI test alone took >200 seconds against a 90-second test timeout), and an earlier run hit `ENOSPC` because the test suite writes to a full `/tmp` tmpfs. With `TMPDIR` redirected to a roomy filesystem, the following failure still reproduced in isolation:

```
tests/unit/zz-todo-v3-contracts.test.ts:
  expect(errors).toEqual([])
- []
+ [ "rankability: board has an entry with 1 ranked attempts; 5 are required to publish (V10)" ]
(fail) todo v3 contracts > season report leaderboard equals the CLI leaderboard from artifacts [743.69ms]
Ran 1 test across 1 file. [1381.00ms]
```

Root cause: `src/farmbench/cli/commands/leaderboard.ts:17-42,64,72` calls `warnSmallBoard(..., writeError)`; the test at `tests/unit/zz-todo-v3-contracts.test.ts:787-794` asserts the error sink is empty. This is a code/test mismatch, **not** a documentation defect; documented as an out-of-scope blocker in [findings-and-fixes.md](findings-and-fixes.md).

## Validation blockers (environment, not documentation)

- `lat check`: no `lat` CLI installed; `.opencode/plugins/lat.ts` shells out to `lat` with a 30-second timeout and swallows errors. Manual scans substitute.
- Workspace 9p mount returns intermittent `EIO` on file reads (measured ~19/30 failures reading one file), so validation used a local snapshot.
- `/tmp` tmpfs was full; test runs require `TMPDIR` on the overlay filesystem.
- Full `bun test` could not complete within the available time budget; the failing test above was reproduced individually.

No documentation edit was applied to make any check pass.
