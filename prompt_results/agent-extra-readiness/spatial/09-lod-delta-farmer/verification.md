# Verification — 09 LOD-delta farmer

## What was verified

- `decideLOD` ladder is bounded `1 → 5 → 10` and always sets a warning when degraded
  (`lod.ts:97-118`); `enforceLOD` throws if degraded without warning (`lod.ts:78-80`).
- `DEFAULT_MAX_GRID_MB = 256`, `LAYER_BYTES = 4`, `GRID_ESTIMATE_LAYERS = 27`
  (`lod.ts:33-36`, `grid-tick.ts:151-152`).
- `ensureFieldGrid` is the live caller of `decideLOD`/`enforceLOD`, and its reuse guard compares
  exact memory to the cap (`grid-tick.ts:439-453`).
- LOD warning becomes a `GRID_LOD_DOWNGRADE` notice (`grid-tick.ts:1099-1114`) published by the
  observation builder (`observe-views.ts:3495`).
- `encodeDelta`/`decodeDelta` are live through `grid-tick.ts` into
  `persistence/grid-snapshots.ts`; the round-trip preserves dirty chunks exactly and verifies a
  checksum.
- Closed q_day feeds harvest settlement (`crop-completion-harvest.ts:426`) and per-zone NAV
  (`realism/zone-nav.ts:54`).

## What was not verified

- No runtime probe: no `bun test`, no dispatcher probe, no model provider. All gates marked
  source-verified.
- Actual activation of a downgrade in the opening scenario (arithmetic suggests it does not
  happen at the default cap).

## Queries used

- `rg -n "decideLOD|estimateGridMB|enforceLOD|lodBriefingWarning|DEFAULT_MAX_GRID_MB|GRID_ESTIMATE_LAYERS|GRID_LOD_DOWNGRADE" src/farmbench -g '*.ts'`
- `rg -n "computeDirtyChunks|encodeDelta|decodeDelta|encodeFieldDelta|decodeFieldDelta|encodeRecordFieldDelta" src/farmbench -g '*.ts'`
- `rg -n "gridQualityFactorFor|snapshotFieldGrid|persistGrid|grid-snapshots" src/farmbench -g '*.ts'`
- `rg -n "lodEstimateParityNote|resampleFieldGridToCellM|zoneMean|hashCells\(" src/farmbench -g '*.ts'`

## Evidence summary

| Class | Count |
|---|---|
| source-verified | all claims |
| committed-artifact | persistence delta format (`grid-snapshots.ts`) |
| runtime-probed | none |
| historical | none |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime not re-probed.

## Enhancement pass

Re-verified against current source (read/grep only; no bash, no bun test, no harness, no lat
CLI, no dispatcher probe):

- F09-01: ensureFieldGrid grid-tick.ts:445-453 still compares exact `gridMemoryBytes` with
  `maxGridMB`; decideLOD lod.ts:105 still accepts 10 m over budget; ensureFieldGrid still runs
  every tick (:1088) and reallocs at :454-463. Confirmed (High).
- F09-02: cellsAt lod.ts:48-50 floor vs gridGeometryFor grid.ts:71-72 ceil; lodEstimateParityNote
  is called only from resampleFieldGridToCellM (layers.ts:344), which is uncalled; the parity
  note also assumes a square field (lod.ts:134). Confirmed (Medium).
- F09-03: no engine caller, but scripts/bench/parallel-bench.ts:198-203 calls
  computeDirtyChunks with encodeDelta/decodeDelta. Corrected scope (Medium kept).
- F09-04: lodBriefingWarning only from enforceLOD (lod.ts:77), enforceLOD only under strict
  (grid-tick.ts:439-442). Confirmed (Low).
- F09-05: lodWarned is written at grid-tick.ts:1100 and read at :1426 (`existing?.lodWarned
  ?? true`), so "never read" was wrong; it is still not a dedupe source and not persisted.
  Corrected (Low).
- F09-06: notice id has no cellM and is deduped against state.notices (grid-tick.ts:1101-1114);
  prompt.ts:694 shows only the last 25 notices. Confirmed (Low).
- F09-07: gridMemoryBytes (layers.ts:354-361) still excludes the two entry-local thermal
  arrays (allocated grid-tick.ts:477-478), ~2/27 = 7.4% under-count. Confirmed (Low).
- F09-08: 40 acres ≈ 161,874 m² × 27 layers × 4 B ≈ 17.5 MB < 256 MB; no public
  `--max-grid-mb` flag exists. Confirmed (Low, arithmetic).

Could not re-verify: an actual downgrade or a reallocation-thrash over a 365-day run -
**runtime not re-probed** (no dispatcher probe authorized).

Queries used in this pass: `rg "lodWarned|computeDirtyChunks|lodEstimateParityNote|resampleFieldGridToCellM" src/farmbench`,
`rg "gridMemoryMBForEstimate|ensureFieldGrid" src/farmbench/engine/spatial/grid-tick.ts`,
`rg "max-grid-mb|maxGridMB" src/farmbench -g '*.ts'`,
`rg "computeDirtyChunks|encodeDelta|decodeDelta" scripts`,
`rg "encodeDelta|decodeDelta" src/farmbench -g '*.ts'`,
`rg "state\.notices" src/farmbench/engine -g observe.ts`,
`rg "notices: \[\]|notices\.slice|NOTICE_HISTORY|notices\.length >" src/farmbench -g '*.ts'`,
plus reads of lod.ts (full), grid-tick.ts:395-504,1078-1107,1260-1289,1338-1362,1360-1449,1490-1600,
layers.ts:348-362, grid.ts:45-89, snapshot-delta.ts (full), io.ts:40-159,
prompt_results stage documents, and lat.md/spatial-internals.md:33-44.

Evidence-class summary for this pass: source-verified 8 findings (6 confirmed + 2 corrected);
committed-artifact 0; runtime-probed 0; historical 0. No stage
document was edited: all stage verdicts and material claims still matched source (the
bench-only caller and the lodWarned read do not change any stage verdict).
