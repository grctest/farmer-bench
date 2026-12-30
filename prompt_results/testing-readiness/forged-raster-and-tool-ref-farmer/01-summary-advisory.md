# Summary is advisory

## Scope

A forged `get_grid_status` value must never change settlement or graded yield.

## Documentation intent

- `lat.md/tool-plumbing.md#Live grid summary` — the summary is advisory-only;
  an agent uses it to compare zones, while settlement reads engine grid truth.
- `lat.md/tool-plumbing.md#get_grid_status entry` — `readOnly: true`, phase `*`,
  rows are geometry/checksum/moisture only, never raster bytes.
- `lat.md/tool-catalog.md#Observation and memory` — observation tools are
  read-only orientation views.
- `lat.md/scoring.md#Schema, observation and NAV` — observation projects state,
  it never prices settlement.

## Source verification

- `src/farmbench/tools/registry/grid.ts#gridToolEntries` (order 1.7) declares
  `readOnly: true`, `phase: '*'`, and returns the input `state` unchanged.
- `src/farmbench/tools/registry/grid.ts#liveGridSummary` returns only
  `cellM`, `checksum`, `liveChecksum`, moisture means, `lastNightClosed`, LOD
  telemetry, cache stats and zone strip geometry. No raster array is emitted.
- The handler is bounded by `paginate`/`pagingError`
  (`src/farmbench/engine/zone-observability.ts`).

## Runtime observation (seed 1, morning, day 1)

- `get_grid_status {limit:5}` returned `OK`; state hash before == after, so the
  call mutates nothing and `computeNav(state).total` stayed at `22137700`.
- A forged payload passed as extra arguments
  (`qDayByZone:{"Z-01":999}`, `liveGrid:{"moistureMm":999}`,
  `fieldQDay:0.01`) was refused at the tool boundary with `VALIDATION_ERROR`
  (`additionalProperties:false`) and changed no state.
- `get_grid_status {limit:26}` returned `VALIDATION_ERROR` (`/limit must be <= 25`),
  not the `BATCH_TOO_LARGE` the handler's `pagingError` branch documents.
- `get_grid_status {fieldId:"F-NOPE"}` returned `NOT_FOUND`
  (`data.rawCode: "UNKNOWN_ID"`).

## Status

- Evidence class: `runtime-probed`, `source-verified`
- Outcome: **Pass** — the summary is a read-only projection; nothing in the
  response feed can be replayed into settlement.
- Minor doc mismatch: `BATCH_TOO_LARGE` is unreachable through the dispatcher
  because the fallback schema rejects `limit > 25` first
  (`src/farmbench/tools/registry.ts:466`). Recorded as F-40-5.
