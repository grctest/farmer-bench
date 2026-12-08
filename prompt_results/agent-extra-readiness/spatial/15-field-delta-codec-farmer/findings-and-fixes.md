# Findings and fixes

Ranked Critical / High / Medium / Low. Source-verified unless marked otherwise. Runtime not re-probed.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 2 |

Enhancement pass: original counts 0/0/1/1 -> 0/0/1/2 (NEW-01 Low). Both originals confirmed.

## FD-1 (Medium) - Persisted record stores the full base raster *and* the deltas

- Evidence class: source-verified.
- File/symbol: `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots` (line 40), `#encodeAllLayerDeltas` (line 72); `src/farmbench/engine/spatial/grid-tick.ts#encodeRecordFieldDelta` (line 1541) and its comment at lines 1536-1540.
- Re-verified: `grid-snapshots.ts:51-55` still stores `{ ...record, kind: 'grid-chunk-delta-v1', deltas }` where `record` is the full `GridTickSnapshot`; the comment at `grid-tick.ts:1536-1540` still claims the base is retained only for clean chunks (source-verified).
- Why: `persistGridSnapshots` writes `{ ...record, kind: 'grid-chunk-delta-v1', deltas }`, where `record` is the full `GridTickSnapshot` including complete `layers` arrays for every layer. The deltas are derived from those same arrays. So the stored JSON contains both representations: the delta saves no space, and on replay `restoreFieldGrid` first restores the full base and then `decodeFieldDelta` overlays the identical dirty slices. The comment claims "base rasters retained only for clean chunks", which the code does not do.
- Exact fix: in `persistGridSnapshots`, zero (or omit) the dirty-chunk cells of `record.layers` before storing, keeping the base only for clean chunks, so replay's delta overlay is what reconstructs dirty cells. Alternatively, drop `deltas` from the persisted record and keep the full base, and update the comment. Add a size assertion.
- Fix assessment: **Needs improvement**. The first option as written would break replay: `restoreFieldGrid` -> `restoreGrid` recomputes the legacy checksum over `LAYER_NAMES` from the stored base and throws on mismatch (`io.ts:174-180`) before any delta is applied. Zeroing dirty cells while keeping the original `checksum` makes every delta record unrestorable. The second option (drop `deltas`) is valid but abandons the delta wire format the lens is auditing.
- Improved fix: keep the delta format but make the base checksum delta-aware - persist the base with dirty cells zeroed, omit or recompute the legacy `checksum` for delta records, and in `restoreGrid` validate `checksumV2` only after the delta overlay (`assertRestoredGridChecksum`, `grid-snapshots.ts:163-202`, already performs the post-overlay v2 check). Alternatively store deltas only when their byte size is smaller than the base slices they replace, and keep the full base otherwise. Add a persisted-size assertion plus a replay round-trip. No collision with the other report fixes in this batch; it does change the `restoreGrid` contract that report 14's stage 5 describes (both checksums validated), so that document would need a follow-up if applied.
- Positive regression: persist a snapshot with dirty chunks; assert the stored JSON is smaller than the full snapshot, then replay and assert `checksumV2` matches the original.
- Negative regression: a snapshot with no dirty chunks stores the full base unchanged and replays identically.

## FD-2 (Low) - `encodeFieldDelta` has no production caller

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta` (line 1518).
- Re-verified: `encodeFieldDelta` (line 1518) has one source match - its own definition; callers are `tests/unit/engine/grid-tick-wiring.test.ts:438` and `tests/unit/engine/p1-spatial-realism.test.ts:220` (source-verified).
- Why: the live-world encoder is exported and unit-tested (`tests/unit/engine/grid-tick-wiring.test.ts:438`, `tests/unit/engine/p1-spatial-realism.test.ts:220`) but persistence uses `encodeRecordFieldDelta` (snapshot-based). No production path calls `encodeFieldDelta`, so the "live" entry point is test-only.
- Exact fix: either route an observability/replay path through `encodeFieldDelta` (it is the natural on-demand delta from a live world) or mark it test-only/deprecate it.
- Fix assessment: **Valid as written**. The `get_grid_status` enhancement proposed in report 14's LI-1 would be a natural consumer of a live-world delta.
- Positive regression: a tool or replay path uses `encodeFieldDelta` and round-trips through `decodeFieldDelta`.
- Negative regression: removing it leaves persistence and replay byte-identical.

## New findings (enhancement pass)

## NEW-01 (Low) - `replay --resume` reports grid checksums but gates only on the canonical state hash

- Evidence class: source-verified.
- File/symbol: `src/farmbench/cli/commands/replay.ts#runReplayResume` (lines 233-274).
- Why: the resume path computes `restoredChecksum = gridLiveChecksum(session.gridWorld)` (line 233) and `resumedChecksum` after advancing phases (line 265), but the only equality that sets the exit code is `resumedStateHash === uninterruptedStateHash` (lines 249-252, 274). Grid truth is run-scoped and explicitly outside canonical state (`grid-tick.ts:282-288`), so a codec or tick divergence confined to a raster that does not reach `gridQuality` (e.g. `sprayDeposit`, `damage01`, the static N/P/K layers) can pass `--resume --strict` while the rasters differ. The non-resume path does compare grid checksums (`replay.ts:371-377`), so the two replay modes disagree on what they prove.
- Exact fix: compare `resumedChecksum` against a checksum derived from the target snapshot's grid records (restore into a throwaway world and hash it), include that boolean in `equal`, and print both values on mismatch.
- Positive regression: inject a one-cell raster divergence after restore (test seam, or advance the resumed session one extra phase); `replay --resume --strict` exits 1 with both checksums shown.
- Negative regression: an uncorrupted run still exits 0 and prints equal checksums.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| FD-1 | Confirmed; fix needs improvement (zeroing base breaks `restoreGrid` checksum) |
| FD-2 | Confirmed; fix valid |
| NEW-01 | New (Low): resume replay gates on state hash only, not grid checksums |

Evidence classes: all items source-verified with file:line; 0 runtime-probed, 0 committed-artifact, 0 historical. The seeded season was not re-probed.
