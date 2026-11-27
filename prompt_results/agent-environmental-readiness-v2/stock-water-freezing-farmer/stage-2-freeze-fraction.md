# Stage 2 — Freeze fraction

**Question:** how is `waterFreezeFraction` computed and learned by the agent?

## Source-verified mechanics

- `waterFreezeFraction(tMinC, heated = false)` (`src/farmbench/engine/livestock-reserves.ts:100-110`): `heated → 0`; `tMin > 0 → 0`; `tMin <= -15 → 1`; `tMin <= -5 → 0.75`; otherwise `min(1, max(0, -tMin/5)*0.5 + 0.25)` (a shallow-trough curve from 0.25 at 0 °C to 0.75 at −5 °C).
- It is the single freeze authority for: `reserveQualityReport` (`livestock-reserves.ts:319-323`), `winterRationForHousing` (`grazing.ts:471`), `checkRotation` / `paddockWaterShare` (`grazing.ts:382,408`), and the tick's `thermalReserveForHerd` (`livestock-tick.ts:287`) and `waterAvailabilityForHerd` (`livestock-tick-helpers.ts:206-210`).
- Agent learning paths: `get_herd_status.water.frozenFraction`, `get_observation.herds[].frozenFraction`, and `manage_water_ops action=trough` which returns `frozenFraction` and `clear` (`water-operations.ts:494-499`).

## Gaps / broken

- `checkStockWater` uses raw `dailyWeather` (`water-operations.ts:441`); other consumers use regime-aware weather. Under a cool regime the same day can yield two different frozen fractions.
- `waterFreezeFraction` is piecewise-linear rather than a physical ice fraction; values are explicitly provisional in `lat.md/nutrient-herd-detail#Reserves and mortality`.

**Verdict:** works — one helper, multiple live consumers; read/tick weather divergence is the defect. **Runtime-probed: none.**
