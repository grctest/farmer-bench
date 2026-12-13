# Findings and fixes

Counts: Critical 0, High 1, Medium 0, Low 0.

## F27-01 - High - VRI changes delivered depth per zone but permit and energy are charged on the full nominal depth

- **Evidence (source-verified):**
  - `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation` (`:100-120`) returns per-zone `effectiveMm = appliedMm x factor` with zone acres.
  - `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` acreage-weights those into `effectiveMm` for the soil (`:1848-1858`), but computes the permit charge and energy from the nominal depth: `volumeMl = irrigationVolumeLitres(appliedMm, order.acres) / LITRES_PER_ML` (`:1879-1885`), `rights.map(... usedMl + volumeMl)` (`:1894-1907`). Zone factors are caller-bounded 0.5..1.5 and are not normalized (`setVariableIrrigation`, `:136-180`).
- **Impact:** with equal zones averaging below 1 (e.g. two zones at 0.5), the soil receives half the depth but the right is debited and energy paid for the full depth - paid water is discarded. With zones averaging above 1 (e.g. 1.5), the soil receives 1.5x the depth while the right is debited 1x - uncharged water. This is economically exploitable in the high direction and wasteful in the low direction.
- **Exact fix:** in `applyIrrigateCompletion`, derive the physical delivered depth from the VRI settlement (the acreage-weighted zone `effectiveMm` before stage/uniformity/setback factors) and use that for `volumeMl`, pumping energy and the right debit, while soil continues to receive the effectiveness-adjusted depth. Alternatively normalize zone factors so their acre-weighted mean is 1 and reject non-normalized maps in `setVariableIrrigation`.
- **Positive regression:** Two equal zones at 0.5 -> `usedMl` increases by half the full-depth charge and soil gains 0.5x; two equal zones at 1.5 -> `usedMl` increases by 1.5x and soil gains 1.5x.
- **Negative regression:** Uniform factors of 1 across all zones -> `usedMl`/energy equal today's values exactly, so standard runs are unchanged.
