# Findings and fixes

Severity-ranked findings for the LOD-delta lens, with file/symbol-level fixes.

## F-01 (High) — LOD coarsening is unreachable through the public tool surface in the seed-1 season

**Symptom.** The seed-1 opening field is 200 m × 809 m (161,800 cells, 17.9 MB at 29 layers) against `DEFAULT_MAX_GRID_MB = 256`; no dispatchable tool accepts `maxGridMB` or a grid cell size, `spatial.cellM` is run-config-only, and fields created by lease/auction tools are built without `gridRef` or `zones` so `gridTickEnabled` skips them. An agent playing through tools cannot "size a grid past `DEFAULT_MAX_GRID_MB`" or trigger a downgrade on any acquired parcel.

**Evidence.** `probes/probe-01-orientation.seed1.out` (`withinCap=true`, `toolsAcceptingMaxGridMB=[]`, `toolsAcceptingCellM=[]`); `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled` (requires `gridRef` + `zones`); `src/farmbench/engine/scenario.ts#attachRealismZonesToField` is the only producer of `gridRef`; `src/farmbench/tools/registry/leases.ts` and `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` omit both.

**Fix.**
- Add `gridRef` + `zones` to fields created in `registry/leases.ts` (4 `fieldForParcel`/lease creation sites) and `registry/land-auctions.ts#fieldForParcel`, e.g. call `attachRealismZonesToField(field, buildOpeningStripZonesForField(...))` with a configurable `cellM`.
- Expose a bounded sizing lever on the public surface: add optional `maxGridMB` / `cellM` to a field/grid tool (e.g. `get_grid_status` preview or a new `configure_field_grid` mutation) wired to `ensureFieldGrid`'s `maxGridMB`/`requestedCellM`.
- Add an integration test that leases a parcel large enough (≥ ~571 acres) and asserts a `GRID_LOD_DOWNGRADE` notice in `buildObservation`.

## F-02 (Medium) — The LOD warning can be silently dropped by the 100-notice cap

**Symptom.** `GRID_LOD_DOWNGRADE` is a passive notice (no `enablingTool`). `buildObservationTail` keeps only the last `MAX_OBSERVED_NOTICES` (100) passive notices, so if ≥100 passive notices accumulate after the downgrade, the warning disappears from the agent's briefing.

**Evidence.** `probes/probe-03-warning-reach.seed1.out` (`capStress.totalNoticesBefore=121`, `noticesDropped=21`, `lodSurvives100Cap=false`); `src/farmbench/engine/observe-views.ts#buildObservationTail` (passive `slice(-passiveRoom)`).

**Fix.**
- Add `GRID_LOD_DOWNGRADE` to the priority set in `observe-views.ts#buildObservationTail` (same treatment as `POND_*`), or give the notice `enablingTool: 'get_grid_status'` so it is classified actionable and retained ahead of passive filler.
- Add a regression test: 120 passive notices after a downgrade tick still surface the LOD notice.

## F-03 (Medium) — `computeDirtyChunks` is a published helper with zero live callers

**Symptom.** The docs present `computeDirtyChunks` as the live dirty-chunk detector, but no `src/` module calls it. Live dirty tracking is the `DirtyChunks` bitset (`grid.ts#DirtyChunks`), and persistence reads `record.dirtyBits` through `encodeRecordFieldDelta`.

**Evidence.** `rg` shows callers only in `scripts/bench/parallel-bench.ts` and unit tests; `probes/probe-04-dirty-delta.seed1.out` passes its behavior; `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta` uses `entry.dirty.dirtyList()`.

**Fix.**
- Either add a live consumer (e.g. replay verification comparing the persisted bitset against `computeDirtyChunks` before encoding) or mark the helper as bench/test-only in `lat.md/spatial-internals.md#Delta encoding`.
- Keep the exact-inequality contract unchanged.

## F-04 (Medium) — No year-scale evidence that the LOD loop is bounded, warned and replayable

**Symptom.** The committed 365-day reference (`docs/reference/scripted-year-baseline.json`, seed 1) carries no LOD/cell/quality telemetry, is unprofitable and harvested 0 lots; a live 365-day dispatcher run was not possible here. Therefore no end-to-end season proves a downgraded grid settled a crop and replayed across the year.

**Evidence.** `probes/probe-06-year-evidence.seed1.out` (`hasLodFields=false`, `harvestedCropLots=0`, `outcome=completed`, `finalHash=362bcd64…`); `verification.md` limitation note.

**Fix.**
- Extend `scripts/reference-year-common.ts#computeReferenceAttempts` to include `spatialCellM`, `lodDegraded`, `lodWarning` and a grid-quality hash per attempt, and regenerate with `bun run reference:year`.
- Add a bench-scale multi-day scenario with an over-cap field as a committed `year-scale-reference` artifact so future taps can verify replay without a live 365-day agent run.

## F-05 (Low) — `lodBriefingWarning` has no live caller outside `enforceLOD`

