# Stage 9: Drainage interaction

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

Irrigation and drainage mutate one `field.soil.waterMm`:

| Direction | Symbol | file:line | Evidence |
|---|---|---|---|
| Drain out | `tileDrainageForSoilWater` via `updateSoilWithFlux` | `src/farmbench/engine/tile-drainage.ts:229-243`; `src/farmbench/engine/agronomy-field-weather.ts:315-320` | source-verified |
| Retention | `controlledDrainageRetention` (35-60%) | `src/farmbench/engine/water-operations.ts:764-777` | source-verified |
| Outlet control | `setDrainageOutlet` / `setDrainageBlocked` through `manage_water_ops` | `water-operations.ts:698-760`; `src/farmbench/tools/registry/water-operations.ts:246-345` | source-verified |
| Throttle | blowout x0.15, blocked x0.25, condition, asset service | `tile-drainage.ts:185-203` | source-verified |
| Water in | `applyIrrigateCompletion` | `src/farmbench/engine/water-rights.ts:1670-2035` | source-verified |
| Ponding | `pondDepthMmForField` uses the drainage gain | `tile-drainage.ts:275-291`; persisted `automation.ts:340-343` | source-verified |

Over-irrigation plus a blocked outlet compounds: the pass adds water while
drainage is throttled to a quarter, and controlled outlets deliberately retain
more. The exact mm balance is a runtime quantity and is not re-probed. Stage
verdict: **fully functional** (shared-state interaction verified from source).
