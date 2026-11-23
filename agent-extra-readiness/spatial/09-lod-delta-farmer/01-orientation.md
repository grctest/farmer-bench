# Stage 1 — Orientation

## Question

Under `--seed 1`, does the agent see its chosen `cellM` and any LOD downgrade warning in its morning briefing?

## Intended contract (docs)

`lat.md/spatial-internals.md#Level of detail` (lines 25–29) names `estimateGridMB`, `lodBriefingWarning`, `decideLOD`, and `enforceLOD` and says the `1 → 5 → 10` ladder "prevent[s] unbounded memory use" with a non-null warning marking a degraded run. `src/farmbench/engine/spatial/parallel/lod.ts#lodBriefingWarning:50-59` promises the warning is "embedded verbatim in the Morning briefing so an LOD downgrade is never silent." `lat.md/tools.md#Observations` (lines 19–24) promises `buildObservation` publishes notice volume compactly. `lat.md/catalog#Run configuration` says `--cellM 1|5|10` selects grid geometry.

## What works

- The chosen `cellM` is stored on the field's `gridRef` and is readable through tools: `get_grid_status` returned `grid.cellM: 1` for a `--seed 1 realism_v1` session; `get_zone_status` also publishes `grid.cellM` (`src/farmbench/tools/registry/observability.ts:344-394`).
- `get_observation` and `buildObservation` are live and reachable via the dispatcher (`ok: true` in the probe). The agent sees a `notices` array (`NoticeObservation` includes `code`, `message`, `day`, `phase` — `observe.ts:295-308`).
- When a downgrade actually occurs, the warning does reach the briefing: the oversized-field probe found the full `LOD guard: …` message in `buildObservation().notices` and in `get_observation` (`obsNoticeHasCodeAndMessage: true`), emitted as `GRID_LOD_NOTICE_CODE = 'GRID_LOD_DOWNGRADE'` (`grid-tick.ts:122`, `703-716`).

## What is broken or missing for an AI agent

- **Nothing to see under shipped geometry.** The default realism field is 200 m × 809 m = 161,800 cells → 16.66 MB at 1 m (`probe: estMBat1m 16.66`), far below the 256 MB cap. The full `--seed 1` realism year produced `lodNoticeSeenInState: 0` and `lodVisibleInEndObservation: false`; a persona that "sizes a grid past DEFAULT_MAX_GRID_MB" cannot do so with any shipped field or public tool.
- **No LOD-specific tool.** The tool registry filtered for `lod|grid|memory|estimate` returned `get_grid_status`, `get_memory` (agent memory), `pay_estimated_tax`, `update_memory`, `report_grid_outage` — none exposes a grid-memory estimate or an LOD decision. `farmbench --help` has no LOD/delta command.
- **`get_grid_status` does not surface the warning.** Its `liveGrid` view carries only `cellM`, `checksum`, `moistureMm`, `zoneMoistureMm` (`observability.ts:442-447`); the probe's `exposesWarning` was `false` even on the downgraded run. The agent must read the notice list to learn *why* resolution changed.
- **Conflicting resolution values.** After a downgrade the tool reported `grid.cellM: 1` (stale `gridRef` in state) alongside `liveGrid.cellM: 5` (actual raster), with no explanation in the tool result.

## Fix

1. Add a read-only `get_lod_status` tool in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` returning requested cellM, enforced cellM, `estMB`, `maxGridMB`, `degraded`, and the warning (from `gridEntryFor(...).lodWarning`).
2. Extend `liveGridSummary` (`observability.ts:412-448`) with `lodWarning` and `degraded` so `get_grid_status` explains the two cellM values.
3. Update the stored `gridRef.cellM` to the enforced value when `ensureFieldGrid` downgrades, so canonical state and observation stop disagreeing (see stage 4/6).

## Evidence citations

`src/farmbench/engine/spatial/parallel/lod.ts#lodBriefingWarning:57`, `#decideLOD:83-117`; `src/farmbench/engine/spatial/grid-tick.ts#GRID_LOD_NOTICE_CODE:122`, `#applyGridTickToState:703-716`, `#ensureFieldGrid:286-349`; `src/farmbench/tools/registry/observability.ts#liveGridSummary:412-448`; `src/farmbench/engine/observe.ts#NoticeObservation:295-308`; `--seed 1` probes `s09-warning-reach.json` and `s09-season-evidence.json`.
