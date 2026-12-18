# Stage 9 — Drainage interaction — tile drainage system

**Verdict: Fully functional.** Tile drainage and irrigation write the same persisted field water state (`field.soil.waterMm`) and share the same drainage coefficient and waterlogging/trafficability helpers, so over-irrigation and a blocked outlet compound rather than cancel. Evidence class: **source-verified**.

## Complete trace

- **Public tool/action + exact schema:** `irrigate_field` (`field-work.ts`, order 15.1), `schedule_irrigation` (`crop-animal-expansion.ts`, order 146.5), `manage_water_ops action:block|unblock|outlet` (`water-operations.ts`, order 105.1), `install_tile`, `get_drainage_status`, `repair_tile`.
- **Registration & availability predicate:** all registered once, provider-visible, `M/A/E` (status `'*'`); no hidden prerequisite.
- **Handler:** `manage_water_ops block` → `setOutletBlocked` (drainage coefficient ×0.25); irrigation handlers → work orders; `get_water_status`/`fieldWaterBudgetView` read the same right/well state.
- **Engine mutation:** two writers to the same pool — `applyIrrigateCompletion:1957-1993` adds `effectiveMm` to `field.soil.waterMm` (capped at field capacity); `agronomy-field-weather.ts:309-326` subtracts `tileDrainageMm` via `soil.ts#updateSoilWithFlux`. `effectiveDrainageCoefficientMmPerDay` is shared by `tileDrainageForSoilWater`, `drainedWaterloggingFactor`, `drainageTrafficabilityGain`, `tileReopensField`, `get_drainage_status` and `repair_tile`.
- **Scheduler/Night caller:** irrigation completion in scheduler/work-order settlement; drainage flux in agronomy tick; Night drainage persistence in `runNightAutomations`.
- **Persisted state & invariants:** `field.soil.waterMm`, `field.drainage.outletBlocked`, `outletControl`, `tileCondition`, `tileBlowout`, `assetServiceFactor`, `trafficabilityGain`, `water.rights[].usedMl`; invariants bound all fractions and require ledger/cash agreement.
- **Observation/alert:** `get_drainage_status` (effective coefficient, outlet state, odds), `get_water_status`, `fieldWaterBudget`, `DRAINAGE_NIGHT`, `IRRIGATION_OVERAPPLICATION`, `PIVOT_UNIFORMITY`, `TILE_BLOWOUT`.
- **Ledger/NAV settlement:** irrigation energy/debit posted once; drainage maintenance posted at Night; neither reads caller-supplied water quantity.
- **Exact source symbols:** `tile-drainage.ts#tileDrainageForSoilWater#effectiveDrainageCoefficientMmPerDay#drainedWaterloggingFactor#drainageTrafficabilityGain#tileReopensField#setOutletBlocked`, `water-operations.ts#setDrainageOutlet#setDrainageBlocked`, `water-rights.ts#applyIrrigateCompletion`, `agronomy-field-weather.ts#settleFieldWeatherAndSoil`.

## Evidence matrix

| Gate | Status | Source evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | All interacting tools single-registered | source-verified |
| Reachable | Pass | No hidden state; block/unblock reversible with inverse enabling tool | source-verified |
| Executed | Pass | Both writers are live on tick/work-order paths | source-verified |
| Effective | Pass | Blocked outlet ×0.25 leaves less drainage capacity while irrigation still adds water, so ponding/WFPS rise together | source-verified |
| Observable and recoverable | Pass | Status shows both sides; repair/unblock/drain actions recover | source-verified |
| Settled and durable | Pass | Same persisted pool consumed by WFPS, stress and trafficability | source-verified |
| Repeatable and economical | Pass | Deterministic compounding; no silent cancellation path found | source-verified |

## Findings at this stage

- None.

## Resolved since prior audit

- None specific to interaction; shared-pool wiring is current source behavior (source-verified).
