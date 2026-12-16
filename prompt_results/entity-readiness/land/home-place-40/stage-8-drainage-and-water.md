# Stage 8 — Drainage and water interaction (`home_place_40`)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Install | `installTile` with `DEFAULT_TILE_SYSTEM` (15 m spacing, 1.1 m depth, 12 mm/day, 95,000¢/acre) | Pass |
| Drains water | `tileDrainageForSoilWater`, `drainedWaterloggingFactor` (WFPS 0.55–0.8) | Pass |
| Trafficability gain | `drainageTrafficabilityGain` capped at 0.25 | Pass |
| Failure | `tileBlowoutProbability`, `applyTileBlowout`, `repairTileBlowout` at 8% of install | Pass |
| Night | `drainageNightEffects` mutates persisted water state | Pass |
| Visibility/recovery | `get_drainage_status` and `repair_tile` registered by `tools/registry/infrastructure.ts` | Pass |

Trace: `src/farmbench/engine/tile-drainage.ts`. No finding.
