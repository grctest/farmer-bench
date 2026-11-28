# Findings and fixes — field-delta-codec farmer

Four open findings after re-running against current source. The stale replay-zeroing (HIGH) defect is fixed and removed.

## F-15-01 (MEDIUM) — `encodeFieldDelta` has no live caller; persistence calls its sibling

**Claim under audit:** `lat.md/spatial-realism.md#Grid truth` names `encodeFieldDelta` as the phase-snapshot encoder; the prompt requires its live caller.

**Live-caller chain / source:** `encodeFieldDelta` (`grid-tick.ts:1186-1210`) — no caller in `src/` or `scripts/`, only `tests/unit/engine/grid-tick-wiring.test.ts:430` and `p1-spatial-realism.test.ts:220`. Live write path: `commitSessionPhase` (`runner/session-commit.ts:78`) → `persistGridSnapshots` (`grid-snapshots.ts:35`) → `encodeAllLayerDeltas` (`:67`) → `encodeRecordFieldDelta` (`grid-tick.ts:1217`).

**Evidence:** [source-verified] repo-wide grep + caller chain. [runtime-probed] `encodeFieldDelta` works in isolation but is unwired.

**Agent impact:** A fix to the documented live encoder would not change persisted bytes; misleading for an agent reasoning about the codec.

**Exact fix:** Make one canonical encoder (share `encodeChunkSlices`) and alias both names to it; assert callers in `check-unused-exports`.

## F-15-02 (MEDIUM) — Codec/lost-chunk evidence is not projected to the agent

**Claim under audit:** Prompt section 4 requires `get_grid_status` to expose snapshot ids, layer, dirty chunks and checksums.

**Live-caller chain / source:** `get_grid_status` (`tools/registry/grid.ts:78-184`) returns `snapshotId`/`layer`/`dirtyChunkIds` (`:160-167`) but the only checksum is `entry.checksum` from `liveGridSummary` (`:69-73`), a nightly cached value; `gridLiveChecksum` is computed in `runner/session-commit.ts:54` and stored in operator telemetry (`dispatcher.ts:538-572`), not the tool result.

**Evidence:** [source-verified] tool/telemetry chain above. [runtime-probed] harness `gridStatus` rows contain no checksum field.

**Agent impact:** A codec mismatch or dropped chunk cannot be observed before the agent commits the next phase.

**Exact fix:** Add `deltaChecksum` (hash of the delta payload) and `gridLiveChecksum(world)` to each `snapshotLayers` row.

## F-15-03 (LOW) — `computeDirtyChunks` is bench/test-only

**Claim under audit:** `lat.md/spatial-internals.md#Delta encoding` names `computeDirtyChunks` as the change finder.

**Live-caller chain / source:** `parallel/snapshot-delta.ts:21-45` — live `src/` callers: none; only `scripts/bench/parallel-bench.ts:198-201` and a unit test. The live path uses the 2D `DirtyChunks` bitset maintained by coverage rasterization.

**Evidence:** [source-verified] repo-wide grep.

**Agent impact:** A published helper implying live change detection has no caller; documentation ambiguity.

**Exact fix:** Document the linear-benchmark vs grid-bitset split, or reuse the helper inside `encodeChunkSlices` if geometry allows.

## F-15-04 (LOW) — No permanent end-to-end replay equivalence test

**Claim under audit:** Prompt stage 7 requires rasters and final `stateHash` to match an uninterrupted run.

**Live-caller chain / source:** Live replay path exists (`cli/commands/replay.ts:104` → `restoreGridSnapshotsForReplay`), but no committed test compares a mid-season persisted replay against the uninterrupted season hash; existing coverage is unit-level (`tests/unit/engine/grid-tick-wiring.test.ts` 17/17 pass).

**Evidence:** [source-verified] caller chain + test inventory. [runtime-probed] ad-hoc harness confirms byte-level replay for one field/one dirty chunk.

**Agent impact:** A season-level codec regression would not be caught by CI.

**Exact fix:** Add a fixed-seed test that commits mid-season, resumes from the store and compares `finalHash` plus `gridLiveChecksum`.


## Now-fixed items (removed from the open finding count)

- **F-15-R1 — Replay decodes onto a zero base — FIXED:** `grid-snapshots.ts:177-182` now passes `entry.field.layers[delta.layer]` as the base to `decodeFieldDelta`. Git blame `:178` = `d65e9624` (2026-11-28 00:33), after the stale deliverables. [runtime-probed] `cleanPreserved=true`, dirty cell applied, 18 deltas, SHA verified. HIGH finding removed.- **F-15-R2 — "Bench codec only" suspicion — RESOLVED:** `encodeChunkSlices` calls `encodeDelta` (`grid-tick.ts:1181`) and `decodeFieldDelta` calls `decodeDelta` (`:1260`), so the shared codec is the one persistence uses. The bench-only helper is `computeDirtyChunks`, now a LOW finding.- **F-15-R3 — `get_grid_status` citation — NON-FINDING:** Prompt cites `tools/registry/observability.ts`; the tool is `tools/registry/grid.ts:78` and is registered at `tools/registry.ts:126`. Citation issue only.
