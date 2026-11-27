# Step 6 — Validation

Commands actually run (read-only):

| Command | Exit | Evidence |
|---|---|---|
| `bun run api:check` | 0 | `public API manifest matches 1008 exports` |
| `bun run api:barrels` | 0 | `API barrel consistency passed` |
| In-memory manifest regeneration vs checked-in file | — | `manifest identical: true`, 1,008 exports, fingerprint `f26148c93a1078292e5e2cc094985192623d04bbc98aef1472e126835c9f583b` |
| `bun run types` | 0 | `gate-types.log` |
| `bun run arch` | 0 | `gate-arch.log` |
| `bun run unused-exports` | 0 | `gate-unused-exports.log` |
| `bun run release-check` | 0 | `gate-release-check.log` |
| `bun run check` | 1 | stops at `file-size`; unrelated audit-artifact misclassification + two one-line source growths |
| `bun run cycles` | 1 | 71-module engine import cycle (run separately) |
| `node_modules/.bin/lat check` | 0 | "All checks passed in 38.0s" |
| `bun test` | terminated | SIGTERM at 600 s during `tests/unit/cli.test.ts` |

## Verdict from validation

The public surface is internally consistent at this commit: root manifest, engine barrels, and ops-vs-root containment all pass. Docs are stale in three places and the ops gate is one-way; both are reviewability issues, not consumer-visible regressions. No source or generated file was edited to produce these results.
