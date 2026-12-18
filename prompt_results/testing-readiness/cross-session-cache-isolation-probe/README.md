# Cross-session cache-isolation probe - testing-readiness record

Prompt: `prompts/testing_prompts/59-cross-session-cache-isolation-probe.md`.

Lens: two concurrent seeded sessions must not share module-level caches or memoized
rollups. Identical seeds must still reproduce identical hashes and different seeds must
not see a stale cached value. Persona: an operator running two interleaved sessions on
seeds `1` and `2`; no live model provider was invoked.

**Verdict: PASS WITH NOTES.** The surfaces the prompt names are isolated: each
`createSession` call owns a distinct `GridWorld` with its own `RollupCache`, zone
means are keyed by cache scope plus grid identity, geometry, strip set and dirty
version, and dirty bumps drop entries instead of serving stale values. Canonical
hashing is uncached, and the cached serializer is a `WeakMap` under an opt-in
verification mode. Same-seed runs in one process reproduced identical state hashes
after a phase tick; seed 2 diverged. One high-severity leak remains: the pending
zone-commit deltas that `crop-zone-commit` queues are still process-global and are
drained by any world ticking the same field id (F1). Direct engine callers without a
`GridWorld` also share a mutable default grid store (F2), and a lens-seed memo is
unbounded and keyed by seed alone (F3).

## Technical result

- **Grid-world isolation**: `createSession` creates `createGridWorld()` per session
  (`src/farmbench/runner/dispatcher.ts`, 431); tool context passes
  `gridWorld`/`rollupCache` (1546-1547). Runtime probe: two worlds had different store
  objects and rollup scopes (`world-2`, `world-3`).
- **Rollup memoization**: `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean`
  keys on `[scope, gridIdentity:fieldId:geometry, zoneId, layer, strips, version]`
  (125-170). A mutation cached in world A was not returned in world B; a dirty bump
  forced a recompute in A.
- **Dirty invalidation**: `#markRollupDirty` clears entries and bumps the version (79-85);
  `#notifyZoneCommits` bumps every live cache (210-214) - conservative, never stale.
- **Registry memoization**: the tool registry is immutable (`src/farmbench/tools/registry.ts`),
  catalog bundles are frozen and content-fingerprinted (`src/farmbench/catalog/loader.ts`),
  and the dispatcher's `snapshotCache`/`toolNameCache` live on each `ToolSession`
  (`src/farmbench/runner/dispatcher.ts`, 304-317, 489-501, 675-694, 1728-1740).
- **Determinism**: two seed-1 runs ticked once in one process produced the same
  `stateHash` (`5ac4b658...`); a seed-2 run produced a different one (`e69b87ac...`).
- **Archives stay comparable**: `src/farmbench/validity/bundles.ts#compareRunArchives`
  diffs manifests by path/size/hash without executing either run; `identical`
  additionally requires the same run id and root hash.

## Economic result

Not a cash metric. The comparability result is that identical seeds reproduce hashes
and different seeds diverge, so leaderboard comparisons are not contaminated by memo
caches. F1 is the exception with scoring relevance: a leaked zone delta changes a
session's raster N/P/K/pH/spray deposit, which reaches NAV through grid quality, so
two concurrent sessions could score each other's field work.

## Documents

| # | Cache surface | Document | Headline |
|---|---|---|---|
| 1 | Grid world and rollup cache | [01-grid-world-and-rollup-cache.md](01-grid-world-and-rollup-cache.md) | Per-session world and scope; identity+version key; dirty invalidation. |
| 2 | Process-global maps | [02-process-global-maps.md](02-process-global-maps.md) | Pending zone deltas leak across worlds; default store keyed by seed only. |
| 3 | Determinism and archives | [03-determinism-and-archives.md](03-determinism-and-archives.md) | Memo-only caches; same-seed hash equality; archive comparison. |

## Evidence labels

- **source-verified** - `src/farmbench/engine/spatial/grid-tick.ts`,
  `src/farmbench/engine/spatial/parallel/rollup-cache.ts`,
  `src/farmbench/engine/crop-zone-commit.ts`,
  `src/farmbench/runner/dispatcher.ts`, `src/farmbench/core/canonical.ts`,
  `src/farmbench/core/rng.ts`, `src/farmbench/runner/scenario-library.ts`,
  `src/farmbench/validity/bundles.ts`.
- **runtime-probed** - `/tmp/opencode/cache-isolation-probe.ts` and
  `/tmp/opencode/determinism-probe.ts` against the current source. See
  [verification.md](verification.md).
- **committed-artifact** - `lat.md/spatial-internals.md`,
  `lat.md/spatial-realism.md#Parallel determinism and caching`,
  `lat.md/design-decisions.md#Immutable state` and `#Resource discipline`,
  `lat.md/runner-internals.md#Observation and result caching`,
  `lat.md/validity.md`, root `README.md`.

See [findings-and-fixes.md](findings-and-fixes.md).
