# Stage 8 — Drainage and water interaction (`hill_quarter_160`)

**Stage verdict: Fully functional.** Tile installation, soil-water drainage, waterlogging relief, trafficability gain, blowout/right-size repair cost and Night effects are all live with callers, and a blocked outlet, blowout or repair state is observable in `get_field_status` with an actionable path.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `DEFAULT_TILE_SYSTEM` 15 m / 1.1 m / 12 mm/day / 95,000¢ per acre | source-verified | `engine/tile-drainage.ts#DEFAULT_TILE_SYSTEM:69-75` |
| `installTile` validates design and persists `tileInstalled`/`tile` | source-verified | `tile-drainage.ts#installTile:161-168`, `#validateTileSystem:95-140` |
| `tileDrainageForSoilWater` and `drainedWaterloggingFactor` (WFPS 0.55–0.8) | source-verified | `tile-drainage.ts:230-246,294-331` |
| `drainageTrafficabilityGain` capped at 0.25 | source-verified | `tile-drainage.ts#drainageTrafficabilityGain:369-381` |
| `tileBlowoutProbability`, `applyTileBlowout`, `repairTileBlowout`, 8% of install | source-verified | `tile-drainage.ts:466-511,573-600`, `#tileBlowoutRepairCostCents:560-570` |
| `drainageNightEffects` live via `automation.ts#runNightAutomations` | source-verified | `tile-drainage.ts#drainageNightEffects:750-790`; `automation.ts:41,357` |
| Failed outlet/blowout visible in field status and repairable | source-verified | `observability.ts:661-674`; `tools/registry/infrastructure.ts:1088`, `crop-interventions.ts#repairTileBlowout` |

## Complete trace

- **Public tool/action + exact schema.** `install_tile`/`install_drainage` in `field_work` domain admits `fieldId`; caller-supplied `spacingM`, `depthM`, `drainageCoefficientMmPerDay`, `wetSpotFraction`, `waterwayFraction`, `tileCondition`, `waterwayCondition` are echoed as `ignoredArgs` and the engine uses `DEFAULT_TILE_SYSTEM` (`tools/registry/field-work.ts:1418-1431`). `get_drainage_status`, `repair_tile`, `manage_water_ops` (block/unblock outlet) registered by `tools/registry/infrastructure.ts#infrastructureToolEntries` and `tools/registry/water-operations.ts`. All have single registrations; land tools are `M/A/E`, reads `phase: '*'`.
- **Registration and availability predicate.** No land-specific prerequisite. `installTile` is reached by both the public field-work tool and `coop-system.ts#installTile` (shared helper); absent `field.drainage` is defaulted to an un-tiled record before install (`field-work.ts:1422-1446`), so a purchased hill quarter (no drainage key) is tileable.
- **Handler.** `installTile` returns a drainage record with `tileInstalled: true` and `tile: {...DEFAULT_TILE_SYSTEM}`; cost is `tileInstallationCostCents(field.acres)` = `acres × 95,000` = `15,200,000¢` for 160 ac (`tile-drainage.ts:143-157`). Cash check returns `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'`.
- **Engine mutation.** `tileDrainageForSoilWater` removes surplus water above field capacity using effective coefficient after condition/blowout/blocked/controlled/infrastructure derates (`tile-drainage.ts:185-246`). `drainedWaterloggingFactor` relieves WFPS from onset 0.55 to full 0.8 by `0.05 × reliefShare`; `drainageTrafficabilityGain` reports up to 0.25 and is persisted as `field.drainage.trafficabilityGain` by Night. Blowout sets `tileBlowout: true`, reduces tile/waterway condition and returns an 8%-of-install repair bill (`160 ac × 95,000 × 0.08 = 1,216,000¢`).
- **Scheduler/Night caller.** `automation.ts:351,357` calls `runoffForField` and `drainageNightEffects`; `agronomy-field-weather.ts:312-319` feeds `tileDrainageForSoilWater` into the single soil-water writer. `agronomy.ts:1823` applies `drainedWaterloggingFactor` to yield conditions.
- **Persisted state and invariants.** `FieldState.drainage` with `tile`, `tileCondition`, `tileBlowout`, `outletBlocked`, `outletControl`, `assetServiceFactor`, `waterwayCondition`, `trafficabilityGain`, `pondDepthMm`, `lastTileInspection*`. `assertFieldDrainage` bounds fractions and validates the tile design (`tile-drainage.ts:432-460`). `infrastructure-assets.ts#assertInfrastructureState` validates associated assets.
- **Observation/alert.** `get_field_status` publishes `drainage`, `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct` (`observability.ts:661-674`); `get_drainage_status` publishes tile condition, effective capacity and storm blowout odds (`land-water.md:45`). `manage_water_ops` block/unblock reaches `setOutletBlocked` (`tile-drainage.ts:170-177`); `repair_tile`/crop-intervention reaches `repairTileBlowout`.
- **Ledger/NAV settlement.** Install posts `structures` debit / `cash` credit; blowout repair posts its 8% bill; `drainageNightEffects` reports `annualMaintenanceCents` so Night upkeep can accrue. Tile relief reaches NAV indirectly through soil-water-driven yield and soil quality, not as a separate land asset.
- **Exact symbols.** `tile-drainage.ts#DEFAULT_TILE_SYSTEM`, `#installTile`, `#tileDrainageForSoilWater`, `#drainedWaterloggingFactor`, `#drainageTrafficabilityGain`, `#tileBlowoutProbability`, `#applyTileBlowout`, `#repairTileBlowout`, `#drainageNightEffects`, `#setOutletBlocked`; `field-work.ts:1422-1446`; `observability.ts:661-674`.

## Caveat

`yardRunoffRouting` is dormant on the standard Night path, which hardcodes `yardRunoffTowardDitch: false` and `contained: true` and routes nothing (`land-water.md:47`); that is by design and byte-identical by default. `drainageTrafficabilityGain` has no direct external callers but is invoked internally by `pondDepthMmForField`, `tileReopensField` and `drainageNightEffects`, so it is live (HQ-05 is limited to two field-history helpers).
