# Step 6 — Validation

## Commands run (read-only; exit codes)

| Command | Exit | Evidence file |
|---|---|---|
| `bun run check` | 1 | `/tmp/opencode/farm-audit/check.log` |
| `bun run lint` | 0 | `gate-lint.log` (478 warnings, 0 errors) |
| `bun run types` | 0 | `gate-types.log` |
| `bun run arch` | 0 | `gate-arch.log` |
| `bun run orphans` | 0 | `gate-orphans.log` |
| `bun run unused-exports` | 0 | `gate-unused-exports.log` |
| `bun run floating-promises` | 0 | `gate-floating-promises.log` |
| `bun run cycles` | 1 | `gate-cycles.log` (71-module engine cycle) |
| `bun run catalog` | 0 | `catalog.log` |
| `bun run api:check` | 0 | `api-check.log` (1,008 exports match) |
| `bun run reference:check` | 0 | `reference-check.log` |
| `bun run bench:tick` | 0 | `bench-tick.log` |
| `node_modules/.bin/lat check` | 0 | "All checks passed in 38.0s"; no `lat.md/` edit made (the built-in `lat_check` tool reported only "Check failed" without diagnostics, so the CLI output is the evidence used) |

`bun run check` stops at `file-size` because of the audit-output misclassification in step 5 and two unrelated one-line source growths. `bun test` was terminated by the harness timeout (SIGTERM at 600 s) during `tests/unit/cli.test.ts`; no test failure was observed before termination. These are **environmental/parallel-work blockers**, not consequences of this audit.

## Final grep — remaining audit-folder references in production paths

Run: grep over `src scripts tests README.md CONTRIBUTING.md lat.md` (excluding cache/plans/deferred).

Remaining hits (verbatim locations):

```
src/farmbench/runner/lifecycle-drivers-environmental.ts:1462  sales-prompts/59-65
scripts/check-file-length.ts:24,27,30                          agent-readiness/, agent-sales-readiness/, testing-readiness/
lat.md/agent-readiness.md:41,57,59,63,65,69,71,121             prompt folders / audit output folders
lat.md/testing-readiness.md:5,9                                testing_prompts/, prompt_results/testing-readiness/
lat.md/flowers.md:55                                           sales-prompts/59-65
```

**Zero references cannot be claimed in this analysis-only pass.** The step-3 proposals remove all six groups; after they are implemented the same grep should return only the concept-level words "readiness" and "scenario" with no folder paths. No repository file was modified to force a check to pass.
