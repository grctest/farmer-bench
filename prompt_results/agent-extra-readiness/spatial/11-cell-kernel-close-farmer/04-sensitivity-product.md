# Stage 4 — Sensitivity product

Question: is `q_day` the product of channel means raised to the default sensitivities, not an arithmetic blend?

## What works

- **source-verified** `closeDayCell` (`kernels.ts:259-287`) builds `qDay = Π clampQuality(mean_channel) ** sensitivity_channel` and throws when the sensitivities do not sum to 1.
- **source-verified** `DEFAULT_SENSITIVITIES` (`kernels.ts:290-298`) is water .25, nutrient .2, thermal .2, pest .15, physical .1, management .1 = 1.0, and the close passes it explicitly (`grid-tick.ts:1372-1375`).
- **committed-artifact** `tests/unit/engine/p1-spatial-realism.test.ts:277-297` asserts `qDayForCell(acc, sensitivities)` matches the canonical `closeDayCell` product when given the same sensitivities.

## Gaps

- **`qDayForCell` defaults to equal 1/6 weights** (`spatial-nutrients-spray-health.ts:1169-1195`), so a caller using the default gets a different blend from settlement, and it has no live caller (stage 7).

## Fix

- Default `qDayForCell` to `DEFAULT_SENSITIVITIES` (imported from kernels) or delete it.
