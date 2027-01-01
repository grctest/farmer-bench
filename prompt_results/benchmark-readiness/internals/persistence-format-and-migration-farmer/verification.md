# Verification — persistence format and migration

Re-verification after implementation (2026-12-31).

## Commands run

| Command | Exit | Result |
| --- | --- | --- |
| `bun test tests/unit/persistence/run-store.test.ts` (baseline before fixes) | 1 | 7 pass / 6 fail — 4 migration `user_version` 12-vs-13, opening mark mismatch, process-kill empty stdout |
| `bun test tests/unit/persistence/run-store.test.ts` (after fixes) | 0 | 13 pass / 0 fail, 66 expect() calls |
| `bun test tests/unit/persistence/run-store.test.ts -t "scores from the immutable opening&#124;recovers committed state&#124;persists and restores grid snapshots&#124;migrates"` | 0 | 7 pass / 0 fail (targeted re-run of the changed tests) |
| `bunx biome check tests/unit/persistence/run-store.test.ts lat.md/persistence-formats.md lat.md/persistence.md` | 0 | Checked 3 files, no fixes applied |
| `bunx lat check` | 1 | 287 pre-existing errors elsewhere in the repo; zero errors mention `lat.md/persistence-formats.md` or `lat.md/persistence.md` and no dangling link was introduced |

## Ad-hoc probes (temp files, not committed)

- Opening-mark probe (`/tmp/opening-probe.ts`):
  - `computeNav(buildStartingState(catalog))` = 22,137,700
  - `computeNav(opening, undefined, opening)` = 22,178,500 = `navSnapshot(opening).holdingCents` = `scoreFarmRun(opening, opening).opening.total`
  - Conclusion: `scoreFarmRun` carries the opening herd at its opening book value via the opening-state baseline (matching `navSnapshot`'s default); the earlier test expectation used a baseline-free `computeNav` and was stale.
- Process-kill child probe (`/tmp/killprobe.ts`):
  - `Bun.spawn([bun, '-e', script], { stdout: 'pipe' })` where the script calls `process.stdout.write` fails with `EPERM: operation not permitted, write`; `console.log('committed')` arrives on the pipe (`/tmp/spawnprobe.ts`).
- Process-kill terminal probe (`/tmp/kill-terminal-probe.ts`):
  - `scoreFarmRun(initial, checkpoint, 'interrupted').terminal.total` = 17,438,695 = `navSnapshot(checkpoint, initial, 'interrupted').forcedCents`; `forcedLiquidationNav(checkpoint)` = 17,397,895 (baseline-free, not the scored basis).

## Tests not re-run

No source code under `src/` was changed, so the other persistence suites (`persisted-json-boundaries`, `run-directory`, `migration-verification`, `snapshot-watermark`, `integrity`, `transcript-evidence`, `archive`, `verify-bundle`, `run-manager`, `run-manifest`) were not re-run; their last recorded results in stage 11 were all passing. No golden/reference artifacts were touched.
