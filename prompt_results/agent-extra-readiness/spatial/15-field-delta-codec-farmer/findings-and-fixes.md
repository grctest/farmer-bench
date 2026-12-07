# Findings and fixes

Ranked Critical / High / Medium / Low. Source-verified unless marked otherwise. Runtime not re-probed.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 1 |

## FD-1 (Medium) - Persisted record stores the full base raster *and* the deltas

- Evidence class: source-verified.
- File/symbol: `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots` (line 40), `#encodeAllLayerDeltas` (line 72); `src/farmbench/engine/spatial/grid-tick.ts#encodeRecordFieldDelta` (line 1541) and its comment at lines 1536-1540.
- Why: `persistGridSnapshots` writes `{ ...record, kind: 'grid-chunk-delta-v1', deltas }`, where `record` is the full `GridTickSnapshot` including complete `layers` arrays for every layer. The deltas are derived from those same arrays. So the stored JSON contains both representations: the delta saves no space, and on replay `restoreFieldGrid` first restores the full base and then `decodeFieldDelta` overlays the identical dirty slices. The comment claims "base rasters retained only for clean chunks", which the code does not do.
- Exact fix: in `persistGridSnapshots`, zero (or omit) the dirty-chunk cells of `record.layers` before storing, keeping the base only for clean chunks, so replay's delta overlay is what reconstructs dirty cells. Alternatively, drop `deltas` from the persisted record and keep the full base, and update the comment. Add a size assertion.
- Positive regression: persist a snapshot with dirty chunks; assert the stored JSON is smaller than the full snapshot, then replay and assert `checksumV2` matches the original.
- Negative regression: a snapshot with no dirty chunks stores the full base unchanged and replays identically.

## FD-2 (Low) - `encodeFieldDelta` has no production caller

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta` (line 1518).
- Why: the live-world encoder is exported and unit-tested (`tests/unit/engine/grid-tick-wiring.test.ts:438`, `tests/unit/engine/p1-spatial-realism.test.ts:220`) but persistence uses `encodeRecordFieldDelta` (snapshot-based). No production path calls `encodeFieldDelta`, so the "live" entry point is test-only.
- Exact fix: either route an observability/replay path through `encodeFieldDelta` (it is the natural on-demand delta from a live world) or mark it test-only/deprecate it.
- Positive regression: a tool or replay path uses `encodeFieldDelta` and round-trips through `decodeFieldDelta`.
- Negative regression: removing it leaves persistence and replay byte-identical.
