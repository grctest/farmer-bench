# Stage: dirty invalidation

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Yes | Cache `version`/`bumps`/`lastBumpReason` telemetry. |
| Reachable | Yes (source-verified) | Grid tick and scheduler both call the invalidators. |
| Executed | Not runtime-probed | - |
| Effective | Yes | Every tick bumps, so any dirty chunk is covered. |
| Observable/recoverable | Yes | `bumps` and `lastBumpReason` in `get_grid_status`. |
| Settled/durable | Memo only | Invalidation cannot change hashes. |
| Repeatable/economical | Yes | `markRollupDirty` clears entries deterministically. |

## Per-stage trace

- **Same-session dirty invalidation (good):** at the end of every grid tick,
  [[src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState]] calls
  [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#markRollupDirty]] on the world's cache with reason
  `tick:<phase>:<day>` (lines 1269-1272). `markRollupDirty` increments `version`, clears `entries` and records the
  reason, so no cached mean survives a tick that could have written a chunk. This is coarser than per-chunk
  invalidation but strictly safe.
- **Zone commits:** [[src/farmbench/engine/scheduler/index.ts]] calls
  [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#notifyZoneCommits]] with the committed zone count, which
  bumps every live cache.
- **Concurrency coupling (CS-2, Low):** `notifyZoneCommits` does not know which session committed. It walks the
  process-wide `liveCaches` registry and bumps every one, so a zone commit in session A throws away session B's
  warm cache. This is over-invalidation (a recompute), never stale data, so determinism and correctness hold; it is
  a performance/isolation-cleanliness issue.
- **Key completeness (CS-5, Low):** `zoneKeyFor` includes scope, field, zone, layer and version but not the zone
  strips or grid geometry. Correctness depends on the per-tick bump; a caller that recomputes strips for the same
  zone id at the same version would get the old mean.
- **Persisted state/invariants:** none - the cache is not part of `FarmState`.
- **Ledger/NAV:** no interaction.
