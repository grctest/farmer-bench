# Rollup-cache-coherence farmer

Lens: zone rollup means are invalidated on every dirty tick so cell changes reach field quality and NAV.

## Overall verdict

**Partially functional.** Invalidation is correct and well-scoped for ticks: `markRollupDirty` bumps the version, clears entries, and `applyGridTickToState` calls it on the owning world's cache at tick end before the next read. `qDayRollup` is live in the Night close, and NAV reads `state.gridQuality` directly, so a stale memo cannot corrupt quality or NAV. The gap is observability: `get_field_status` - the primary field tool - surfaces no zone means, cache version/bumps, or grid quality; only `get_grid_status` does. Minor issues: `cachedFieldRollup` has no live caller, the cache is invalidated every tick (no cross-tick reuse), and zone commits invalidate all worlds.

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).

## Enhancement pass

Re-verified against current source (read/grep only; no runtime, no `bun test`, no lat CLI): 4 confirmed (RC-1..RC-4), 0 corrected, 0 invalidated, 1 new (NEW-01 Low - zero-cell zones are weighted at quality 1 in the field rollup, diluting it upward). Counts are now 0 Critical / 0 High / 1 Medium / 4 Low.

## Technical vs economic result

- Technical: coherence holds; observability of quality/cache through the field tool is missing.
- Economic: NAV is insulated from the cache, so no stale-memo economic error was found. Fixed-seed 365-day run **not re-probed**.

## Fixed evidence setup

seed 42, `realism_v1`, standard diversified farm, 365 days. Runtime not re-probed.

## Index

| Stage | Document | Result |
|---|---|---|
| 1 | [stage-1-orientation.md](./stage-1-orientation.md) | Quality visible via get_grid_status; not get_field_status |
| 2 | [stage-2-warm-cache.md](./stage-2-warm-cache.md) | Miss then hit at current version |
| 3 | [stage-3-dirty-tick.md](./stage-3-dirty-tick.md) | Version bumps and entries clear |
| 4 | [stage-4-re-read.md](./stage-4-re-read.md) | Re-read recomputes |
| 5 | [stage-5-field-quality.md](./stage-5-field-quality.md) | qDayRollup acres-weighted |
| 6 | [stage-6-nav.md](./stage-6-nav.md) | NAV reads gridQuality directly |
| 7 | [stage-7-live-callers.md](./stage-7-live-callers.md) | cachedZoneMean live; cachedFieldRollup not |
| 8 | [stage-8-evidence-settlement.md](./stage-8-evidence-settlement.md) | Observable; memo rarely hits across ticks |
| - | [findings-and-fixes.md](./findings-and-fixes.md) | 0 Critical / 0 High / 1 Medium / 4 Low (was 1 Medium / 3 Low) |
| - | [verification.md](./verification.md) | Checked / not checked / queries |

## Design docs read

`lat.md/engine-support.md#Zones and spatial readers`; `lat.md/spatial-internals.md#Cell kernels`; `lat.md/spatial-realism.md#Parallel determinism and caching`; root `README.md`.
