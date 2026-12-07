# Stage 8: Drainage and water interaction

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Default tile | `tile-drainage.ts:70-75` `DEFAULT_TILE_SYSTEM` (15 m / 1.1 m / 12 mm/day / 95,000¢/acre) | source-verified |
| Install | `tile-drainage.ts:161` `installTile` | source-verified |
| Drainage for soil water | `tile-drainage.ts:229` `tileDrainageForSoilWater` | source-verified |
| Waterlogging factor | `tile-drainage.ts:293` `drainedWaterloggingFactor` (WFPS band) | source-verified |
| Trafficability gain | `tile-drainage.ts:368` `drainageTrafficabilityGain` | source-verified |
| Blowout probability | `tile-drainage.ts:465` `tileBlowoutProbability` → `agronomy-field-weather.ts:97` | source-verified |
| Apply blowout | `agronomy-field-weather.ts:191` `applyTileBlowout` | source-verified |
| Repair blowout | `crop-interventions.ts:189` `repairTileBlowout` | source-verified |
| Night effects | `tile-drainage.ts:748` `drainageNightEffects` → `automation.ts:305` | source-verified |
| Consumed by agronomy | `agronomy.ts:1741` `drainedWaterloggingFactor`, `agronomy-field-weather.ts:315` `tileDrainageForSoilWater` | source-verified |

Drainage modifies the persisted field water state in the Night/agronomy sweep, a
blowout is applied at `agronomy-field-weather.ts:191`, and repair is a live
intervention (`crop-interventions.ts:189`). Whether a failed outlet surfaces as
an explicit agent-visible alert was not exhaustively traced.

Stage 8 verdict: **fully functional** for install/drain/blowout/repair wiring
(source-verified); failure visibility partially verified.
