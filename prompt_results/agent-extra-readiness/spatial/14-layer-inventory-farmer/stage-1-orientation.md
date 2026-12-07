# Stage 1 - Orientation

Under `--seed 1`, does the agent see the declared layer and quality-channel inventory before it acts?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `get_grid_status` (`tools/registry/grid.ts:138`) |
| Registration/availability | order 1.7, `observe`, phase `*` |
| Handler | `liveGridSummary` (line 48) |
| Engine mutation | none |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | none |
| Observation/alert | reports `moistureMm`, `zoneMoistureMm`, cache stats, checksum; persisted `snapshotLayers` lists layer names |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/tools/registry/grid.ts#liveGridSummary` |
| Evidence class | source-verified |

## Trace

The agent can discover which layers exist from the persisted `snapshotLayers` list and the `GridSnapshot` schema, but the live tool reports values only for moisture. There is no single "layer inventory" readout with all 18 layers and 6 channels. Orientation is partial: names yes, values no.

Result: **partially functional** (see LI-1).
