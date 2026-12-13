# Stage 1 - Summary is advisory

Authority path: `get_grid_status` -> live grid summary -> agent.

Design intent: [[lat.md/tool-plumbing.md#Live grid summary]] - the summary is
an advisory view over the session's `gridWorld`; rasters are never placed in a
tool response.

## Source verification

- `get_grid_status`
  ([[src/farmbench/tools/registry/grid.ts#gridToolEntries]],
  registry/grid.ts:134-257) is `readOnly: true`, phase `'*'`, and every branch
  returns the input `state` unchanged. Arguments are only `cursor`/`offset`,
  `limit` (≤ 25) and `fieldId`.
- `liveGridSummary` (registry/grid.ts:48-131) reads geometry, per-zone moisture
  means through `cachedZoneMean`, the live checksum and bounded stats; it
  returns `null` without `gridWorld`/`seed`/`rollupCache`.
- The handler never writes `state.gridQuality`, rasters or caches.

## State effect (source-derived)

Calling the tool (or altering its returned JSON before feeding it back) changes
nothing in farm state. The only keys a caller can act on are paging and
`fieldId`; summary fields such as `moistureMm`, `zoneMoistureMm`, `checksum` and
`qDayByZone` are not read by any handler. A caller `moisture` value is a
caller-attestation key that settlement ignores and echoes.

## Verdict

Effective. Runtime not re-probed.
