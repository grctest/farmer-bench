# Cross-session cache-isolation probe

> Audit-only test strategy. Nothing here changes source, catalogs, config or `lat.md`.

## What was asked

Run two seeded sessions interleaved: prime a zone-mean or registry cache in one session, then read the
corresponding value in another session with a different grid and catalog input. Verify that cached values are keyed
by session state, that identical seeds reproduce bit-identical hashes, and that no memoized object is shared.

## Overall verdict: **Partially functional**

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (re-verified, unchanged).

The session path is correctly isolated, source-verified:

- Each session owns a grid world with its own roll-up cache
  ([[src/farmbench/runner/dispatcher.ts#createSession]] line 399 creates a `GridWorld`; the cache comes from
  [[src/farmbench/engine/spatial/grid-tick.ts#createGridWorld]]).
- Every cache gets a unique `scope` and the zone key embeds it
  ([[src/farmbench/engine/spatial/parallel/rollup-cache.ts#zoneKeyFor]]), so two sessions cannot answer each
  other's zone means with the same key.
- The grid tick invalidates its world's cache at the end of every tick
  ([[src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState]] lines 1269-1272), so dirty chunks cannot leave
  a stale mean in the same session.
- Dispatcher caches (`snapshotCache`, `toolNameCache`, `idempotency`) are per-session fields
  ([[src/farmbench/runner/dispatcher.ts#ToolSession]]) and [[src/farmbench/core/canonical.ts#canonicalHash]] is
  stateless.

The residual issues are module-global state, not the per-session path: a world-less global cache with a fixed
scope, process-wide invalidation, and an unpruned WeakRef registry.

## Technical vs economic result

- **Technical:** isolation of the default session path holds; the fallback/global path and the invalidation
  registry are not fully isolated.
- **Economic:** no score or NAV effect - all caches are memo-only and cannot change engine math or hashes.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| Grid-world isolation | `stage-grid-world-isolation.md` | Functional (session path) / gap on global fallback |
| Dirty invalidation | `stage-dirty-invalidation.md` | Functional |
| Registry memoization | `stage-registry-memoization.md` | Functional |
| Determinism and comparability | `stage-determinism-comparability.md` | Functional |

Evidence labels: **source-verified** (file:line), **committed-artifact**, **runtime-probed**, **historical**.
Fixed setup: seed 1 and seed 2, current ruleset, "standard diversified farm", 365 days; runtime **not re-probed**.

## Enhancement pass

Re-derived the cache surfaces against current source. Counts: confirmed 4, corrected 1,
invalidated 0, new 1 (NEW-01: the module-global `lastGridTickStats` is shared across
sessions and surfaced by `get_grid_status`). CS-2's fix was improved because the
scheduler holds no session reference; CS-4's evidence was corrected (it is a test-only
helper). Verdict unchanged: Partially functional.
