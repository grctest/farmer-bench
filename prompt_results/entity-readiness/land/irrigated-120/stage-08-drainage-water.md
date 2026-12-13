# Stage 8 - Drainage and water interaction

**Stage question:** Does tile drainage work, and does the pivot/water-right interaction on this parcel stay real after acquisition (including frost and burst pipe)?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Partial | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Tile system | `src/farmbench/engine/tile-drainage.ts#DEFAULT_TILE_SYSTEM` | source-verified | confirmed |
| Install / cost | `#installTile`, `#tileInstallationCostCents`; `src/farmbench/tools/registry/field-work.ts` (~1438) | source-verified | confirmed |
| Drain / waterlogging | `#tileDrainageForSoilWater`, `#drainedWaterloggingFactor` | source-verified | confirmed |
| Trafficability gain | `#drainageTrafficabilityGain` | source-verified | confirmed |
| Blowout / repair | `#tileBlowoutProbability`, `#applyTileBlowout`, `#repairTileBlowout` | source-verified | confirmed |
| Night effects | `#drainageNightEffects` | source-verified | confirmed |
| Pivot feature gives right | `src/farmbench/engine/water-rights.ts#parcelSupportsIrrigation` | source-verified | confirmed |
| Winterise requires field features or a system | `src/farmbench/engine/water-operations.ts` (~640-655) | source-verified | **IR-01 (High)** |
| Service readout passes field features | `src/farmbench/engine/observe-alerts.ts` (~3336) | source-verified | **IR-01** |
| Irrigation completion passes no features | `src/farmbench/engine/water-rights.ts` (~1708 `ensureFieldWater(..., undefined, ...)`) | source-verified | **IR-01** |
| Tool feasibility uses catalog features | `src/farmbench/tools/registry/field-work-irrigation-gates.ts` (~64-80) | source-verified | confirmed |
| Burst pipe gate | `src/farmbench/engine/water-operations.ts` burst gate; repair tool | source-verified | confirmed |
| Irrigation events frozen-ground guard | water operations | source-verified | confirmed |

## Trace

Install tile → night drainage. Pivot: `ensureFieldWater` creates a right only with parcel features; the tool path supplies catalog features, but field-side paths supply `field.parcelFeatures` (missing after acquisition) or `undefined`. A bought pivot parcel can therefore book irrigation successfully and then fail or misreport at winterisation/readout/completion.

## Gaps

- IR-01.
