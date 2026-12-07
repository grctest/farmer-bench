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
