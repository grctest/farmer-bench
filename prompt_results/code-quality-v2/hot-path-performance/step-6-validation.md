# Step 6 — Validation (baseline, analysis-only)

Commands actually run, with exit codes and captured logs:

| Command | Exit | Evidence |
|---|---|---|
| `bun run bench:tick` | 0 | `/tmp/opencode/farm-audit/bench-tick.log` |
| `bun run check` | 1 | `check.log` — stops at `file-size` (audit artifacts under `prompt_results/` + two unrelated one-line source growths) |
| `bun run lint` | 0 | `gate-lint.log` (warnings only) |
| `bun run types` | 0 | `gate-types.log` |
| `bun run arch` | 0 | `gate-arch.log` |
| `bun run api:check` | 0 | `api-check.log` — 1,008 exports match |
| `bun run api:barrels` | 0 | `gate-api-barrels.log` |
| `bun run catalog` | 0 | `catalog.log` — catalog hash `e0adb84b…` |
| `bun run cycles` | 1 | `gate-cycles.log` — 71-module engine import cycle |
| `bun run reference:check` | 0 | `reference-check.log` |
| `node_modules/.bin/lat check` | 0 | "All checks passed in 38.0s" |
| `bun test` | terminated | SIGTERM at 600 s during `tests/unit/cli.test.ts`; no failure observed before termination |

## Golden / determinism tests

Not run to completion in this pass (harness timeout). The relevant suites are `tests/golden`, `tests/unit/parallel-determinism.test.ts`, `tests/unit/parallel-rollup-cache.test.ts`, `tests/unit/zz-todo-v3-contracts.test.ts`; they are listed as the required equivalence gate in `step-4-equivalence-proof.md`. No test result is claimed here that was not observed.

## Source-anchored behavior probes

- `canonicalHashCached` is a pass-through (source read, lines 53-55) — no after-benefit can be claimed.
- `get_observation` calls `buildObservation` directly at `tools/registry/observe.ts:310` — cache bypass confirmed in source.
- `createSession` mutates `run.state.extendedSystems` in place at `runner/dispatcher.ts:374-385` — precondition blocker for O1 confirmed in source.

## Blockers

Full `bun run check` and full `bun test` could not complete. These are environment/parallel-work issues, not caused by this read-only audit. No repository file was modified to make any gate pass.
