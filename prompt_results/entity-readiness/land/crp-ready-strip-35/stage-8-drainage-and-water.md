# Stage 8 — Drainage and water interaction

## Scope

Tile installation, drained soil-water flux, waterlogging/trafficability relief, blowout probability, repair and Night drainage effects on `crp_ready_strip_35`.

## Audit frame

Seed `"1"`, ruleset `realism_v1`, canonical standard opening, 365-day horizon. Source-only; no dispatcher probe.

## Trace

| Gate | Result | Exact source / evidence | Class |
|---|---|---|---|
| Install tool | Pass | `install_tile` (`src/farmbench/tools/registry/field-work.ts:1422`, order 19, domain `field_work`, phase `M/A/E`). Accepts `fieldId`/`field_id`; rejects unknown/already tiled/frozen fields. One registry entry. | source-verified |
| Default design | Pass | `DEFAULT_TILE_SYSTEM` (`src/farmbench/engine/tile-drainage.ts:96`) is 15 m spacing, 1.1 m depth, 12 mm/day, 95,000¢/acre. For 35 acres the install cost is **3,325,000¢**. Design overrides are bounded by `TILE_DESIGN_BOUNDS`. | source-verified (arithmetic) |
| Install mutation | Pass | `installTile` writes `tileInstalled`, the design and condition; the tool posts a ledger debit to `structures` and credit to cash (`field-work.ts:1600-1640`) and persists the drainage record. Dry-run rejects before mutation. | source-verified |
| Soil-water effect | Pass | `tileDrainageForSoilWater` supplies the tile depth to `updateSoilWithFlux` in `agronomy-field-weather.ts#settleFieldWeatherAndSoil`; that path is the sole live soil-water writer. `drainedWaterloggingFactor` applies the 0.55–0.80 WFPS relief band in `agronomy.ts:1858`. | source-verified |
| Trafficability gain | Pass | `drainageTrafficabilityGain` is capped at 0.25 and scales with effective capacity; it is used by `tileReopensField` and written by Night drainage effects. | source-verified |
| Night effects | Pass | `drainageNightEffects` is called by `runNightAutomations` (`automation.ts:363`), which runs from the scheduler Night tick. It computes drained depth, ponding, maintenance, gain and condition decay, and the caller persists the decayed trafficability gain. | source-verified |
| Blowout | Pass | `tileBlowoutProbability`/`stormTileBlowoutProbability` feed the seeded Night roll in `agronomy-field-weather.ts:160-230`; `applyTileBlowout` degrades tile and waterway condition, emits a notice and queues repair. `tileBlowoutCooldownActive`/`stampTileBlowoutSeason` limit a field to one blowout per crop year. | source-verified |
| Repair | Pass | `repair_tile` (`src/farmbench/tools/registry/infrastructure.ts:1149`, domain `operations`, phase `M/A/E`) refuses absent drainage or absent blowout, prices repair at **8% of install** via `tileBlowoutRepairCostCents`, clears the blowout and restores condition. | source-verified |
| Observation / recovery | Pass | `get_drainage_status` (`infrastructure.ts:1035`, phase `*`) publishes install state, condition, effective capacity, outlet state, blowout state and current blowout probability; `get_field_status` repeats the tile fields. A blocked outlet is visible and `manage_water_ops`/repair provides a recovery action. | source-verified |
| Persistence / invariants / NAV | Pass | `FieldDrainage` persists on the field; `assertDrainageState` validates bounds; `scoring.ts#fieldTileValueCents` prices installed tile inside the structures bucket, scaled by condition and effective capacity. | source-verified |

## Outcome

**Functional (source).** Tile drainage is wired from install through soil water, trafficability, blowout, repair, status and NAV. No stage-8 finding is opened.

## Findings referenced

None in stage 8.
