# Stage 4 - Weather and thermal conditions: good and bad

**Entity:** `layer`. **Scenario:** 60 hens, seed `farmer-seed-11`, `realism_v1`, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** Heat reaches intake, yield and mortality and is disclosed, but the thermal-band authority is species-blind, so poultry is not modelled as more heat-sensitive than cattle (L-F07).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | Weather is engine state; `shelter` and `microclimate` actions expose heat mitigation; `buildObservation` publishes thermal state. |
| Reachable | PASS | Shelter/microclimate actions are livestock-domain actions; water and ventilation are separate paid levers. |
| Executed | PASS | `thermalBandsForDay` -> `thermalReserveForHerd` -> `thermalFactor` -> `effectiveYieldMultiplier` / mortality in `advanceHerdForTick`. |
| Effective | PASS | At >=32 C heat intake falls toward 0.7, humidity compounds it, mortality rises at >=35 C; `heatFactorForHerd` adds density/water/airflow levers. |
| Observable | PASS | `poultryFlockObservation` (live via `buildObservation`) publishes photoperiod and molt state; thermal stress is visible in herd status and `HERD_ATTRITION` notices. |
| Settled / durable | PASS | `thermalFactor`, `realizedLossCents` and health persist on the herd. |
| Repeatable | PASS | Weather is seeded per day; no one-shot state.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Daily weather | engine | always | `weatherForRunDay` | temperature/humidity for the day | `advanceHerdForTick` | climate state | guide forecast, thermal notices | none | `weather.ts#weatherForStateRead` | source-verified |
| Thermal bands | engine | every herd | `thermalBandsForDay` | mortality/health penalty at 32/35 C, cold at -15/-20 C | same | herd health | notices | none | `livestock-ration.ts#thermalBandsForDay` | source-verified |
| Heat intake | engine | every herd | `heatIntakeFactor` / `heatFactorForHerd` | intake 1 -> 0.7; humidity uplift; shelter/airflow recovery | same | `thermalFactor` | thermal readout | realized heat loss | `livestock-ration.ts#heatFactorForHerd` | source-verified |
| Layer baseline | engine | layer without care ledger | `heatIntakeFactor(runWx.tMaxC)` | effective yield | same | none | none | none | `livestock-tick.ts#advanceHerdForTick` (baselineHeatFactor) | source-verified |
| Photoperiod / molt | `manage_poultry action=light` or `action=molt` | registered poultry cycle | `setLayerLightProgram`, `startForcedMolt` | batch photoperiod, molt stamp | `advanceLayerProgramNight`; `layerProductionFactor` in tick | `poultryCycle.batches` | `poultryFlockObservation` daysToMolt/photoperiod | molt cost 2,500c | `poultry.ts#layerProductionFactor` | source-verified |

## Findings in this stage

- **L-F07 (Medium)** - the shared thermal authority takes no species, so a layer and a beef cow at the same temperature receive the same heat band and intake loss; species enters only through `heatRecoveryShareFor` for shelter/shorn recovery. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#l-f07).

## Positive evidence

- Heat is consequential, not cosmetic: it reduces intake, yield and can add mortality, and `heatFactorForHerd` prices water availability, density, airflow and shelter.
- `poultryFlockObservation` is called live from `buildObservation`, publishing photoperiod hours, days-to-molt, molt recovery and an enabling action (the prompt's resolved note is confirmed in source).
- `layerFeedIndex` is consumed seasonally by `grazing.ts` and the feed readout, so the seasonal cost story is live.

## Negative evidence / gaps

- No species sensitivity in the band constants (`HEAT_BANDS`): poultry's lower heat tolerance is asserted in the prompt but not in source.
- A cold snap is applied to every species with the same thresholds; broiler brooder temperature is handled separately through `microclimate` / brooder assessment, not through the thermal bands.