**Symptom.** The brief and `lat.md/spatial-internals.md#Level of detail` name `lodBriefingWarning` as the projection into the briefing, but the live path uses `decision.warning`/`entry.lodWarning` directly and `buildObservation` never calls the helper.

**Evidence.** `rg -n "lodBriefingWarning" src` → only `lod.ts` (definition + `enforceLOD`) and tests; `probes/probe-03` shows the notice message equals the decision warning.

**Fix.**
- In `grid-tick.ts#applyGridTickToState`, source the notice message from `lodBriefingWarning(decision)` (or store the decision on the entry and project it), or delete the helper and correct the doc. Prefer wiring so one text authority exists.

## F-06 (Low) — `enforceLOD.mustWarn` is false for an over-budget 10 m decision

**Symptom.** With `requestedCellM: 10` and a still-over-budget estimate, `decideLOD` returns `degraded=false` but a non-null warning; `enforceLOD` returns `mustWarn: false`, so a caller gating on `mustWarn` drops the warning.

**Evidence.** `probes/probe-02-memory-lod.seed1.out` (`requested10Over.degraded=false`, `warning` non-null); `src/farmbench/engine/spatial/parallel/lod.ts#enforceLOD` (`mustWarn: decision.degraded`).

**Fix.**
- Change `mustWarn` to `decision.warning !== null` in `enforceLOD`; the existing throw guard (`degraded && briefingWarning === null`) can stay.

## F-07 (Low) — Morning observation does not expose the active `cellM` for a healthy grid

**Symptom.** `buildObservation` has no `cellM`/`gridRef`/LOD field; the agent must know to call `get_grid_status` to learn the chosen cellM.

**Evidence.** `probes/probe-01-orientation.seed1.out` (`observationMentions.cellM=false`, `lod=false`, `gridRef=false`); `rg` finds no `cellM` in `observe.ts`/`observe-views.ts`.

**Fix.**
- Add a compact per-field `spatial: { cellM, lodDegraded }` projection in `observe-views.ts` (field status), derived from `entry.cellM`/`entry.lodWarning`, so orientation is self-contained.

## F-08 (Low) — No agent-facing delta/replay read

**Symptom.** `encodeFieldDelta`/`decodeFieldDelta` are live only through persistence and the replay CLI; an agent cannot inspect a delta record or replay a delayed field except indirectly via `get_grid_status.snapshotLayers[].deltaChecksum`.

**Evidence.** `rg` callers of `encodeFieldDelta`/`decodeFieldDelta` are `persistence/grid-snapshots.ts`, `cli/commands/replay.ts` and tests; `probes/probe-04`/`05` drive them directly, not through tools.

**Fix.**
- Add a read-only `get_grid_delta` observation tool (`fieldId`, `layer`) that returns `gridChunks`, `chunkLens`, `delta.checksum`, `delta.checksumV2` and the pre-delay base checksum, and document it in `lat.md/tool-domains.md`.

## F-09 (Low) — `GridDelta` is not self-describing for coarsened geometry

**Symptom.** `GridDelta`/`GridChunkDelta` carry `cells`, `chunkCells`, `dirtyChunks`, `payloadB64`, `checksum`, `checksumV2` but not `cellM` or a LOD warning reference. A replay consumer must carry `cellM` out-of-band (from the snapshot/world).

**Evidence.** `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#GridDelta`; `probes/probe-05` shows replay works because the field grid is available alongside the delta.

**Fix.**
- Add `cellM: 1 | 5 | 10` (and optionally `lodWarning`) to `GridDelta` or `GridChunkDelta` and include it in `hashDeltaV2`'s metadata so a coarsened delta cannot be replayed at the wrong fidelity silently.

## F-10 (Low) — `get_grid_status` returns `liveGrid: null` before the first tick

**Symptom.** At orientation (before any phase tick) the grid is allocated lazily, so `liveGrid` (including `lod.estMB`) is null, though `gridRef` is present.

**Evidence.** `probes/probe-01` first pass (before `end_phase`) showed `liveGrid: null`; `tools/registry/grid.ts#liveGridSummary` returns null when `gridEntryFor` is undefined.

**Fix.**
- Return a read-only LOD preview in `get_grid_status` when no entry exists yet (call `decideLOD` from the field's dimensions) so the agent sees the projected cellM before allocating.

## Notes on what is *not* a defect

- `decideLOD` never steps beyond 10; the ladder is hard-capped by the loop and by `cellM === 10`.
- `decodeDelta` is mandatory-checksum and rejects unsorted/duplicate/out-of-range chunk ids and payload-length mismatches (probe 04).
- A coarsened 5 m grid round-trips bit-identically from a delayed delta (probe 05).
- `gridQualityFactorFor` is genuinely consumed by settlement (`crop-completion.ts`, `crop-completion-harvest.ts`, `observe-views.ts`), so grid quality is not advisory-only.
