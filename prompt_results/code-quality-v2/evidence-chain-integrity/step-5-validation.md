# Step 5 — Validation

Commands actually run (read-only):

| Command | Exit | Evidence |
|---|---|---|
| `bun -e` probe: `attemptContentHash` sensitivity | — | `latency ignored: true`; `warnings included: true`; `with wallclock paths differ: true` with hashes `6b134899…`, `5e439a01…`, `5c4004fd…` |
| `bun -e` probe: `evaluateValidityGates` with v3 evidence and no verifier | — | `V3 … pass:false, "failed archives (verifier missing): r1"` |
| `bun run reference:check` | 0 | "Reference year verified (3 seeds, 1 fields, 12 scenarios)" |
| `bun run check` | 1 | stops at `file-size` (unrelated audit-artifact misclassification + two one-line source growths) |
| `bun run api:check` | 0 | 1,008 exports match |
| `node_modules/.bin/lat check` | 0 | "All checks passed in 38.0s" |
| `bun test` | terminated | SIGTERM at 600 s during `cli.test.ts`; golden/gate suites not completed |

## Not performed

No full season run, no archive write/verify cycle, and no golden fixture regeneration — all would write artifacts outside the assigned output folders. No hash is claimed to be byte-identical after a proposed change, because no change was applied. The reference-year and API checks establish that the current tree is at a stable baseline.

No repository file was modified.
