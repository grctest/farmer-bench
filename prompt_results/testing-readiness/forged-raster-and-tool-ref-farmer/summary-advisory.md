# Summary is advisory

**Verdict: guarded.** `get_grid_status` is a read-only view; a forged value cannot be fed back into settlement because no sale handler consumes a raster summary argument.

## Intent

`lat.md/tool-plumbing.md#Live grid summary` says the summary carries geometry, checksum, whole-field moisture mean and per-zone means, never the full raster, and settlement reads engine grid truth.

## Reality (source-verified)

- `src/farmbench/tools/registry/grid.ts:39-75` — `liveGridSummary(field, context)` is a **local** function returning `{cellM, checksum, moistureMm, zoneMoistureMm}` from `gridEntryFor`, `zoneStripsForField`, `cachedZoneMean`, and `gridMoistureMean`; it returns `null` unless `gridWorld`, `seed` and `rollupCache` are present.
- `:78-184` — the only registered entry is `get_grid_status` with `readOnly: true`, order 1.7, phase `'*'`; it pages fields (limit <= 25), reports geometry, work orders, dirty zones and optional snapshot layers; it never writes state.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` and `tools/registry/logistics.ts` accept lot/crop/price/quantity/work-order arguments; no raster summary field appears in their input handling (source-verified absence).

## Observed

Source-verified only. No `get_grid_status` session or forged-summary call was executed under Node, since the grid tool imports `bun:sqlite` types and this audit used the Node runtime. No cash or graded-yield delta is claimed.

## Classification

**Guarded.** The summary is advisory by construction: it is a projection with no mutating consumer.
