# Step 6 — Validation (evidence attachment)

All commands below were actually run (runtime-probed); no repository file was changed to make a gate pass.

```
$ bun run floating-promises   EXIT=0   No floating promises found
$ bun run types               EXIT=0
$ bun run lint                EXIT=0   (478 warnings, 3 infos)
$ bun run check               EXIT=1   (file-size baseline drift, before cycles)
$ bun run cycles              EXIT=1   (71-module engine SCC)
$ bun run golden              EXIT=0
$ bun run reference:check     EXIT=0
$ ./node_modules/.bin/lat check
                              EXIT=0   All checks passed in 33.0s
$ bun test tests/unit/providers/session-day-loop.test.ts tests/unit/season/concurrency.test.ts
  8 pass, 0 fail (5.35s)
$ bun test tests/unit/persistence/persisted-json-boundaries.test.ts tests/unit/runner/invoke-batch-rollback.test.ts tests/unit/tools/boundary.test.ts
  31 pass, 0 fail (19.20s)
```

The full `bun test` attempt was terminated at 600 s with 10 captured failures (missing `plan-prompt/**` fixtures and an `anti-mint` 5 s timeout) — no full-suite green result is claimed.

## Blocker

A green `bun run check` could not be produced without modifying forbidden files; the floating-promise, type, lint and targeted test gates are green and are used as the async-correctness evidence.
