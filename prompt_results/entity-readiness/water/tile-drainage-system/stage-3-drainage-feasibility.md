# Stage 3 — Drainage feasibility and soil-water gates — tile drainage system

**Verdict: Fully functional.** The 12 mm/day design coefficient is applied on the live settlement path; blowout cuts it to ×0.15, a blocked outlet to ×0.25; `tileReopensField` refuses to reopen frozen soil (<2 °C). All gates are non-destructive booleans/derates consumed by the agronomy engine, not status-only labels. Evidence class: **source-verified**.

## Complete trace

- **Public tool/action + exact schema:** No dedicated public tool for these gates. They are reached indirectly through `manage_water_ops action:block|unblock|outlet` (`water-operations.ts#waterOpsToolEntries`, order 105.1) and through field work / agronomy tick settlement. The soil-temperature gate is a physics predicate, not a caller-facing tool.
- **Registration & availability predicate:** `manage_water_ops` registered once, domain `water`, phase `M/A/E`; `setOutletBlocked` is the single pure writer of the blocked-outlet seam (`water-operations.ts:319-331`).
- **Handler:** `manage_water_ops` `block`/`unblock` calls `setDrainageBlocked` then `tile-drainage.ts#setOutletBlocked` and returns an `enablingTool` for the inverse action; `outlet` calls `setDrainageOutlet`.
- **Engine mutation:** `setOutletBlocked` writes `field.drainage.outletBlocked`; `effectiveDrainageCoefficientMmPerDay` multiplies `design × condition × blowout(0.15) × outlet(0.25) × control × assetService` (`tile-drainage.ts:185-203`). `dailyTileDrainageMm` caps drainage at that effective coefficient × hours/24. `tileDrainageForSoilWater` subtracts excess above `fieldCapacityMm × (1 − retention)` and calls `dailyTileDrainageMm`.
- **Scheduler/Night caller:** `agronomy-field-weather.ts#settleFieldWeatherAndSoil:304-326` feeds `tileDrainageForSoilWater` into `soil.ts#updateSoilWithFlux`, the sole writer of tile drainage to soil water; `agronomy.ts#createAgronomySystem:1458-1467` calls `#tileReopensField` for trafficability.
- **Persisted state & invariants:** `field.drainage.outletBlocked`, `outletControl`, `outletSetDay`, `assetServiceFactor`, `trafficabilityGain`; `#assertFieldDrainage` and `invariants-extra.ts:2262-2300` bound all fractions/coefficients.
- **Observation/alert:** `get_drainage_status` publishes `effectiveDrainageMmPerDay`, `outletBlocked`, `retentionPct`, `infrastructureServiceFactor` and `blowoutProbability`.
- **Ledger/NAV settlement:** none at the gate itself; energy/cost posting is stage 11.
- **Exact source symbols:** `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay#dailyTileDrainageMm#tileDrainageForSoilWater#tileReopensField#setOutletBlocked`, `water-operations.ts#setDrainageOutlet#waterOpsToolEntries`, `agronomy-field-weather.ts#settleFieldWeatherAndSoil`, `agronomy.ts#createAgronomySystem`, `soil.ts#updateSoilWithFlux`.

## Evidence matrix

| Gate | Status | Source evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | One `manage_water_ops` entry with `block`/`unblock`/`outlet` actions; pure helpers exported | source-verified |
| Reachable | Pass | No hidden prerequisite; blocked/outlet state is caller-settable and observable | source-verified |
| Executed | Pass | `setOutletBlocked` writes persisted seam; aux gates run in agronomy tick | source-verified |
| Effective | Pass | ×0.15 blowout and ×0.25 outlet applied in `effectiveDrainageCoefficientMmPerDay`; `tileReopensField` returns false for `soilTempC < 2` (`tile-drainage.ts:408-410`) | source-verified |
| Observable and recoverable | Pass | Status shows effective coefficient and outlet state; block/unblock name inverse enabling tool | source-verified |
| Settled and durable | Pass | Persisted on `field.drainage`; validated at invariant sweep | source-verified |
| Repeatable and economical | Pass | Derates are deterministic functions of persisted state; guard paths fail safely (range errors) | source-verified |

## Findings at this stage

- None. The soil-temperature gate returns a plain boolean rather than a coded rejection because it is an internal trafficability predicate, not a callable tool; the work-window trafficability block names `install_tile` as its enabling tool per `lat.md/weather.md#Work windows`.

## Resolved since prior audit

- Blocked-outlet and blowout derates, the retention factor and the feature-derived setback distances are current source behavior (source-verified); no prior finding is open here.
