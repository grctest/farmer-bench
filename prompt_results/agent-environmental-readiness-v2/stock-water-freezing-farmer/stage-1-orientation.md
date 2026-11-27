# Stage 1 — Orientation

**Question:** does the agent see freeze forecast, stock-water status, drinkable share, reserve cover and paddock water share?

## Source-verified reads

- `get_observation` publishes per-herd `frozenFraction`, `drinkableWaterL`, `drinkableSharePct` and `heaterEffective` (`src/farmbench/engine/observe-views.ts:2127-2147`), plus `weather.tMinC` from regime-aware `weatherForRunDay` (`observe-views.ts:1450-1459`).
- `get_herd_status` publishes `water: { frozenFraction, drinkableWaterL, drinkableSharePct, heaterEffective }` (`src/farmbench/tools/registry/foundation.ts:418-440`) and reserve cover through `reserveQualityReport` (`:227-238`).
- `manage_water_ops action=status` returns `frostArms`, last three `troughChecks`, `heatedTroughs`, pivots, outlets and `waterOpsAlerts` ids (`src/farmbench/tools/registry/water-operations.ts:204-243`).
- Paddock water share is published by `move_herd`-related reads via `paddockWaterShare` (`src/farmbench/tools/registry/housing.ts:535,566`).

## Gaps / broken

- `checkStockWater` derives its freeze fraction from raw `dailyWeather(seed, clock.day)` (`src/farmbench/engine/water-operations.ts:441`), not `weatherForRunDay`, so under a cold regime the dedicated water tool can under-report freezing relative to the tick and the general observation.
- Frozen share is reported on `herd.waterQuality.frozenFraction`, which only exists when the seam is present; a herd without it shows no frozen share even on a −20 °C night (the tick's water-availability helper still applies the freeze).

**Verdict:** works through observation, with a regime-blind dedicated tool. **Runtime-probed: none.**
