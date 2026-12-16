# Cross-session cache-isolation probe - testing-readiness record

Prompt: `prompts/testing_prompts/59-cross-session-cache-isolation-probe.md`.

Lens: two concurrent seeded sessions must not share module-level caches or memoized rollups. Persona: an operator running two interleaved sessions on seeds `1` and `2`; no live provider was invoked.

**Verdict: PASS WITH NOTES.** Session-scoped caches are isolated and rollup memoization is world-scoped and version-keyed. But several module-level mutable maps remain process-global: the pending zone-commit deltas (drained by field id, not by session), the default grid store (keyed only `seed::fieldId`), and the lens-seed profitability cache (keyed only by seed).

## Documents

| # | Cache surface | Document | Headline |
|---|---|---|---|
| 1 | Grid world and rollup cache | [01-grid-world-and-rollup-cache.md](01-grid-world-and-rollup-cache.md) | Per-session world; `world-N` scope; dirty-version invalidation. |
| 2 | Process-global maps | [02-process-global-maps.md](02-process-global-maps.md) | Pending zone deltas and the default grid store are shared. |
| 3 | Determinism | [03-determinism.md](03-determinism.md) | Content-keyed caches are memo-only; same seed reproduces hashes. |

## Evidence labels

- **source-verified** - `src/farmbench/engine/spatial/grid-tick.ts`, `spatial/parallel/rollup-cache.ts`, `runner/dispatcher.ts`, `core/canonical.ts`, `core/rng.ts`, `runner/scenario-library.ts`, `validity/bundles.ts`.
- **committed-artifact** - `lat.md/spatial-internals.md`, `lat.md/spatial-realism.md#Parallel determinism and caching`, `lat.md/design-decisions.md#Resource discipline`, `lat.md/validity.md`.

See [findings-and-fixes.md](findings-and-fixes.md).
