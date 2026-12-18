# Stage 8 — Evidence and settlement

**Question (prompt §3.8):** does a fixed-seed 365-day year prove the persisted codec
round-trips, or was only the other codec tested?

## Docs consulted

- `lat.md/testing.md#Golden runs` — 24-tick golden canary; full-year replay removed
  as impractically slow on the realism grid.
- `lat.md/validity-evidence.md#Archive and drift comparison` — replay/probe digests
  compare canonical hashes.
- `lat.md/spatial-realism.md#Grid snapshots` — `gridLiveChecksum` comparison across
  sessions is the settlement signal.

## What the committed evidence actually covers

- `tests/unit/parallel-determinism.test.ts:91-95` exercises **the bench wrapper**:
  `computeDirtyChunks` + `encodeDelta`/`decodeDelta` on a `grid-delta-v1` record.
- `tests/unit/engine/grid-audit-fixes.test.ts#GRID-07:558-618` hardens the same inner
  codec (checksumV2, sorted ids, payload length) and checks `decodeFieldDelta`
  rejects reversed chunks.
- `tests/unit/engine/p1-spatial-realism.test.ts:203-243` exercises the **field
  wrapper** (`encodeFieldDelta`/`encodeRecordFieldDelta`/`decodeFieldDelta`) at
  1/5/10 m, and `:618-640` drives `commitPhase` → `gridSnapshotStatus` →
  `restoreGridSnapshotsForReplay` and asserts `restored`, `checksum`, and
  `gridLiveChecksum` equality.
- `tests/unit/engine/integration-handoff.test.ts:190-224` drives
  `persistGridSnapshots` → `getGridStatus` → the registered `get_grid_status` tool.
- `tests/unit/engine/grid-tick-wiring.test.ts:799-832` is the closest thing to a
  persona probe: 8 phases, resume from `readLatestGridSnapshots`, then another 8
  phases with final `stateHash`/`gridLiveChecksum` equality.
- `tests/golden/noop-run.test.ts` + `canary-hashes.ts` pin only 24 consecutive
  ticks (`lat.md/testing.md:27-29`); no 365-day persisted-codec replay is committed.

## Verdict on settlement

- **The persisted codec is now tested (prior F1 resolved).** Committed tests cover
  the `grid-chunk-delta-v1` wrapper end-to-end through `commitPhase` and replay, so
  the claim "only the other codec was tested" is no longer true.
- **But the test does not prove the delta carries state (M3).** Because the record
  stores full base rasters, a committed test that compares a decoded raster to the
  pre-encode raster passes even if `decodeFieldDelta` is a no-op. No committed test
  deletes/blanks the base and reconstructs solely from the delta, so the codec's
  load-bearing role is unproven. The committed UX spec makes the same observation
  (`ux_playwright/specs/extra-prompts/spatial/15-field-delta-codec-farmer.e2e.ts:158,183`).
- **No full-year proof (L4).** The persona's 365-day season with mid-season replay
  has no committed fixed-seed test; the 8-phase resume test is the longest grid
  replay assertion. `scripts/bench/year-proof.ts` runs 1,460 ticks but is a
  performance harness, not a persisted-codec replay.
- **Runtime not re-probed.** No tests or smoke/dispatcher commands were run per
  operator instruction; "works" here means source-verified and committed-artifact
  backed, not observed in this session.

## Fix

- Add a committed fixed-seed test that persists a mid-season grid, **blanks the
  dirty cells in the stored base**, and asserts `restoreGridSnapshotsForReplay`
  reconstructs the exact raster and final `stateHash` from the delta alone; extend
  it to a 365-day run (or a documented, bounded multi-hundred-tick replay).
- Rename/reframe `resumedMatches` in `cli/commands/replay.ts:388` so it reports a
  delta-authenticated comparison rather than base-vs-base equality.

**Evidence label:** source-verified + committed-artifact (no runtime probe).
