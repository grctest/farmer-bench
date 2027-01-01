# CLI verify-and-archive round-trip farmer — audit report

Lens: the CLI can inspect, replay, archive, export/import and verify a run without creating side effects, with the documented exit codes and round-trip digests.

## Documents

| Stage | Document |
| --- | --- |
| 1. Catalog and smoke | [01-catalog-and-smoke.md](01-catalog-and-smoke.md) |
| 2. Report and leaderboard | [02-report-and-leaderboard.md](02-report-and-leaderboard.md) |
| 3. Replay frames/timeline | [03-replay-frames-timeline.md](03-replay-frames-timeline.md) |
| 4. Replay diff/resume | [04-replay-diff-resume.md](04-replay-diff-resume.md) |
| 5. Replay probe | [05-replay-probe.md](05-replay-probe.md) |
| 6. Archive | [06-archive.md](06-archive.md) |
| 7. Export/import | [07-export-import.md](07-export-import.md) |
| 8. Verify | [08-verify.md](08-verify.md) |
| 9. Compare | [09-compare.md](09-compare.md) |
| 10. Single-run guard | [10-single-run-guard.md](10-single-run-guard.md) |
| 11. Exit codes | [11-exit-codes.md](11-exit-codes.md) |
| 12. Evidence | [12-evidence.md](12-evidence.md) |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The archive → export → verify → import → verify round-trip is live and preserves the `roundTripDigest` exactly. Read-only commands do not create a database, a tampered artifact fails with exit 1, and argument errors exit 2. All audit gaps are now closed: `replay --probe` is reachable from the CLI router, `compare-archives` exits 1 when bundles differ, `verify-run` surfaces typed `MANIFEST_*`/`ARCHIVE_*` codes instead of a generic message, and the run-database path is joined portably. See [findings-and-fixes.md](findings-and-fixes.md) for per-finding implementation status and [verification.md](verification.md) for the exact commands run.

## Method

- Read `lat.md/cli-commands.md`, `lat.md/cli-and-operations.md#Archive and verification commands`, `#Verification depth`, `lat.md/persistence-formats.md#Archives and bundles`, `lat.md/validity-evidence.md#Archive and drift comparison`, root `README.md`.
- Traced `src/farmbench/cli.ts`, `src/farmbench/cli/with-single-run.ts`, `src/farmbench/cli/commands/*.ts`.
- Built a minimal scored fixture run (fixed seed, in-process `createRun`/`finishRun`, no live provider) and exercised the real CLI commands with isolated `/tmp` paths.

