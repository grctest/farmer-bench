# Stage 2 — Baseline snapshot

## Question

At the start of a `--seed 1` season, can the harness snapshot every id set?

## Evidence

- **Runtime-probed:** `createRun({seed:'1'})` opening machine ids were `utility_tractor_75, row_crop_tractor_150, planter_8row, combine_class7, grain_header_20ft, corn_header_8row, grain_truck_25t, sprayer_pull_60ft, chisel_plow_12ft, field_cultivator_15ft`; opening inventory lots `L-001..L-004` with integer quantities.
- **Source-verified:** all id-bearing collections live on `FarmState` (`state/types.ts`) and are directly snapshottable by a harness; the direct hub call on the baseline state passed in `out-integ.json`.

## Verdict

**Works.** No finding at this stage.
