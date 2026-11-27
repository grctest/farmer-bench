# Step 5 — Validation

Commands actually run (read-only):

| Command | Exit | Evidence |
|---|---|---|
| In-memory manifest regeneration vs checked-in file | — | `manifest identical: true`, 1,008 exports, fingerprint `f26148c93a1078292e5e2cc094985192623d04bbc98aef1472e126835c9f583b` |
| `bun run api:check` | 0 | "public API manifest matches 1008 exports" |
| `bun run api:barrels` | 0 | barrel consistency passed |
| `bun run release-check` | 0 | version anchors consistent |
| `bun run reference:check` | 0 | "Reference year verified (3 seeds, 1 fields, 12 scenarios)" |
| `bun run check` | 1 | stops at `file-size` (unrelated audit-artifact misclassification + two one-line source growths) |
| `bun run cycles` | 1 | 71-module engine cycle (separate run) |
| `node_modules/.bin/lat check` | 0 | "All checks passed in 38.0s" |
| `bun test` | terminated | SIGTERM at 600 s during `cli.test.ts`; validity suite not completed |

## Targeted test finding

`tests/unit/validity/scoring-validity.test.ts` exercises `detectAdapterDrift` (line 412) and passes conceptually, but the function has no production caller — confirmed by grep, not by a runtime probe of the leaderboard. No claim is made about an actual contaminated leaderboard artifact.

## Not performed

No manifest file was regenerated on disk, no version constant was changed, and no full test suite completed. No repository file was modified.
