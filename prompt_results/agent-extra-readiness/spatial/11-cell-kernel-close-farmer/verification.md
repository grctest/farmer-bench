# Verification — 11 cell kernel close

## What was verified

- `closeNightChunks` is the live Night close (`grid-tick.ts:885-1008`) and calls
  `closeDayCell` per dirty cell with `DEFAULT_SENSITIVITIES` (`grid-tick.ts:969-973`).
- `DEFAULT_SENSITIVITIES` sums to 1 (`kernels.ts:306-313`).
- Product form `Π Q_c^{s_c}` with zero-GDD fallback (`kernels.ts:288-301`).
- Accumulators/weights zeroed and dirty bits cleared after close (`grid-tick.ts:974-985`).
- `qDayForCell` has no live caller; `gridQualityFactorFor` is used by harvest settlement
  (`crop-completion-harvest.ts:426`, `crop-completion.ts:1415`) and per-zone NAV
  (`realism/zone-nav.ts:54`).
- `get_grid_status` exposes `lastNightClosed`, checksums and (transient) qDay stats
  (`tools/registry/grid.ts:95-120`).

## What was not verified

- No runtime: `bun run farmbench smoke`, `bun test tests/unit/engine/grid-tick-wiring.test.ts`
  and the frozen-March zero-GDD probe were not executed.
- Numerical equivalence of the zero-GDD fallback on a real frozen day.

## Queries used

- `rg -n "qDayForCell|qDayRollup|zoneMean|zoneStripsForField|hashCells\(|lodEstimateParityNote|resampleFieldGridToCellM" src/farmbench -g '*.ts'`
- `rg -n "gridQualityFactorFor|snapshotFieldGrid|persistGrid|grid-snapshots" src/farmbench -g '*.ts'`

## Evidence summary

| Class | Count |
|---|---|
| source-verified | all claims |
| committed-artifact | grid snapshot format |
| runtime-probed | none |
| historical | none |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime not re-probed.

## Enhancement pass

Re-verified in place against current `src/farmbench` (no bash, no bun, no dispatcher).

- **Re-verified (source-verified):** `lastStats` lifecycle (`grid-tick.ts:273-279`, `:1263-1265`,
  `:1273`); durable `gridQuality` write (`:1147-1153`); Night close and kernel call
  (`:885-1008`, `:969-973`); accumulator/dirty reset (`:974-985`); zero-GDD fallback
  (`kernels.ts:276-302`); `DEFAULT_SENSITIVITIES` sum 1 (`kernels.ts:306-313`);
  `qDayForCell` no-caller and 1/6 defaults (`spatial-nutrients-spray-health.ts:1164-1190`);
  settlement consumers (`crop-completion-harvest.ts:426`, `crop-completion.ts:1415`,
  `realism/zone-nav.ts:38-58`); `get_grid_status` display (`tools/registry/grid.ts:95-120`);
  world-scoped store (`grid-tick.ts:289-309`); snapshot/restore omitting `lastNightClosed`
  (`:1359-1436`).
- **Could not be re-verified:** numerical equivalence of the zero-GDD fallback on a real frozen
  day and the `grid-tick-wiring` test (runtime not re-probed).
- **Read/grep queries used:** `grep qDayForCell`, `grep accumulateQualityTick`,
  `grep gridQuality`, `grep lastNightClosed`, `grep runningDayQ|tickWeightThermal|thermalUnweighted|thermalCount`,
  `grep gridWorld|rollupCache`, plus direct reads of `kernels.ts:240-313`,
  `grid-tick.ts:240-309, 640-1030, 1030-1200, 1200-1470`, `spatial-nutrients-spray-health.ts:1140-1210`,
  `tools/registry/grid.ts:60-131`, `realism/zone-nav.ts:25-75`, `state/invariants.ts:1250-1289`,
  `state/record-state.ts:1-60`, `lat.md/spatial-realism.md`, `lat.md/engine-support.md`.
- **Evidence classes:** source-verified for every claim in this pass; committed-artifact
  (grid snapshot format) and runtime-probed: none re-checked; historical: none.
