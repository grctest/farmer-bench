# Step 4 — Hide internals

**Source-verified**:

- `src/farmbench/index.ts` exports only `./public/*.ts` — no direct `engine/`, `runner/`, `season/`, `tools/`, `persistence/`, `validity/`, `core/`, `catalog/`, `providers/` path.
- All 19 `public/*.ts` files use **named** re-exports (verified by grep); no `export * from '../<internal-dir>/*.ts'` exists in a public barrel. The only `export *` chains are barrel-to-barrel (`index.ts` → `public/*`, `public-engine.ts` → engine facets, `ops-surface.ts` → ops facets, `public/runner.ts` → `ops-runner.ts`).
- Manifest grep for `ProviderSemaphore`, `commitSessionPhase`, `attemptContentHash`, `canonicalStringifyCached`, `sharedAjv`: no matches — internal primitives stay out of the published name set.
- `scripts/check-architecture.ts` (exit 0) and `bun run unused-exports` (exit 0) provide supporting static checks.

## Intentional internal-only APIs

`cachedObservation` is exported from `engine/observe.ts` but **not** listed in `public/engine-core.ts` (which exports `buildObservation`, `observationDelta` only). That is consistent with curation; the hot-path audit proposes making the tool use it internally, not publishing it.

## Verdict

No internal leak found. No fix proposed. A future barrel change should preserve named re-exports rather than adding deep `export *`.
