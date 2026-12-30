# Stage 8 — Drainage and water interaction

**Verdict: Functional (source-derived; runtime not re-probed).**
`install_tile` installs the default 15 m / 1.1 m / 12 mm/day system at 95,000¢/acre (22,800,000¢ for 240 ac), `tileDrainageForSoilWater` and `drainedWaterloggingFactor` change the persisted soil-water/yield path, `drainageTrafficabilityGain` is capped at 0.25, blowout/outlet state is visible and `repair_tile` clears it at 8% of install. `drainageNightEffects` computes the nightly record and `drainageNightEffects`/`advanceDrainageNight` gate the annual maintenance and condition decay.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `DEFAULT_TILE_SYSTEM`: spacing 15, depth 1.1, coefficient 12, cost 95,000¢/ac | `engine/tile-drainage.ts:96-103` | source-verified |
| `installTile` / `tileInstallationCostCents`; `install_tile` tool checks frozen ground, duplicate tile, bounded geometry | `tile-drainage.ts:228,210`; `tools/registry/field-work.ts:1422-1590` | source-verified |
| `tileDrainageForSoilWater` is the live soil-water writer in `agronomy-field-weather.ts:306` | call site | source-verified |
| `drainedWaterloggingFactor` (WFPS 0.55–0.8 band) applied in agronomy | `agronomy.ts:1858`; `tile-drainage.ts:375` | source-verified |
| `drainageTrafficabilityGain` cap 0.25; invariant bounds 0..0.25 | `tile-drainage.ts:450`; `state/invariants-extra.ts#assertDrainageState` | source-verified |
| `tileBlowoutProbability` / `stormTileBlowoutProbability` / `applyTileBlowout` / cooldown / `stampTileBlowoutSeason` | `tile-drainage.ts:556,626,687,712,723`; `agronomy-field-weather.ts:99-206` | source-verified |
| Blowout repair = 8% of install; `repair_tile` restores tile & waterway | `tile-drainage.ts:674,737`; `tools/registry/infrastructure.ts:1149` | source-verified |
| `drainageNightEffects` / `advanceDrainageNight` live at Night; annual maintenance + condition decay | `tile-drainage.ts:905`; `automation.ts:334-410` | source-verified |
| Outlet block via `setOutletBlocked` reachable via `manage_water_ops` | `tile-drainage.ts:252`; `water-operations.ts` | source-verified |
| `get_field_status` / `get_drainage_risk` publish tile state, blowout, effective coefficient, waterway condition | `observability.ts:667-720,2605` | source-verified |
| Design overrides accepted by handler but absent from provider schema; flat price | `field-work.ts:1490-1560`; `TILE_DESIGN_BOUNDS:110` | source-verified (DP-08) |

## Trace

| Element | Evidence |
|---|---|
| Public tools | `install_tile` (field_work, M/A/E, 19), `repair_tile` (infrastructure, 1149), `get_drainage_status` (1035), `get_drainage_risk` (observe, 2605), `manage_water_ops` block/unblock |
| Handler | `field-work.ts#install_tile`, `infrastructure.ts#repair_tile` |
| Engine mutation | `installTile`, `setOutletBlocked`, `applyTileBlowout`, `repairTileBlowout`, `updateSoilWithFlux` (drainage water) |
| Night/scheduler caller | `automation.ts#advanceDrainageNight` (maintenance/decay), agronomy field-weather (drainage removal), `repair_tile` work order |
| Persisted state | `field.drainage` (`tileInstalled`, `tile`, `tileCondition`, `waterwayCondition`, `tileBlowout`, `outletBlocked`, `lastBlowoutYearIndex`), `field.soil.waterMm` |
| Observation | `get_field_status` tile fields + `drainage`; `get_drainage_risk` WFPS/ponding/blowout probability/waterway loss |
| Ledger/NAV | install debit (`utilities`/cash), annual maintenance, repair; no separate tile NAV bucket for the field (drainage is a condition on soil/land) |
| Invariants | `assertDrainageState` bounds design/conditions/trafficability gain |

## Findings

- **DP-08 (Low)** — `install_tile` design overrides are not exposed in the provider schema; if dispatched, the flat 95,000¢/acre price lets a caller install a 50 mm/day design at the 12 mm/day price.

