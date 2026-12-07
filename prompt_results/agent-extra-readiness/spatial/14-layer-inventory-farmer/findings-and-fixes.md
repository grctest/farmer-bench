# Findings and fixes

Ranked Critical / High / Medium / Low. Source-verified unless marked otherwise. Runtime not re-probed.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 3 |

## LI-1 (Medium) - `get_grid_status` exposes only moisture values, not the layer/channel inventory

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/grid.ts#liveGridSummary` (line 48), payload at lines 97-130.
- Why: the stage and prompt require the tool to surface the per-field checksum and all layer/channel values (paged) so a missing layer is observable. The live summary reports `moistureMm` and `zoneMoistureMm` only; `snapshotLayers` reports layer names and dirty-chunk ids, not values. An agent that changes `nitrogenKgHa`, `sprayDeposit`, `damage01`, or a `q*` raster has no tool to read it back.
- Exact fix: extend `liveGridSummary` with a paged `layers` section that reads `entry.field.layers[name]` for every `LAYER_NAME`, plus `runningDayQ`/`qDay` summaries, honoring the existing cursor/limit (<=25). Reuse `paginate` from `engine/zone-observability.ts`.
- Positive regression: mutate a non-moisture layer; `get_grid_status` returns the changed value at the right cell and a changed archive checksum.
- Negative regression: a clean field returns seed values and the unchanged checksum; paging a large field returns stable cursor/nextCursor.

## LI-2 (Low) - Reserved layers are declared but not advanced or read on the default tick

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` (line 1056), reserved branch line 807; `src/farmbench/engine/spatial/layers.ts#LAYER_NAMES` (line 40).
- Why: `ph`, `emergence01`, `gddAccum`, `weedSeedbank01` and the six `q*` rasters are allocated/seeded/hashed/snapshotted but only written when `reservedRasterKernelsEnabled` is set. This is explicitly documented in `lat.md/spatial-realism.md#Grid truth`, so it is a capability limit rather than a wiring bug, but the prompt's "live layer" test still marks them inactive by default.
- Exact fix: if these are meant to be live, enable the reserved-kernel seam on default runs and add tool readout; otherwise label them "reserved" in the tool schema so the agent does not expect them.
- Positive regression: with the seam on, a tick changes `emergence01`/`gddAccum` and the change is observable.
- Negative regression: with the seam off, all hashes and bytes are identical to today.

## LI-3 (Low) - Agent-visible checksums exclude `qDay`, weights and accumulators

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/grid-tick.ts#refreshChecksum` (line 496), `#gridLiveChecksum` (line 250); `src/farmbench/engine/spatial/io.ts#gridSnapshotChecksumV2` (line 66).
- Why: `hashCells` is fed `LAYER_NAMES` only, so a change confined to `runningDayQ`, `tickWeight`, `tickWeightThermal` or `qDay` does not move the checksum the agent sees; only `checksumV2` (persistence-time) covers them. Quality changes are visible via `fieldQDay` stats but not via a checksum.
- Exact fix: expose `checksumV2` alongside `checksum` in `get_grid_status`, or fold weights/accumulators/qDay into the live checksum.
- Positive regression: change only `qDay`; the reported v2 checksum changes while the legacy checksum does not.
- Negative regression: default run checksums remain byte-identical when v2 is only additive.

## LI-4 (Low) - Stale citation: `get_grid_status` is in tools/registry/grid.ts

- Evidence class: source-verified.
- File/symbol: actual owner `src/farmbench/tools/registry/grid.ts:134-138`.
- Why: the prompt cites `tools/registry/observability.ts`; that file holds `get_field_status` (`observability.ts:457`), not `get_grid_status`.
- Exact fix: correct the citation.
- Positive/negative regression: n/a (documentation).
