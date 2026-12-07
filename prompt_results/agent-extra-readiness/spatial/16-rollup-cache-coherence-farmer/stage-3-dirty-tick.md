# Stage 3 - Dirty tick

Force a cell quality change and a real tick; does the cache version bump and old entries clear?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | cache stats via `get_grid_status` |
| Registration/availability | always |
| Handler | `markRollupDirty` |
| Engine mutation | `version += 1; bumps += 1; entries.clear()` |
| Scheduler/Night caller | `grid-tick.ts:1269`; zone commits `scheduler/index.ts:1096` |
| Persisted state/invariants | memo-only |
| Observation/alert | `version`, `bumps`, `lastBumpReason` |
| Ledger/NAV | none |
| Source symbol | `rollup-cache.ts#markRollupDirty` (line 89) |
| Evidence class | source-verified; unit test `tests/unit/parallel-rollup-cache.test.ts:69-77` |

## Trace

At the end of every `applyGridTickToState` the owning world's cache is bumped with reason `tick:<phase>:<day>` (`grid-tick.ts:1269-1272`), and `markRollupDirty` clears entries (`rollup-cache.ts:89-95`). A cell quality change is therefore followed by a version bump before the next read. The bump happens even for clean ticks (RC-3), which over-invalidates but is safe.

Result: **functional**.
