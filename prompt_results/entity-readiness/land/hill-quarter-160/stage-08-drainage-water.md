# Stage 8 - Drainage and water interaction

**Stage question:** Does tile drainage change this quarter's persisted water state, and are blowouts visible and repairable?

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
| Default tile system | `src/farmbench/engine/tile-drainage.ts#DEFAULT_TILE_SYSTEM` | source-verified | confirmed |
| Install | `#installTile`; `src/farmbench/tools/registry/field-work.ts` (~1438) | source-verified | confirmed |
| Cost | `#tileInstallationCostCents` | source-verified | confirmed |
| Drainage physics | `#tileDrainageForSoilWater`, `#dailyTileDrainageMm` | source-verified | confirmed |
| Waterlogging factor | `#drainedWaterloggingFactor` | source-verified | confirmed |
| Trafficability gain | `#drainageTrafficabilityGain` | source-verified | confirmed |
| Blowout / repair | `#tileBlowoutProbability`, `#applyTileBlowout`, `#repairTileBlowout` | source-verified | confirmed |
| Night effects | `#drainageNightEffects` | source-verified | confirmed |
| Frozen ground refused | field-work tile action | source-verified | confirmed |

## Trace

Install → nightly drainage/decay → waterlogging and trafficability → blowout notice → repair.
