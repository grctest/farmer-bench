# Stage 8 - Drainage and water interaction

**Stage question:** Does tile drainage change this flood-prone parcel's persisted water state, and are blowouts visible and repairable?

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
| Default tile system | `src/farmbench/engine/tile-drainage.ts#DEFAULT_TILE_SYSTEM` (15 m, 1.1 m, 12 mm/day, 95,000¢/ac) | source-verified | confirmed |
| Install | `#installTile`; tool `src/farmbench/tools/registry/field-work.ts` (~1438) | source-verified | confirmed |
| Cost | `#tileInstallationCostCents` | source-verified | confirmed |
| Drainage vs soil water | `#tileDrainageForSoilWater`, `#dailyTileDrainageMm` | source-verified | confirmed |
| Waterlogging relief (WFPS 0.55-0.8) | `#drainedWaterloggingFactor` | source-verified | confirmed |
| Trafficability gain cap 0.25 | `#drainageTrafficabilityGain` | source-verified | confirmed |
| Blowout probability / apply / repair | `#tileBlowoutProbability`, `#applyTileBlowout`, `#repairTileBlowout` | source-verified | confirmed |
| Night effects | `#drainageNightEffects` | source-verified | confirmed |
| Frozen ground refused | `registry/field-work.ts` tile action | source-verified | confirmed |
| Outlet blocked visible/repairable | `#setOutletBlocked`; repair action | source-verified | confirmed |

## Trace

Install tile → nightly drainage/decay → waterlogging and trafficability updated → blowout notice → repair.
