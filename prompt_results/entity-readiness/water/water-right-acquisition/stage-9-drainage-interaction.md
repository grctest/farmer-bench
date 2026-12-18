# Stage 9 — Drainage interaction

**Verdict: Fully functional** · Evidence class: **source-verified**.

Tile drainage, waterlogging/trafficability factors and outlet control write the same field soil-water pool irrigation fills, so over-irrigation and blocked drainage compound rather than cancel silently.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| `tileDrainageForSoilWater` supplies depth | `tile-drainage.ts#tileDrainageForSoilWater:230` | source-verified |
| Sole writer `updateSoilWithFlux` | `weather.md` cross-link; `agronomy-field-weather.ts:312` | source-verified |
| `drainedWaterloggingFactor` / `drainageTrafficabilityGain` | `tile-drainage.ts:294`, `:369`; agronomy `agronomy.ts:1823` | source-verified |
| `effectiveDrainageCoefficientMmPerDay` blowout ×0.15, blocked ×0.25 | `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay:185-203` | source-verified |
| `setOutletBlocked` live via `manage_water_ops` | `tile-drainage.ts:171`; `tools/registry/water-operations.ts:325` | source-verified |
| `repair_tile` registered | `tools/registry/infrastructure.ts` (`repair_tile`) | source-verified |

## Complete trace

- **Public tool/action + schema**: `manage_water_ops` action `block|unblock` reaches `setOutletBlocked`; `repair_tile` (infrastructure, not `repair_tile_blowout`); `get_drainage_status` reads tile condition/capacity/blowout odds.
- **Registration/availability**: one entry per tool, phase `M/A/E` for mutations.
- **Handler**: `setDrainageBlocked` → `setOutletBlocked` writes `field.outletBlocked`; Night tile blowout queues a `repair_tile` work order (`agronomy-field-weather.ts:187-240`).
- **Engine mutation**: drainage depth is applied to the same `field.soil.waterMm` that irrigation raises (`agronomy-field-weather.ts` settlement). A blocked outlet derates the coefficient to 25% and a blowout to 15%, so retained water rises.
- **Scheduler/Night caller**: `settleFieldWeatherAndSoil` runs each agronomy/Night tick; `updateSoilWithFlux` is the single soil-water writer.
- **Persisted state/invariants**: `field.drainage` (tileInstalled, tile, tileCondition, tileBlowout, outletBlocked, assetServiceFactor); `assertFieldDrainage` validates bounds.
- **Observation/alert**: `get_drainage_status`, `get_field_status.fieldWaterBudget`, `DRAINAGE_NIGHT` notice.
- **Ledger/NAV settlement**: tile repair/posting via infrastructure tool; no double-count with irrigation energy.
- **Exact source symbol**: `tile-drainage.ts#tileDrainageForSoilWater`, `#effectiveDrainageCoefficientMmPerDay`, `#setOutletBlocked`, `#drainedWaterloggingFactor`; `agronomy-field-weather.ts#settleFieldWeatherAndSoil`.

## Finding

No open finding.
