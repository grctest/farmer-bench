# Step 5 — Validation

Commands actually run:

| Command | Exit | Evidence |
|---|---|---|
| In-memory seed-1 probe (two `createRun`s; `createSession` mutation) | — | `two seed-1 runs byte-identical: true`; `createSession mutates run.state: true` |
| In-memory night-close raw vs 6-dp probe (1/2/4/8 workers) | — | see `step-4-sharded-vs-inline-close.md` |
| `bun run check` | 1 | stops at `file-size` (unrelated audit-artifact misclassification + two one-line source growths) |
| `bun run types` | 0 | `gate-types.log` |
| `bun run arch` | 0 | `gate-arch.log` |
| `bun run reference:check` | 0 | `reference-check.log` — "verified (3 seeds, 1 fields, 12 scenarios)" |
| `bun run cycles` | 1 | 71-module engine cycle (separate run) |
| `node_modules/.bin/lat check` | 0 | "All checks passed in 38.0s" |
| `bun test` | terminated | SIGTERM at 600 s during `cli.test.ts`; determinism/golden suites not completed |

## Not performed

- No repeated *full-season* seed run (would write run artifacts outside the assigned output folders).
- No live provider interleaving test (requires operator authorization).
- No transcript-duplication injection test; the arithmetic was verified by source reading only.

These limits are stated explicitly; no result above is extrapolated into a claim that was not probed. No repository file was modified.
