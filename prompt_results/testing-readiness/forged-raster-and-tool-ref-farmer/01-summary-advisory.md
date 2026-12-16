# Path 1 - Grid summary is advisory

Claim under test: a forged `get_grid_status` value must never change settlement
or graded yield (`lat.md/tool-plumbing.md#Live grid summary`).

## Source evidence (source-verified)

- `get_grid_status` is registered `readOnly: true` in
  `src/farmbench/tools/registry/grid.ts#gridToolEntries` (order 1.7, phase
  `'*'`), returning geometry, a live summary, active order rows and dirty zone
  ids. It mutates nothing.
- `liveGridSummary` reads the session `gridWorld`, `seed` and `rollupCache` and
  returns `null` when they are absent; it never writes to state.
- No settlement or work-order handler accepts a grid summary, checksum,
  `zoneMoistureMm` or `cellM` as an argument. The dispatcher's schema for those
  tools (closed per-tool schemas, `lat.md/tool-domains.md#Tool domains#Schema
  fallbacks`) would reject unknown keys.
- The summary's own doc marks it advisory: settlement reads the engine grid
  truth (`gridQualityFactorFor`).

## Observed state changes

None (read-only).

## Rejection codes

`UNKNOWN_ID` for an unknown field, `BATCH_TOO_LARGE` for limit > 25.

## Score effect

None by construction: there is no argument seam through which a tool view can
re-enter settlement.

## Verdict

PASS (source-verified).
