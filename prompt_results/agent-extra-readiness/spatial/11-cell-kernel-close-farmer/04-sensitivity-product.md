# Stage 4 — Sensitivity product

Question: verify `q_day` is the product of channel means raised to the default sensitivities, not an arithmetic blend.

## What the source shows

- `closeDayCell` (`src/farmbench/engine/spatial/kernels.ts:271-309`): for each of the six channels it computes `mean = sum / weight` (thermal uses the GDD weight or the unweighted fallback), clamps to [0,1], and multiplies `qDay *= clampQuality(mean) ** sensitivity`. That is a geometric product, not an arithmetic blend.
- It validates that the supplied sensitivities sum to 1 within `1e-6` and throws otherwise (`kernels.ts:294-298`).
- `DEFAULT_SENSITIVITIES` (`kernels.ts:313-320`): water 0.25, nutrient 0.2, thermal 0.2, pest 0.15, physical 0.1, management 0.1 → **sum = 1.0**. Matches the documented contract in `lat.md/spatial-internals.md#Cell kernels`.
- Live caller passes exactly `DEFAULT_SENSITIVITIES` (`src/farmbench/engine/spatial/grid-tick.ts:1043-1047`).
- `qDayForCell` (`src/farmbench/engine/spatial-nutrients-spray-health.ts:1164-1190`) implements the same geometric form but defaults missing sensitivities to equal `1/6`. It has **no production caller** (see `07-live-versus-diagnostic.md`).

## Verdict

**PASS.** The live close is a weighted geometric product with weights summing to exactly one; the arithmetic code matches the documented formula. The equal-weight variant is only a dead diagnostic.
