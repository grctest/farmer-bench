# Stage 8 - Drainage and water interaction

**Stage question:** Does installing tile on B ground change persisted water state, and are blowouts visible and repairable?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Default tile system 15 m / 1.1 m / 12 mm/day / 95,000¢/ac | `src/farmbench/engine/tile-drainage.ts#DEFAULT_TILE_SYSTEM` | source-verified | confirmed |
| Install path | `#installTile`; tool `src/farmbench/tools/registry/field-work.ts` (~1438) | source-verified | confirmed |
| Cost | `#tileInstallationCostCents` | source-verified | confirmed |
| Drainage against soil water | `#tileDrainageForSoilWater`, `#dailyTileDrainageMm` | source-verified | confirmed |
| Waterlogging factor WFPS band | `#drainedWaterloggingFactor` | source-verified | confirmed |
| Trafficability gain capped 0.25 | `#drainageTrafficabilityGain` | source-verified | confirmed |
| Blowout probability and apply/repair | `#tileBlowoutProbability`, `#applyTileBlowout`, `#repairTileBlowout` | source-verified | confirmed |
| Night effects | `#drainageNightEffects` | source-verified | confirmed |
| Frozen ground refused | `registry/field-work.ts` tile action (`frozen ground cannot be trenched`) | source-verified | confirmed |
| Caller drainage args ignored | same handler `ignoredArgs` | source-verified | confirmed |
| Failed outlet visible/repairable | `#setOutletBlocked`, repair path | source-verified | confirmed |

## Trace

`install_tile` (field-work action) → pays `acres × 95,000` → field `drainage` seam gets the tile system → nightly `drainageNightEffects` decays condition, drains water, may blow out → `tileDrainageForSoilWater` and `drainedWaterloggingFactor` feed trafficability → repair action restores the outlet.
