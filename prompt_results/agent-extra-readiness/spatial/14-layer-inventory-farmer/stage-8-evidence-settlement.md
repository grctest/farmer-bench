# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that all layers are live, or do most sit at seed values?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `get_grid_status`, persisted snapshots |
| Registration/availability | per field |
| Handler | `liveGridSummary`, `gridSnapshotStatus` |
| Engine mutation | none (evidence) |
| Scheduler/Night caller | between ticks |
| Persisted state/invariants | snapshot record carries all arrays |
| Observation/alert | checksum, fieldQDay, qDayByZone, dirty chunk ids |
| Ledger/NAV | qDay -> NAV via zones |
| Source symbol | `src/farmbench/tools/registry/grid.ts#liveGridSummary`; `src/farmbench/persistence/grid-snapshots.ts#gridSnapshotStatus` (line 133) |
| Evidence class | source-verified; runtime **not re-probed** |

## Trace

Over a year, the accumulator-driven channels (`qDay`, weights) and the N/P/K/moisture/compaction/spray/damage layers genuinely move; the reserved layers (`ph`, `emergence01`, `gddAccum`, `weedSeedbank01`, `q*`) stay at seed/zero values unless the seam is enabled. The agent can observe moisture values, `fieldQDay`, `qDayByZone` and dirty-chunk ids per persisted layer, but not the raw values of most layers (LI-1). The 365-day run was not executed here.

Result: **partially observable**; runtime evidence not re-probed.
