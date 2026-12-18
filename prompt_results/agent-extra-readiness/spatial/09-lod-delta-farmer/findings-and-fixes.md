# Findings and fixes — LOD and deltas

Verdict **NOT READY** for the narrow lens. The LOD ladder and the delta codec are correct, live
engine code, but the downgrade cannot be triggered through the public tool surface on a shipped
seed, its warning is a passive/droppable notice that `buildObservation` never projects, and the
replayed delta is masked by full base rasters. Severity counts: **2 High, 3 Medium, 5 Low**.

Every finding below cites a file/symbol pair and its live-caller chain (static evidence). Per
operator instruction, no tests were run and the fixed-seed `--seed 1` dispatcher probe was skipped;
runtime behaviour was not re-probed.

---

## H1 [High] LOD downgrade is unreachable through the public tool surface at `--seed 1`

- **Where:** `src/farmbench/engine/spatial/parallel/lod.ts#DEFAULT_MAX_GRID_MB` (`:40`, 256 MB) and
  `#decideLOD` (`:91-125`) are reached from
  `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid` (`:729-799`, decision at `:755-758`,
  cap default at `:741`) → `applyGridTickToState` (`:1570`, cap at `:1592`) → the only production
  caller `src/farmbench/engine/agronomy.ts:2261-2265`, which passes **only** `{ world }`, never
  `maxGridMB`.
