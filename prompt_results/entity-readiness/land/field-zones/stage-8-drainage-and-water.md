# Stage 8 — Drainage and water interaction (zoned ground)

**Verdict: Partially functional** [source-verified].

`tile-drainage.ts` exposes `DEFAULT_TILE_SYSTEM` (15 m spacing, 1.1 m depth, 12 mm/day, 95,000¢/acre at `:70`), `installTile:161`, `setOutletBlocked:171`, `effectiveDrainageCoefficientMmPerDay:185`, `dailyTileDrainageMm:206`, `tileDrainageForSoilWater:230`, `drainedWaterloggingFactor:294` (WFPS 0.55–0.8), `drainageTrafficabilityGain:369` (cap 0.25), `tileBlowoutProbability:466`, `applyTileBlowout:573`, `repairTileBlowout:592`, `drainageNightEffects:750`. All have live callers. Blowout is visible (`TILE_BLOWOUT` notice) and repairable (`repair_tile` and a queued `repair_tile` work order). Nuance: the quarter-day drainage flux writes `field.soil.waterMm`, not each `zoneSoils[zone.id].waterMm`; per-zone irrigation *does* write `zoneSoils` (`crop-zone-commit.ts:1504-1523`).

## Evidence matrix

| Claim | Source symbol | Live caller / gate | Evidence class |
|---|---|---|---|
| Tile install / defaults / cost | `tile-drainage.ts#DEFAULT_TILE_SYSTEM:70`, `#installTile:161` | `tools/registry/field-work.ts:1422-1439`, `coop-system.ts:915-917`, `registry/machinery.ts:434` | source-verified |
| Drainage into soil water | `#tileDrainageForSoilWater:230`, `#drainedWaterloggingFactor:294`, `#drainageTrafficabilityGain:369` | `agronomy-field-weather.ts:309-326` (sole flux writer), `agronomy.ts:1823`, `automation.ts:357`, `spatial-nutrients-spray-health.ts:457`, `tile-drainage.ts:260-282` | source-verified |
| Blowout / blockage / repair | `#tileBlowoutProbability:466`, `#applyTileBlowout:573`, `#repairTileBlowout:592`, `#setOutletBlocked:171` | `agronomy-field-weather.ts:98,188-246` (notice + work order), `crop-interventions.ts:189`, `tools/registry/infrastructure.ts:1088`, `manage_water_ops` block/unblock | source-verified |
| Night drainage effects | `#drainageNightEffects:750` | `automation.ts:357` (advisory `drainedMm`; the field-weather flux is the sole writer, comment at `agronomy-field-weather.ts:327-329`) | source-verified |
| Zonal water state | `field-state.ts#zoneSoils:163`, `crop-zone-commit.ts#irrigate_run:1496-1528` | zonal irrigation adds mm/saturation to `zoneSoils[zoneId]`; grid tick mirrors zone soils into cell rasters (`grid-tick.ts:695-721,996-1029`) | source-verified |
| **Tile drainage does not write `zoneSoils[].waterMm`** | `agronomy-field-weather.ts:314` uses `field.soil.waterMm`; no `zoneSoils` write in that pass | source-only; grid cells carry per-zone water, but the persisted per-zone soil object is not drained | source-verified |

## Complete trace

- **Public tool + schema.** `install_tile`/field-work tools with state-derived `DEFAULT_TILE_SYSTEM`; `get_drainage_status` and `repair_tile` (`tools/registry/infrastructure.ts#infrastructureToolEntries`, `land-water.md#Drainage`); `manage_water_ops` block/unblock reaches `setOutletBlocked`.
- **Registration + availability.** `field-workToolEntries`, `infrastructureToolEntries`, `waterOpsToolEntries` in `TOOL_REGISTRY` (`registry.ts:204-206,844`); phase/prerequisite gates as in stage 1; catalog-reference ban at `facade.ts`/`dispatcher.ts:1625`.
- **Handler.** `field-work.ts:1422-1439` installs a tile system; `infrastructure.ts:1088` repairs a blowout; `agronomy-field-weather.ts:180-247` evaluates seeded blowout probability and queues repair.
- **Engine mutation.** `installTile` writes `field.drainage`; flux updates `field.soil.waterMm`; `applyTileBlowout` stamps blockage and returns `repairCostCents`; `repairTileBlowout` clears it. Zonal irrigate_run updates `zoneSoils`.
- **Scheduler/Night caller.** `automation.ts#advanceDrainageNight`/`runNightAutomations` calls `drainageNightEffects`; `agronomy-field-weather.ts` quarter-day pass is the authoritative writer; `advanceInfrastructureNight` emits failures.
- **Persisted state + invariants.** `field.drainage`, `field.soil`, `field.zoneSoils`, notices, work orders; `assertInfrastructureState` and `assertStateInvariants` validate bounds; `gridLiveChecksum` detects dropped raster/zone writes.
- **Observation/alert.** `TILE_BLOWOUT` notice (`:190-203`), `get_drainage_status` effective capacity and storm odds, `infrastructureFieldGate` names failed asset ids and repair tool, `waterwaySedimentLossKgHa` runoff stamps.
- **Ledger/NAV.** Repair work order prices against persisted drainage state; financed repair posts cash at completion; drainage does not add a separate NAV asset bucket beyond infrastructure/soil quality.
- **Exact source symbol set.** `tile-drainage.ts:70,161,171,185,206,230,294,369,466,573,592,750`; `agronomy-field-weather.ts:180-247,300-329`; `automation.ts:357`; `agronomy.ts:1823`; `field-work.ts:1422-1439`; `infrastructure.ts:1088`; `crop-zone-commit.ts:1496-1528`; `grid-tick.ts:695-721,996-1029`.

No blocker-stage finding; the zonal-water nuance is recorded as evidence, not promoted to a finding because per-cell grid water is live and zonal irrigation is authoritative. See verification scope notes.
