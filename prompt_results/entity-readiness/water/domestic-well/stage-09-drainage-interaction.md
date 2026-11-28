# Stage 9 — Drainage interaction

Verifies drainage shares and modifies the same field water state.

| Claim | Evidence | Class |
|---|---|---|
| Drainage from soil water | `engine/tile-drainage.ts#tileDrainageForSoilWater:216`, `#dailyTileDrainageMm:199` | source-verified |
| Impairment factors | `#effectiveDrainageCoefficientMmPerDay:178` (blowout ×0.15, blocked outlet ×0.25), `#drainedWaterloggingFactor:279`, `#drainageTrafficabilityGain:354` | source-verified |
| Outlet setter | `#setOutletBlocked:164` exposed via `manage_water_ops` block/unblock (`tools/registry/water-operations.ts`) | source-verified |
| Repair | `repair_tile` (`tools/registry/infrastructure.ts`), not `repair_tile_blowout` | source-verified |
| Shared field state | `agronomy-field-weather.ts:260` and `applyIrrigateCompletion` both write field soil water, so over-irrigation and blocked drainage compound | source-verified |

**Trace:** irrigation → soil water → tile drainage → waterlogging/trafficability → yield; repair restores coefficient. No silent cancellation found.
**Verdict:** PASS.
