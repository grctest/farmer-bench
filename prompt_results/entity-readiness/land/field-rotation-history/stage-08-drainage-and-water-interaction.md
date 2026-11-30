# Stage 08 — Drainage and water interaction

**Stage verdict:** Functional (**source-verified**); not runtime-probed.

| Claim | Source | Evidence |
| --- | --- | --- |
| `installTile`, `DEFAULT_TILE_SYSTEM` bands | `engine/tile-drainage.ts` | source-verified |
| `tileDrainageForSoilWater`, `drainedWaterloggingFactor` (WFPS 0.55–0.8) | `tile-drainage.ts` | source-verified |
| `drainageTrafficabilityGain` cap 0.25 | `tile-drainage.ts` | source-verified |
| `tileBlowoutProbability`, `applyTileBlowout`/`repairTileBlowout`, `drainageNightEffects` | `tile-drainage.ts` | source-verified |
| Failed outlet / blowout visible and repairable | `land-water.md#Drainage`; `manage_water_ops` | source-verified |

**Trace:** `manage_water_ops` → `setOutletBlocked`/`installTile` → nightly tile drainage → soil water → work gate → `get_field_status`. Water state persists in `FieldState.soil` across ticks and years.

**Findings:** none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `water-rights.ts#parcelSupportsIrrigation / #fieldSetbackDistancesFromFeatures`. No dispatcher probe, live provider, `bun test` or full suite was run.
