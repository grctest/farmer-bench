# Stage 7 - Live callers

Do readers use the cached entry point, or do they bypass it and read `qDayRollup`/`zoneMean` directly?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | internal |
| Registration/availability | `cachedZoneMean`, `zoneMean`, `qDayRollup` |
| Handler | grid tool uses `cachedZoneMean`; Night uses `qDayRollup` |
| Engine mutation | mixed |
| Scheduler/Night caller | `closeNightChunks` |
| Persisted state/invariants | none |
| Observation/alert | cache hits/misses |
| Ledger/NAV | NAV bypasses cache by design |
| Source symbol | `rollup-cache.ts#cachedZoneMean` (line 133), `#cachedFieldRollup` (line 163); `layers.ts#zoneMean` (line 189) |
| Evidence class | source-verified |

## Trace

`zoneMean` has exactly one caller: `cachedZoneMean` (`rollup-cache.ts:153`). `cachedZoneMean` is called by the grid tool (`tools/registry/grid.ts:71`). `cachedFieldRollup` has **no** production caller (RC-2). `qDayRollup` is called directly by the Night close (`grid-tick.ts:996`), which is the writer of `gridQuality`, so bypassing the memo there is correct (it must not serve stale means). NAV likewise reads `gridQuality` directly. So all readers that display means use the cached entry point, and the quality/NAV path correctly bypasses it.

Result: **functional**; `cachedFieldRollup` unused (RC-2).
