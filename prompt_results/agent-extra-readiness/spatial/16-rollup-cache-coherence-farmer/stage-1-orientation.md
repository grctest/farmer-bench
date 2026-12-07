# Stage 1 - Orientation

Under `--seed 1`, does the agent see zone means, cache version and field quality before it acts?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `get_field_status` (`observability.ts:457`), `get_grid_status` (`grid.ts:138`) |
| Registration/availability | both `observe`, phase `*` |
| Handler | `getFieldStatus`; `liveGridSummary` |
| Engine mutation | none |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | none |
| Observation/alert | `get_grid_status`: zone moisture, cache scope/version/bumps, `qDayByZone`; `get_field_status`: none of these |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/tools/registry/observability.ts#getFieldStatus`; `src/farmbench/tools/registry/grid.ts#liveGridSummary` |
| Evidence class | source-verified |

## Trace

Through `get_grid_status` the agent can see per-zone moisture means, the session cache `scope`/`version`/`bumps`, and the last Night's `fieldQDay`/`qDayByZone`. Through `get_field_status` it cannot - that tool carries no grid quality or cache fields. Orientation is available but only from the grid tool (RC-1).

Result: **partially functional**.
