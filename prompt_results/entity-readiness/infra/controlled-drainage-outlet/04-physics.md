# Stage 4: Physics

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe was performed).

**Claim tested.** `controlledDrainageRetention` and the tile coefficient change soil water and trafficability on the documented tick.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Physics is reached through the one `manage_water_ops` family and read through `get_drainage_status` / `get_drainage_risk`. |
| Reachable | PASS | A tile-drained field with any outlet setting feeds the per-tick pass from the opening (no `prerequisite` on the tools). |
| Executed | PASS | `controlledDrainageRetention` and `effectiveDrainageCoefficientMmPerDay` are called by live agronomy/Night/grid/observation code (not orphans). |
| Effective | **PARTIAL** | Soil-water flux uses the current-day retention ramp, but `effectiveDrainageCoefficientMmPerDay` uses the 0.35 floor because it never receives the current day — so the coefficient and the published `retentionPct` disagree (finding `CD-RETENTION-DIVERGENCE`). |
| Observable and recoverable | PASS | `get_drainage_status` publishes `retentionPct`, `effectiveDrainageMmPerDay`, `infrastructureServiceFactor`, `blowoutProbability`; field observation publishes `outletControl`, `outletBlocked`, `drainageRetentionReadout`. |
| Settled and durable | PASS | Night pass persists `pondDepthMm`, `trafficabilityGain` and tile-condition decay on `field.drainage`; `assertDrainageState` bounds the gain to `0..0.25`. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; annual maintenance is posted on day 1 each year by `advanceDrainageNight`. |

## Complete trace

| Element | Source symbol / value | Evidence class |
|---|---|---|
| Retention authority | `src/farmbench/engine/water-operations.ts#controlledDrainageRetention:794-807` — `0` unless `outletControl === 'controlled'`; `min(0.6, 0.35 + min(age,30)/100)`, `age = currentDay - (outletSetDay ?? currentDay)` | source-verified |
| Coefficient | `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay:185-203` — design coefficient × condition × blowout(0.15) × blocked(0.25) × `outletControlFactor` × assetService | source-verified |
| Retention-to-coefficient seam | `src/farmbench/engine/tile-drainage.ts#outletControlFactor:8-18` — `1 - controlledDrainageRetention(field, currentDay ?? field.outletSetDay ?? 0)`; the only caller omits `currentDay`, so retention is pinned at `0.35` (finding `CD-RETENTION-DIVERGENCE`) | source-verified |
| Soil-water writer | `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil:304-326` — `drainageRetentionFactor = controlledDrainageRetention(field.drainage, day)` → `tileDrainageForSoilWater({field: drainage, ..., drainageRetentionFactor, hours: 6})` → `updateSoilWithFlux(..., drainageRetentionFactor, tileDrainageMm)` | source-verified |
| Soil arithmetic | `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater:230-246` (excess over `fieldCapacity*(1-retention)`) and `src/farmbench/engine/soil.ts#updateSoilWithFlux:541-568` (gravity drainage × `(1-retention)`, tile drainage capped) | source-verified |
| Trafficability | `src/farmbench/engine/tile-drainage.ts#drainageTrafficabilityGain:369-381`, `#tileReopensField:388-429` (blocked/blowout cut gain toward 0); consumed at `src/farmbench/engine/agronomy.ts:1458-1467` and by scheduler gates at `scheduler/index.ts:604-605,971,1249,1811,1889` | source-verified |
| Night caller | `src/farmbench/engine/automation.ts#advanceDrainageNight:328-381` → `drainageNightEffects` (`tile-drainage.ts:750-790`), called by `#runNightAutomations:557`, called by `scheduler/index.ts:2309`; persists `pondDepthMm`, `trafficabilityGain`, annual maintenance ledger | source-verified |
| Spatial seam | `src/farmbench/engine/spatial/grid-tick.ts:949-956` folds `effectiveDrainageCoefficientMmPerDay` into the grid water kernel | source-verified |
| Service derate | `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor:210-233` and `#drainageAssetServiceFactor:195-208`, persisted by `#applyInfrastructureServiceDerates:242-271` (live callers in `infrastructure-assets.ts`) | source-verified |
| Flood trafficability | `src/farmbench/engine/calibrated-weather.ts#majorFloodTrafficabilityDays:477-479` → `#majorFloodDurationTicks` → `src/farmbench/engine/events.ts:369` | source-verified |
| Observation | `src/farmbench/tools/registry/infrastructure.ts#get_drainage_status:956-1039` (effective mm/day, retentionPct, service factor, blowout odds); `src/farmbench/engine/observe-views.ts:3611-3625` and `#drainageRetentionReadout:761-775` | source-verified |
| Ledger effect | Day-1 `Drainage annual maintenance` debit `utilities` / credit `cash` from `tileAnnualMaintenanceCents + waterwayAnnualMaintenanceCents` (`automation.ts:384-399`) | source-verified |
| Invariant | `src/farmbench/engine/state/invariants-extra.ts#assertDrainageState:2249-2309` bounds conditions, tile design and `trafficabilityGain <= 0.25` | source-verified |

## Entity-specific checks

- **Retention changes soil water next tick.** Yes — source-verified at `agronomy-field-weather.ts:305-326`; not runtime-probed.
- **Tile coefficient changes trafficability.** Yes — `drainageTrafficabilityGain` and `tileReopensField` both derive from the effective coefficient and feed `field.trafficable`. Source-verified.
- **Blocked state throttles the system.** Yes — `outlet = 0.25` in `effectiveDrainageCoefficientMmPerDay`, `0.08` blowout uplift, gain cut. Source-verified.
- **Published retention matches applied retention.** **No** — coefficient path pins 0.35; observation/flux ramp to 0.60. Finding `CD-RETENTION-DIVERGENCE`.

## Findings

- `CD-RETENTION-DIVERGENCE` **Medium** — see [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
