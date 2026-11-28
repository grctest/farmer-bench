# Stage 9 — Drainage interaction

Verifies drainage shares and modifies the same field water state as the right.

| Claim | Evidence | Class |
|---|---|---|
| Drainage from soil water | `engine/tile-drainage.ts#tileDrainageForSoilWater:216`, `#dailyTileDrainageMm:199` | source-verified |
| Impairment | `#effectiveDrainageCoefficientMmPerDay:178` (blowout ×0.15, blocked outlet ×0.25), `#drainedWaterloggingFactor:279`, `#drainageTrafficabilityGain:354` | source-verified |
| Outlet/repair | `#setOutletBlocked:164` via `manage_water_ops`; `repair_tile` (`tools/registry/infrastructure.ts`), not `repair_tile_blowout` | source-verified |
| Shared state | `agronomy-field-weather.ts:260` and `applyIrrigateCompletion` write the same soil-water field | source-verified |

**Trace:** irrigation → soil water → drainage → waterlogging/trafficability → yield; repair restores coefficient. Over-irrigation plus blocked outlet compounds.
**Verdict:** PASS.
