# Stage 4 — Sensitivity product

**Question:** verify `q_day` is the product of channel means raised to the default sensitivities, not an arithmetic blend.

## What the docs promise

- `lat.md/spatial-internals.md#Cell kernels`: `q_day = prod Q_c^s_c` using `DEFAULT_SENSITIVITIES` (which sum to one); a single failed channel drives quality toward zero.

## What the code does (source-verified)

- `DEFAULT_SENSITIVITIES` (`src/farmbench/engine/spatial/kernels.ts:324-331`):
  `water 0.25, nutrient 0.20, thermal 0.20, pest 0.15, physical 0.10, management 0.10` → sum **1.0**.
- `closeDayCell` (`kernels.ts:290-322`):
  - returns `1` when both `plain` weight and `thermalCount` are ≤ 0 (no samples → neutral);
  - validates `|sum(sensitivities) - 1| <= 1e-6`, else throws `RangeError('quality sensitivities must sum to 1')`;
  - loops the six channels, computes `mean = qualityChannelMean(...)`, and multiplies `qDay *= clampQuality(mean) ** sensitivity` — a geometric product, not an arithmetic blend;
  - returns `0` if the product is non-finite.
- Live call: `closeNightChunks` passes `DEFAULT_SENSITIVITIES` (`grid-tick.ts:1443`).
- `qDayForCell` (`src/farmbench/engine/spatial-nutrients-spray-health.ts:1182`) implements the same product with equal `1/6` defaults; it has no live caller (see stage 7 / F-01) and is only cross-checked against `closeDayCell` in `tests/unit/engine/p1-spatial-realism.test.ts:277`.

## Runtime evidence

- Probe P1 (`probe-kernel.ts`): `sensitivitySum = 1`; channels `{water,nutrient,pest,physical,management}=0.8, thermal=0.5` (zero GDD) → `qDay = 0.7282256812104322`, exactly the analytic `0.8^0.8 * 0.5^0.2`; a single 0 channel → `qDay = 0`; empty running → `1`; `{water:0.5}` → throws `quality sensitivities must sum to 1`.
- Probe P2 stressed variant (live 64×64, `N=P=K=0`, `waterMm=10`): channel means `{water:0, nutrient:0, thermal:1, pest:1, physical:1, management:1}` → `qDay` raster 0 on all 4,096 cells and `qDayByZone['Z-01'] = 0`. This is decisive evidence for a geometric product (an arithmetic blend would have yielded ~0.6).

## Status

- Evidence class: `source-verified` + `runtime-probed`.
- **Works:** the live close uses the documented product with the documented default weights that sum to 1.
- **Gap:** the docs/published helper `qDayForCell` uses equal `1/6` weights and is never called live; a reader could think it is the settlement authority (F-01).
