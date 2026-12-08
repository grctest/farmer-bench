# Findings and fixes — 09 LOD-delta farmer

Fixed setup: seed 42, standard diversified farm, 365 days; runtime not re-probed. Each finding
cites a file/symbol pair and its live-caller chain (or notes the absence of one).

## Critical

None.

## High

### F09-01 LOD reuse guard reallocates every tick when the cap still binds
- **Severity:** High
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid` (`:445-483`),
  `src/farmbench/engine/spatial/parallel/lod.ts#decideLOD` (`:97-118`)
- **Why:** The reuse test requires
  `gridMemoryMBForEstimate(existing.field.grid.cells, existing.field) <= maxGridMB`. That value
  is the *exact* SoA byte count (`layers.ts:354-361`). `decideLOD` deliberately accepts a 10 m
  decision even when still over budget (`lod.ts:105`). So whenever exact memory > cap the guard
  is false on every call: `ensureFieldGrid` re-runs `allocFieldGrid` + `seedSoils` +
  `dirty.markAll()` each tick (`grid-tick.ts:454-463`), discarding the day's water/nutrient
  raster progress and the dirty discipline. The same can happen at a "fitting" level because
  the estimate uses floor cell counts while allocation uses ceil geometry (F09-02).
- **Exact fix:** Persist the accepted decision on `GridFieldEntry` (e.g. `maxGridMB` or a
  `degraded` flag) and reuse whenever `existing.cellM === decision.cellM` and the geometry
  matches, without re-testing exact bytes; only reallocate when `requestedCellM`/geometry/seed
  changes. If an over-budget hard stop is desired, reject at decision time instead of
  silently reallocating.
- **Positive regression scenario:** a field sized so 10 m is still over a small `maxGridMB`;
  run several ticks, assert the `GridFieldEntry` object identity and `dirty` bitset are stable
  and accumulated `runningDayQ` is monotonic.
- **Negative regression scenario:** a field that genuinely changes requested `cellM` or seed
  still reallocates exactly once.

Re-verified: `ensureFieldGrid` (grid-tick.ts:445-453) still requires
`gridMemoryBytes(existing.field) <= maxGridMB` while `decideLOD` (lod.ts:105) still accepts a
10 m decision over budget; `ensureFieldGrid` is still called every tick (grid-tick.ts:1088)
and reallocates at :454-463 (source-verified). High kept: when the cap binds, each tick
discards raster progress, dirty bits and running-day accumulators.

## Medium

### F09-02 LOD estimate geometry diverges from allocation; parity note is uncalled
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `lod.ts#cellsAt` (`:48-50`) vs `grid.ts#gridGeometryFor` (`:50-83`);
  `lod.ts#lodEstimateParityNote` (`:130-144`)
- **Why:** `cellsAt = floor(base1mCells/m²)` underestimates `ceil(w/m)*ceil(h/m)`; a field can
  pass the cap by estimate and exceed it on allocation. `lodEstimateParityNote` was written to
  expose the delta but has no live caller (only `resampleFieldGridToCellM`, itself uncalled).
- **Exact fix:** estimate from `gridGeometryFor(widthM, lengthM, cellM).cells`, or call the
  parity note in `ensureFieldGrid` and refuse when `allocationMB > maxGridMB`.
- **Positive regression scenario:** non-multiple field dimensions at 5 m where estimate fits
  but allocation exceeds the cap; assert the guard rejects or downgrades.
- **Negative regression scenario:** dimension-multiple fields keep the same decision.

Re-verified: `cellsAt` (lod.ts:48-50) is still `floor(base1mCells/m²)` while allocation is
`ceil(width/m) × ceil(height/m)` (grid.ts:71-72); `lodEstimateParityNote` (lod.ts:130-144) is
still called only from `resampleFieldGridToCellM` (layers.ts:344), which itself has no caller
(source-verified). Additional detail: the parity note approximates the field as a square
(`sideM = sqrt(base1mCells)`, lod.ts:134), so even if called it would not report the true
allocation for rectangular fields; estimate from `gridGeometryFor(widthM, heightM, cellM)`
instead.

