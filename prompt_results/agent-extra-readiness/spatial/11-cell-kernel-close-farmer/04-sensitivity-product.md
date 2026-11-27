# Stage 4 — Sensitivity product

## Question

Verify `q_day` is the product of channel means raised to the default sensitivities, not an arithmetic blend.

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell kernels` (line 11) states the contract as `q_day = prod Q_c^s_c` using `DEFAULT_SENSITIVITIES` "which sum to one". The kernel comment (`kernels.ts:262-269`) repeats that `Q_c = sum / weight` and the sensitivities must sum to 1. `spatialNutrientSprayThresholdTable()` (`spatial-nutrients-spray-health.ts:176-180`) publishes the same `Π Qc^sc` row as a locked magnitude.

## What works

- `DEFAULT_SENSITIVITIES` is exactly `{water: 0.25, nutrient: 0.2, thermal: 0.2, pest: 0.15, physical: 0.1, management: 0.1}` (`kernels.ts:305-312`); probe B summed it to **1**.
- `closeDayCell` implements a true geometric product: `qDay *= clampQuality(mean) ** sensitivity` (`kernels.ts:287-300`) with a `Number.isFinite` guard (`301`). Probe B supplied channel means `{water .5, nutrient .8, thermal .9, pest .7, physical .6, management .4}` and got `closeDayCell = 0.6471349127825232`, bit-equal to the independently computed product, while the arithmetic weighted blend was `0.67` (Δ `-0.0228650872`). The pure contract holds.
- The live close passes `DEFAULT_SENSITIVITIES` explicitly (`grid-tick.ts:625-629`), so the live kernel is not using a different weight set.

## What is broken or missing for an AI agent

- **The product is computed from degenerate means on the production path.** Four channels are hard-coded 1 (`grid-tick.ts:498-504`), and the default cellM 10 reallocation leaves all six means at 0 at Night (F1/F5). Probe C: `fieldQDay 0`; probe E (cellM 1): `fieldQDay 1` on every closed night. Neither 0 nor 1 reflects the agronomic channel means the contract describes — the product operation is correct but its inputs are not.
- **A second product implementation disagrees with the live one.** `qDayForCell` (`spatial-nutrients-spray-health.ts:1113-1139`) defaults to equal `1/6` weights. Probe B on the same means: `qDayForCell = 0.6265205162024869` vs live `0.6471349127825232`. With no production caller (F6), a reader of the published helper or docs would compute a different `q_day` than the kernel wrote.
- **A third implementation exists in the bench/restore path.** `benchNightClose` (`io.ts:179-219`) recomputes `q_day` with thermal weight fallback `1` when GDD weight is 0 — different from `closeDayCell`'s unweighted-mean fallback — and has no caller anywhere.

## Fix

1. Keep `closeDayCell` and `DEFAULT_SENSITIVITIES` as the single source of truth; make `qDayForCell` delegate to `closeDayCell` with `DEFAULT_SENSITIVITIES` (or delete it), and align `benchNightClose` with the same fallback.
2. After fixing F1/F5, add an in-tick probe asserting `fieldQDay` equals the product of the six measured channel means within tolerance, and that it differs from the arithmetic blend by the expected amount (the probe-B fixture can be reused).
3. Publish the six weights through `get_grid_status` so an agent can explain a low `q_day`.

## Evidence citations

`src/farmbench/engine/spatial/kernels.ts#closeDayCell:270-302`, `#DEFAULT_SENSITIVITIES:305-312`; `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks:497-505`, `#closeNightChunks:625-629`; `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell:1113-1139`, `#spatialNutrientSprayThresholdTable:176-180`; `src/farmbench/engine/spatial/io.ts#benchNightClose:179-219`; `--seed 1` probe B fields `sensitivitySum`, `productVsArithmetic`, `diagnosticVsLive`; probe C `fieldQDay: 0`; probe E `fieldQDay: 1`.
