# Stage 8 — Drainage and water interaction

**Stage verdict: Partially functional (state caveat F1).** Tile design, waterlogging/trafficability effects, blowout/repair and Night drainage are live and change persisted water state; a bought pivot field still lacks the `parcelFeatures` marker that identifies its irrigation system to some engine paths.

## Persona / evidence

Seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days. Source-verified; no runtime probe.

## Complete trace

- **Public tools:** `install_tile` (field_work, M/A/E, 1382), `repair_tile` (operations, 1044), `get_drainage_status`, `manage_water_ops` (water-operations, block/unblock outlet), `irrigate_field`, `schedule_irrigation`, `buy_water_right`, `test_well`, `set_field_setbacks`, `get_water_status`, `repair_burst_pipe`.
- **Registration / availability:** all single registrations; `install_tile` refuses frozen ground, existing tile, insufficient cash, and ignores caller design args (`spacingM`, `depthM`, coefficient) via `ignoredArgs`; `repair_tile` requires an actual blowout and cash.
- **Engine / constants:** `tile-drainage.ts#DEFAULT_TILE_SYSTEM` = 15 m spacing / 1.1 m depth / 12 mm/day / 95,000¢/acre (70–75); `TILE_DESIGN_BOUNDS` reject unbounded callers; `installTile` (161), `tileDrainageForSoilWater` (230), `drainedWaterloggingFactor` (294, WFPS 0.55–0.8), `drainageTrafficabilityGain` (369, cap 0.25), `tileBlowoutProbability` (466), `stormTileBlowoutProbability` (518), `applyTileBlowout` (573), `repairTileBlowout` (592), `drainageNightEffects` (750), `setOutletBlocked` (171).
- **Live callers:** `installTile` in `field-work.ts:1439` and `coop-system.ts:917`; `tileDrainageForSoilWater` in `agronomy-field-weather.ts:312` and `tile-drainage.ts#drainageNightEffects` (called by `automation.ts:357`); `drainedWaterloggingFactor` in `agronomy.ts:1823` and `spatial-nutrients-spray-health.ts:457`; `drainageTrafficabilityGain` read at `tile-drainage.ts:421`; `applyTileBlowout` at `agronomy-field-weather.ts:188`; `repairTileBlowout` at `infrastructure.ts:1088` and `crop-interventions.ts:189`; `setOutletBlocked` via `manage_water_ops` block/unblock.
- **Scheduler / Night:** `agronomy-field-weather.ts#settleFieldWeatherAndSoil` rolls a seeded storm blowout on the `weather` stream, emits one `TILE_BLOWOUT` notice and queues a `repair_tile` work order; `updateSoilWithFlux` is the sole writer of tile drainage to soil water, with a one-time `DRAINAGE_NIGHT` notice; `automation.ts#advanceDrainageNight` applies `drainageNightEffects`.
- **Persisted state / invariants:** `FieldState.drainage` (tileInstalled, tile, condition, blowout, outletBlocked, runoff stamps); `invariants-extra.ts#assertDrainageState` bounds design to the envelope and gain to 0..0.25.
- **Observation / recovery:** `get_field_status` publishes `drainage` and `drainageAssessment` advisory; `get_drainage_status` reads condition, effective coefficient and storm blowout odds; a blowout is visible (`tileBlowout`) and repairable via `repair_tile`; outlet block/unblock is actionable via `manage_water_ops`.
- **Water-right gate:** `water-rights.ts#parcelSupportsIrrigation` (185) is true for pivot/home-yard; `ensureFieldWater` (257) lazily creates a right only when features imply one or a right already exists; `buy_water_right` (`water.ts:318,443`) calls `acquireWaterRight` directly and posts cash once. F1: a bought pivot field carries no `parcelFeatures`, but tool-layer gates resolve catalog features (`field-work-irrigation-gates.ts:61–74`, `water.ts:68–76`), so irrigation still works after an explicit right purchase.

## Evidence matrix

| Claim | Source | Class |
|---|---|---|
| Tile design constants and bounds | `tile-drainage.ts#DEFAULT_TILE_SYSTEM/#TILE_DESIGN_BOUNDS` | source-verified |
| Drainage helpers reach soil water, yield, trafficability and Night | callers in `agronomy-field-weather.ts:188,312`; `agronomy.ts:1823`; `automation.ts:357` | source-verified |
| Blowout visible and repairable once | `infrastructure.ts#repair_tile`; `agronomy-field-weather.ts:188` | source-verified |
| Bought field loses `parcelFeatures` | `leases.ts:984–995`; `water-operations.ts:680` | source-verified (F1) |

**Findings:** F1 (High).