### F09-03 `computeDirtyChunks` has no live caller
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `snapshot-delta.ts#computeDirtyChunks` (`:21-45`)
- **Why:** The documented dirty-chunk detector is never used by the engine; live dirty tracking
  is the `DirtyChunks` bitset (`grid.ts:212-280`). A published helper with no caller is a defect
  under the audit contract (though its correctness does not affect the live path).
- **Exact fix:** either delete/`@intentional-unwired`-document it, or use it as the reference
  cross-check in the delta determinism test against `DirtyChunks.dirtyList`.
- **Positive regression scenario:** for a raster pair, `computeDirtyChunks` equals chunks whose
  bitset `DirtyChunks` would mark.
- **Negative regression scenario:** identical rasters return `[]`.

Corrected scope: there is no *engine* caller, but `computeDirtyChunks` is called by
`scripts/bench/parallel-bench.ts:198-203` together with `encodeDelta`/`decodeDelta`
(source-verified; `rg computeDirtyChunks` finds no other hits). So it is bench-only, not
callerless; the defect (not on a live replay path) stands and Medium is kept.

## Low

### F09-04 `lodBriefingWarning` is only reached under strict LOD
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `lod.ts#lodBriefingWarning` (`:59-61`), `lod.ts#enforceLOD` (`:71-82`),
  `grid-tick.ts:1099-1114`
- **Why:** Its only caller is `enforceLOD`, which runs only with `--strict-lod`
  (`grid-tick.ts:440-442`). The default briefing comes from `entry.lodWarning`.
- **Exact fix:** route the notice through `lodBriefingWarning(decision)` (or document that the
  helper is strict-only).
- **Positive regression scenario:** default run with a forced downgrade emits the same string.
- **Negative regression scenario:** non-degraded decision yields no notice.

Re-verified: `lodBriefingWarning` is still called only from `enforceLOD` (lod.ts:77), and
`enforceLOD` still runs only under strict enforcement (grid-tick.ts:439-442); the default
notice path still reads `entry.lodWarning` (grid-tick.ts:1099-1114) (source-verified).

### F09-05 `GridFieldEntry.lodWarned` is written but never read
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `grid-tick.ts:168`, `grid-tick.ts:1100`
- **Why:** Dead field; dedupe is done by scanning `state.notices` for the id.
- **Exact fix:** remove the field or use it as the dedupe source.
- **Positive regression scenario:** one notice per downgrade.
- **Negative regression scenario:** no duplicate notice across ticks.

Corrected: the field is not literally never read. `restoreFieldGrid` reads it as
`lodWarned: existing?.lodWarned ?? true` (grid-tick.ts:1426) when restoring over an existing
world entry. It is still never used for de-duplication, and it is not part of the persisted
snapshot, so on a fresh-world restore it defaults to `true`. The Low severity and the fix
(remove it or use it as the dedupe source) stand.

### F09-06 LOD notice id is permanently deduped
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `grid-tick.ts:1101-1114`
- **Why:** `NOTICE-GRID-LOD-<fieldId>` is skipped once present, so a later 5 m → 10 m downgrade
  never updates the agent's briefing.