- **Why:** `maxGridMB` exists solely as an optional function argument (`grid-tick.ts:736`,`:1575`).
  It is absent from `src/farmbench/engine/run-config.ts`, from the CLI
  (`src/farmbench/cli/args.ts:149` wires only `--strict-lod`, the enforcement boolean;
  `cli/commands/run.ts:186-187`), and from every tool schema. Every shipped field's 1 m estimate
  is far below the cap (`lat.md/validity.md:39` — "no fidelity downgrade occurs and the guard
  never trips"; `src/farmbench/catalog/data/realism/calibration.json:152` — ~14.8 MB for 12 layers).
  The persona cannot "size a grid past `DEFAULT_MAX_GRID_MB`", so the bounded-ladder edge never
  executes and the agent sees `cellM: 1`, `warning: null` forever.
- **Fix:** add `spatial.maxGridMB` to `run-config.ts#resolveRunConfig` and stamp it through
  `applyRunConfigToState`; wire a CLI flag (e.g. `--max-grid-mb`) into
  `facade.ts`/`ensureFieldGrid`; add a >571-acre fixture (~2.31 M cells × 29 layers × 4 B crosses
  256 MB) so a fixed-seed run actually downgrades. Optionally expose the active cap as a
  read-only field on `get_grid_status`.
- **Evidence:** source-verified (live-caller chain above; no probe).

## H2 [High] `GRID_LOD_DOWNGRADE` is a droppable passive notice, absent from the morning observation

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts:1614-1629` creates the notice with code
  `GRID_LOD_NOTICE_CODE` (`:129`) and **no** `enablingTool`. It is absent from
  `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` (`:4406-4532`), so
  `#noticeEnablingTool` (`:4562-4579` → `#mappedNoticeTool` `:4551-4559`) returns `undefined`.
  `src/farmbench/engine/observe-views.ts:5184-5234` then sorts it into `passiveNotices` kept only
  in the leftover room under `MAX_OBSERVED_NOTICES = 100` (`:30`); `buildObservation`
  (`src/farmbench/engine/observe.ts:4013`, notices at `:4076`,`:4383`) has no grid field; and
  `src/farmbench/providers/prompt.ts:703-707` truncates the prompt to the last 25 notices.
- **Why:** `lat.md/spatial-internals.md:41` promises "a fidelity loss can never be silent" into
  the Morning briefing, but `providers.md:79` explicitly documents that "passive notices only
  fill the remainder" of the 100-notice slice. On a busy 365-day farm the downgrade notice can be
  dropped before the agent sees it; the only reliable read is a proactive `get_grid_status` call.
  This is exactly the advisory-only seam the lens rejects.
- **Fix:** register `GRID_LOD_DOWNGRADE: 'get_grid_status'` in `NOTICE_TOOL_BY_CODE` and add it to
  the `priorityIds` set in `observe-views.ts:5210-5219` (and protect it from the 25-notice prompt
  cap). Separately project a bounded `grid.lod` block into `buildObservation` so the warning does
  not depend on notice survival at all.
- **Evidence:** source-verified (caller chain above; no probe).

## M1 [Medium] `computeDirtyChunks` has no live caller

- **Where:** `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks` (`:16-40`).
  Callers: only `tests/unit/parallel-determinism.test.ts:91`,
  `tests/unit/engine/grid-audit-fixes.test.ts:563` and
  `scripts/bench/parallel-bench.ts:198-201`. The live dirty truth is
  `src/farmbench/engine/spatial/grid.ts#DirtyChunks.dirtyList` (`:251-257`), consumed by
  `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta:2123` and
  `#encodeRecordFieldDelta:2145-2147`.
- **Why:** `lat.md/spatial-internals.md#Delta encoding` names this helper as the change-detection
  authority, but replay uses a maintained bitset. Two dirty-chunk implementations can drift, and
  the agent cannot use the published helper for an arbitrary delayed-point diff.
- **Fix:** use it inside `encodeRecordFieldDelta` (diff record base against current raster), or
  delete it and name `DirtyChunks` the sole authority in `spatial-internals.md:49-51`.
- **Evidence:** source-verified (grep caller chain).

## M2 [Medium] Delta round-trip is masked by full base rasters

- **Where:** `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots` (`:40-69`, record
  built at `:52-55` as `{ ...record, deltas }`) stores every full raster layer;
  `#restoreGridSnapshotsForReplay` (`:228-267`) calls `restoreFieldGrid` first (`:243`) and only
  then overlays `decodeFieldDelta` values (`:244-252`); `#assertRestoredGridChecksum` (`:163-202`)
  compares `checksumV2` from the already-exact base. `decodeFieldDelta` is
  `src/farmbench/engine/spatial/grid-tick.ts:2163-2212`. `src/farmbench/cli/commands/replay.ts:356-389`
  prints `resumedMatches`.
- **Why:** bit-identity is real but cannot be attributed to the delta — the base already carries
  the final state. `grid-tick.ts:2131-2133` claims "base rasters retained only for clean chunks",
  which contradicts `persistGridSnapshots:52-55`. The codec could be broken and the replay would
  still pass. `deltaStats`/`verifiedChecksums` are computed (`grid-snapshots.ts:257,265`) but not
  emitted by the replay CLI.
- **Fix:** store one base per field (or full rasters only for clean chunks) and bind later records
  to it so the delta is the replay authority; add a stale-base round-trip plus emit
  `deltaStats`/`verifiedChecksums` in `replay.ts:383-389`.
- **Evidence:** source-verified.

## M3 [Medium] A changed LOD decision re-allocates the field and discards accumulated rasters

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid` (`:761-777`): when the
  existing entry's `cellM`/cell count differs from the decision it calls `allocFieldGrid` +
  `seedSoils` and builds a fresh `DirtyChunks`. `src/farmbench/engine/spatial/layers.ts#resampleFieldGridToCellM`
  (`:344-413`, built on `#resampleLayer` `:309-342`) has no caller in `src/` or `scripts/`
  (`lat.md/spatial-internals.md:43`).
- **Why:** the documented coarsening path is resample-based, but the live path resets moisture,
  nutrients and quality. Latent only because H1 prevents any decision change today; becomes a
  data-loss bug the moment the cap is exposed.
- **Fix:** on an existing entry whose `cellM` changes, call `resampleFieldGridToCellM` and preserve
  dirty bits/accumulators instead of allocating; add a forced-second-decision test.
- **Evidence:** source-verified.

## L1 [Low] `lodBriefingWarning` has no independent live caller; docs claim verbatim embedding

- **Where:** `src/farmbench/engine/spatial/parallel/lod.ts#lodBriefingWarning` (`:66-68`); its only
  caller is `#enforceLOD` (`:83`), whose `briefingWarning` result is discarded when
  `grid-tick.ts#ensureFieldGrid` takes `enforceLOD(lodInput).decision` (`:757`). No reference in
  `src/farmbench/engine/observe.ts` or `observe-views.ts` (grep). Stale claims at
  `lod.ts:62-63` and `lat.md/spatial-internals.md:41`.
- **Fix:** have the observation projection call `lodBriefingWarning(decision)` (and consume
  `enforceLOD`'s `briefingWarning`), or correct the docs to name `decision.warning` as the actual
  projection source.
- **Evidence:** source-verified.

## L2 [Low] LOD notice is not restricted to the Morning briefing

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts:1614-1629` emits on every phase tick from
  `applyGridTickToState` (`:1570`); dedupe by `NOTICE-GRID-LOD-<fieldId>` prevents repeats but does
  not gate `clock.phase`. `lat.md/spatial-internals.md:41` says the notice goes "into the Morning
  briefing".
- **Fix:** gate emission to `clock.phase === 'morning'` (or fix the docs to say "first grid tick").
- **Evidence:** source-verified.

## L3 [Low] `lodWarned` is dead state

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts:178` (field), set at `:1615`, restored at
  `:2017`; never read as a guard — the notice check at `:1614` uses `entry.lodWarning !== null`.
- **Fix:** use `lodWarned` in the notice guard (so a resumed run neither warns twice nor re-warns),
  or remove the field.
- **Evidence:** source-verified.

## L4 [Low] Memory estimate omits overhead and disagrees with the documented layer count

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts#GRID_ESTIMATE_LAYERS` (`:125-126`) =
  18 + 6 + 3 + 2 = 29, while `src/farmbench/engine/spatial/layers.ts#gridMemoryBytes` (`:406`,
  `:419-430`) uses 27 and `lat.md/spatial-internals.md:41` documents 27 (18+6+3). Dirty bits and
  rollup-cache arrays are not counted; `lod.ts#estimateGridMB` (`:44-50`) is therefore a lower
  bound at tight caps (harmless at 256 MB).
- **Fix:** include the two thermal arrays and dirty-bit/cache overhead in the documented formula,
  or label the estimate explicitly as a lower bound and reconcile the doc with `:125-126`.
- **Evidence:** source-verified.

## L5 [Low] No validity gate or season artifact proves the lens

- **Where:** grep of `src/farmbench/validity/` finds no `GRID_LOD`, `lodDegraded`, `gridReplay`,
  `deltaStats` or `maxGrid` reference; `src/farmbench/cli/commands/replay.ts:383-389` omits
  `deltaStats`/`verifiedChecksums` that `grid-snapshots.ts:257,265` computes.
  `lat.md/validity.md:39` records only that the guard never trips at the default cap.
- **Why:** publication evidence cannot distinguish a run where coarsening was bounded/warned/replayed
  from one where the guard was never exercised — the helpers remain advisory at the agent seam.
- **Fix:** attach an LOD/delta evidence section to `ValidityEvidence` (decision, surfaced warning,
  delta chunk list, `resumedMatches`) and include it in a gate; emit the full replay telemetry.
- **Evidence:** source-verified.

---

## Verified working (source-verified)

- `decideLOD` is downgrade-only on the fixed `[1, 5, 10]` ladder and always produces a non-null
  warning when degraded; `enforceLOD` throws if that invariant is violated
  (`lod.ts:91-125`, `:77-88`).
- The estimate formula and bounded inputs are correct (`lod.ts:37-50`), and allocation geometry is
  shared via `gridGeometryFor` (`lod.ts:52-57`, `grid-tick.ts:745-754`).
- `lodWarning` is stored on the entry and published as a deduped `GRID_LOD_DOWNGRADE` notice
  (`grid-tick.ts:787`, `:1614-1629`), and `get_grid_status` exposes `cellM`/`lod` to an agent that
  calls it (`tools/registry/grid.ts:99-121`; dispatcher context at `runner/dispatcher.ts:1537-1554`).
- `encodeDelta`/`decodeDelta` are deterministic (sorted chunks, base64 little-endian Float32, FNV
  checksum + checksumV2, no wall clock) and are on the live persistence/replay path via
  `encodeChunkSlices`/`encodeFieldDelta`/`encodeRecordFieldDelta` and `decodeFieldDelta`
  (`snapshot-delta.ts:78-182`, `grid-tick.ts:2059-2212`, `grid-snapshots.ts:40-69,228-267`).
- `decodeFieldDelta` restores exact Float32 values into a copy of the base with authoritative
  `chunkLens` for short 5/10 m edge chunks (`grid-tick.ts:2163-2212`).

## Resolved since prior audit

The previous report in this folder (historical lead only) is compared against current source;
**none of its five items were resolved**, and it omitted the two High findings now verified above.

- Prior **F1** (changed LOD re-allocates / `resampleFieldGridToCellM` uncalled) → still open as **M3**
  (`grid-tick.ts:761-777`; `layers.ts:344-413`). No fix in source.
- Prior **F2** (`computeDirtyChunks` no live caller) → still open as **M1** (callers remain tests/bench
  only; live path uses `DirtyChunks.dirtyList()`). No fix in source.
- Prior **F3** (`lodWarned` dead state) → still open as **L3** (`grid-tick.ts:178,1615,2017`).
- Prior **F4** (estimate omits overhead) → still open as **L4** (`GRID_ESTIMATE_LAYERS = 29`, doc says 27).
- Prior **F5** (delta round-trip masked by full base) → still open as **M2**
  (`grid-snapshots.ts:52-55,243-252`). No fix in source.
- **Newly elevated from the current source trace:** **H1** (cap not exposed, guard unreachable) and
  **H2** (passive, droppable notice absent from `buildObservation`) — the prior report had recorded
  the warning as "reaches observation as a deduped notice" without checking `NOTICE_TOOL_BY_CODE`
  or the observation projection. Current source does not support that conclusion.
