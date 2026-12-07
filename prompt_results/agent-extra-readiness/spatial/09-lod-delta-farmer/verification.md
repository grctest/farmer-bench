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