- **Exact fix:** include `cellM` in the id (or update the existing notice's message).
- **Positive regression scenario:** successive downgrades produce distinct messages.
- **Negative regression scenario:** the same downgrade does not duplicate.

Re-verified: the notice id is still `NOTICE-GRID-LOD-${field.id}` with a `state.notices` scan (grid-tick.ts:1101-1114). Additional reach detail: the provider prompt keeps only the last 25 notices (`providers/prompt.ts:694`), and `state.notices` is never pruned, so the one-shot LOD notice is eventually pushed out of the agent's visible window and can never be re-emitted under the same id (source-verified).

### F09-07 Memory estimate omits entry-local thermal arrays
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `grid-tick.ts:176-177`, `layers.ts#gridMemoryBytes` (`:354-361`),
  `grid-tick.ts#GRID_ESTIMATE_LAYERS` (`:151-152`)
- **Why:** `thermalUnweighted` and `thermalCount` add two Float32 arrays per field that neither
  the estimate nor `gridMemoryBytes` counts (~7% under-count of 27 layers).
- **Exact fix:** add two to `GRID_ESTIMATE_LAYERS` and to `gridMemoryBytes`.
- **Positive regression scenario:** parity note's allocation MB matches actual bytes including
  thermal arrays.
- **Negative regression scenario:** default decision stays 1 m for ordinary fields.

Re-verified: `gridMemoryBytes` (layers.ts:354-361) still sums only the 27 FieldGrid arrays, and `GRID_ESTIMATE_LAYERS` is still 27 (grid-tick.ts:151-152); the entry-local `thermalUnweighted`/`thermalCount` arrays are allocated at :477-478 but uncounted (source-verified).

### F09-08 Downgrade path not exercised by the default scenario
- **Severity:** Low
- **Evidence class:** source-verified (arithmetic)
- **File/symbol:** `lod.ts#DEFAULT_MAX_GRID_MB` (`:36`), `grid-tick.ts:427`
- **Why:** At 27 layers × 4 B, a ~40-acre field (~162k m²) is ~17 MB at 1 m, far under 256 MB;
  a 365-day default run never coarsens, so the warning/replay of a coarsened grid is not
  evidenced by a normal season.
- **Exact fix:** add a scenario or CLI cap (`--max-grid-mb`) exercise to the readiness probe so
  the ladder is covered; document that normal fields stay at 1 m.
- **Positive regression scenario:** tight cap produces a notice and a restored coarsened delta.
- **Negative regression scenario:** default cap produces no notice.

Re-verified (arithmetic): a 40-acre field is 161,874 m²; at 1 m that is ~161,874 cells × 27 layers × 4 B ≈ 17.5 MB, far below the 256 MB default (lod.ts:36), so no downgrade occurs in the default scenario. No `--max-grid-mb` CLI flag exists (grep over src/farmbench finds `maxGridMB` only as an internal option at grid-tick.ts:422/:1061), so the ladder cannot be exercised from the public surface today (source-verified; runtime not re-probed).

## New findings (enhancement pass)

None. The sweep of `lod.ts`, `ensureFieldGrid`/`applyGridTickToState`, `snapshot-delta.ts` and the delta persistence path found no additional defect beyond the eight above; the stale `lod.ts` module header ("no engine system reads it in PRE") is doc drift, not a behavioral defect, and is noted here rather than padded into a finding.

## Enhancement pass summary

- F09-01: Confirmed (High kept; source-verified). Fix valid as written.
- F09-02: Confirmed (Medium kept; source-verified). Fix valid; parity note additionally uses a square approximation.
- F09-03: Corrected scope (Medium kept; bench caller at scripts/bench/parallel-bench.ts:198-203, no engine caller). Fix valid.
- F09-04: Confirmed (Low kept; source-verified). Fix valid.
- F09-05: Corrected (Low kept; read at grid-tick.ts:1426 on restore, still not used for dedupe). Fix valid.
- F09-06: Confirmed (Low kept; source-verified), with prompt-window reach detail added.
- F09-07: Confirmed (Low kept; source-verified). Fix valid.
- F09-08: Confirmed (Low kept; source arithmetic). Fix valid.
- Invalidated: 0. Superseded: 0. Needs-runtime: 0.
- Confirmed: 6. Corrected: 2. New: 0.
- Runtime: not re-probed (no dispatcher probe authorized; fixed setup seed 42, current ruleset, standard diversified farm, 365 days).
