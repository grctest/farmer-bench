# Findings and fixes — layer-inventory farmer

Four open findings after re-running against current source. Severity ordered; each carries a source-verified caller chain or a recorded runtime probe from the probe log in README.md.

## F-14-01 (MEDIUM) — 12 of 18 declared rasters are reserved, not advanced

**Claim under audit:** `lat.md/spatial-realism.md#Grid truth` says layers are "advanced on a fixed grid cadence"; it later discloses that only N/P/K, moisture and compaction are advanced.

**Live-caller chain / source:** `LAYER_NAMES` (`layers.ts:36-55`) → `allocFieldGrid` (`:97-129`) → `ensureFieldGrid` (`grid-tick.ts:409`) → `applyGridTickToState` (`:826`); the per-cell writer `updateDirtyChunks` (`:519-669`) touches moisture + N/P/K + compaction only, and `closeNightChunks` (`:677-800`) closes quality from `runningDayQ`, never from `qWater…qManagement`.

**Evidence:** [source-verified] caller chain above + design disclosure at `lat.md/spatial-realism.md:21`. [runtime-probed] harness allocates all 18 rasters; a P mutation moves the hash but the q-channel rasters stay zero.

**Agent impact:** An agent reading the inventory cannot use most of it for a decision; "full layer coverage" is a storage/hash guarantee, not a simulation guarantee.

**Exact fix:** Wire the reserved rasters into `updateDirtyChunks`/`closeNightChunks`, or remove them from `LAYER_NAMES` and label them reserved in both docs and tool descriptions; add a 4-phase test asserting each name changes.

## F-14-02 (MEDIUM) — Agent tool shows a stale checksum and no per-layer values

**Claim under audit:** `lat.md/spatial-internals.md#Cell addressing and hashing` promises the checksum covers all layers and is observable.

**Live-caller chain / source:** `get_grid_status` (`tools/registry/grid.ts:78-184`, registered at `tools/registry.ts:126`) builds `liveGridSummary` (`:39-75`) from `gridEntryFor` and returns `entry.checksum` — refreshed only at Night/allocation (`grid-tick.ts:419,452,870`) — plus moisture means; M/A/E ticks deliberately skip refresh (`:947-950`).

**Evidence:** [runtime-probed] after a P mutation `entry.checksum` stayed `6e566a87` while `gridLiveChecksum(world)` became `e57658c8`. [source-verified] tool/caller chain above.

**Agent impact:** A changed non-moisture layer is invisible between Night closes; an agent cannot detect it from the public tool surface.

**Exact fix:** Add `gridLiveChecksum(world)` and a paginated `layers` view (name → sampled cell values) to `liveGridSummary`, with the source symbol `grid-tick.ts#gridLiveChecksum`.

## F-14-03 (MEDIUM) — Checksum excludes accumulators, weights, qDay and dirty bits

**Claim under audit:** `lat.md/spatial-realism.md#Grid snapshots` says snapshots round-trip with a checksum so restored rasters are exact.

**Live-caller chain / source:** All `hashCells` call sites (`grid-tick.ts:220,419,452`, `io.ts:72,123`) pass `LAYER_NAMES.map(...)` only; `io.ts:50-68` also persists `tickWeight`, `tickWeightThermal`, `runningDayQ`, `qDay`, dirty bits and `grid-tick.ts:1054-1058` thermal arrays, which are checked only for length on restore (`io.ts:102-125`).

**Evidence:** [source-verified] caller chain above; [runtime-probed] digest changed only for layer arrays.

**Agent impact:** Corruption of the accumulator/quality arrays is not detected by a hash mismatch; a tampered snapshot can load if lengths match.

**Exact fix:** Add a `checksumV2` covering all persisted arrays (or extend `hashCells` inputs) and validate it in `restoreGrid`; bump the snapshot record version for compatibility.

## F-14-04 (LOW) — `readCell` is a published helper with no live caller

**Claim under audit:** Prompt section 4 requires finding published helpers with no caller.

**Live-caller chain / source:** `readCell` (`layers.ts:162-174`) — repo-wide grep of `src/` and `scripts/` finds only the definition; tests reference it but no engine/tool path does.

**Evidence:** [source-verified] repo-wide grep at 2026-11-28.

**Agent impact:** Per-cell layer truth is not reachable by an agent even though a helper exists.

**Exact fix:** Call `readCell` from the paginated layer view in `get_grid_status`, or document it as test-only.


## Now-fixed items (removed from the open finding count)

- **F-14-R1 — Replay zeroed clean chunks — FIXED:** `restoreGridSnapshotsForReplay` (`grid-snapshots.ts:177-182`) now passes the restored raster as the `decodeFieldDelta` base instead of a zero array. Git blame on `:178` is `d65e9624` (2026-11-28 00:33), after the stale deliverables. [runtime-probed] clean cell 77 preserved, dirty cell 91 applied, 18 deltas written and hash verified. Finding removed.- **F-14-R2 — `get_grid_status` file citation — NON-FINDING:** The prompt cites `tools/registry/observability.ts`; the tool actually lives in `tools/registry/grid.ts:78`. The tool is registered and live (`tools/registry.ts:43,126`), so this is a citation issue in the prompt, not a source defect.- **F-14-R3 — LOD estimate divergence — NON-FINDING:** `GRID_ESTIMATE_LAYERS=27` equals real allocation; the divergence is with the bench estimator. [runtime-probed] No fix required beyond a clearer comment.
