# Stage 8 — Drainage and water interaction

**Verdict: Partially functional (source-derived; runtime not re-probed).**
Tile installation, drainage design, waterlogging relief, trafficability gain, blowout/repair and maintenance are live. The home-place farmstead water feature is lost after re-acquisition because new fields omit `parcelFeatures`; and the Night `drainageNightEffects.drainedMm` is computed but not persisted (tile drainage is applied by the agronomy flux instead).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `DEFAULT_TILE_SYSTEM` 15 m / 1.1 m / 12 mm/day / 95,000¢/ac | `src/farmbench/engine/tile-drainage.ts:96-102` | source-verified |
| `installTile` + cost | `tile-drainage.ts:228-248`; `install_tile` handler `registry/field-work.ts:1422-1620`; charges `structures`/`cash` | source-verified |
| `tileDrainageForSoilWater` with retention and hours | `tile-drainage.ts:311-334`; called `agronomy-field-weather.ts:306-314` and `automation.ts:360` (advice) | source-verified |
| `drainedWaterloggingFactor` (0.55–0.8 WFPS) | `tile-drainage.ts:375-416`; called `agronomy.ts:1858`, `spatial-nutrients-spray-health.ts:466` | source-verified |
| `drainageTrafficabilityGain` capped 0.25 | `tile-drainage.ts:450-465`; persist via `drainageNightEffects` (`tile-drainage.ts:905-944`) | source-verified |
| `tileBlowoutProbability` / storm gate / cooldown | `tile-drainage.ts:556-671,712-735`; roll in `agronomy-field-weather.ts:180-215` | source-verified |
| `applyTileBlowout` / `repairTileBlowout` (8% repair) | `tile-drainage.ts:674-750`; `repair_tile` `registry/infrastructure.ts:1149-1210`; `get_drainage_status` publishes blowout + enabling tool | source-verified |
| `drainageNightEffects` maintenance/decay and yard runoff | `tile-drainage.ts:905-944`; called `automation.ts:363`; Night wiring `scheduler/index.ts:2326` → `runNightAutomations` | source-verified |
| Home-place water right when field has features | `water-rights.ts:185-194` (`parcelSupportsIrrigation` includes `home_yard`); `ensureFieldWater` (`water-rights.ts:257-280`) | source-verified |
| New fields lack `parcelFeatures` | `create_lease` `leases.ts:585-611`; `buy_land` `leases.ts:1145-1167`; `bid_on_land_auction` `land-auctions.ts:37-54,556-566` | source-verified |
| Consumers that lose the water system | `water-operations.ts:700-704`; `observe-alerts.ts:4220-4270`; `land-auctions.ts`/`water.ts` fall back to catalog | source-verified |
| Night does not persist shallow drainage | `advanceDrainageNight` (`automation.ts:334-455`) does not write `effects.drainedMm` to `field.soil.waterMm`; agronomy does | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public tools | `install_tile` (`field_work`, M/A/E, order 19), `get_drainage_status` (`operations`, `*`, order 60.01), `repair_tile` (`operations`, M/A/E, order 60.02), `manage_water_ops` |
| Engine | `installTile`, `tileDrainageForSoilWater`, `drainedWaterloggingFactor`, `drainageTrafficabilityGain`, `tileBlowoutProbability`, `applyTileBlowout`, `repairTileBlowout`, `drainageNightEffects` |
| Scheduler/Night | `runNightAutomations` → `advanceDrainageNight`; Day/Night agronomy flux applies tile drainage and rolls storm blowout |
| Persisted state | `field.drainage` (tile, condition, blowout, cooldown, outlet, waterway), `field.soil.waterMm` via flux |
| Invariants | `assertDrainageState` bounds design and gain 0..0.25 (`invariants-extra.ts#assertDrainageState`) |
| Observation | `get_field_status` `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`; `get_drainage_status` effective capacity and storm probability; `DRAINAGE_NIGHT`/`DRAINAGE_MAINTENANCE` notices |
| Ledger/NAV | install debits `structures`, annual maintenance to `utilities`, blowout repair to `repairs`/cash; drainage has no separate NAV bucket |

## Findings

- **HP-04 (High): re-acquired home_place_40 loses its farmstead water package.** New fields from `create_lease`, `buy_land` (non-buyout) and `bid_on_land_auction` omit `parcelFeatures`. Since `parcelSupportsIrrigation(field.parcelFeatures)` is the authority for `ensureFieldWater` and `manage_water_ops`, a home place sold and re-leased through `create_lease` or the day-250 rent auction loses the `home_yard` well and its `home_yard` setbacks; `get_field_status` hides this by reading the catalog fallback. Fix: copy `parcel.features` into every field creator. Regression: sell and re-lease home_place_40; `get_field_status` and `fieldWaterBudgetView` must still expose a well/water right and the home-yard setbacks.
- **HP-15 (Low): `drainageNightEffects.drainedMm` is advisory only.** The Night pass computes `drainedMm` but never writes it to soil water; the actual drainage is applied by the quarter-day agronomy flux (`agronomy-field-weather.ts:295-320`). The prompt's claim that Night drainage changes persisted water state is inaccurate, though the physical effect exists through agronomy. Fix: either persist the Night result or correct docs/observation to name the agronomy flux as the sole writer. Regression: a tiled saturated field must lose the same mm of water once per day regardless of which seam is credited.
- **HP-16 (Low): tile condition decay is cancelled by same-night upkeep.** `advanceDrainageNight` applies `decayTileCondition` then adds `TILE_CONDITION_DECAY_PER_YEAR` back when the day-1 maintenance is charged, leaving condition at 1 for every fully maintained field. Fix: either remove the condition-decay claim or apply wear net of maintenance explicitly. Regression: condition must fall over a year of unpaid maintenance and recover only through repair.
