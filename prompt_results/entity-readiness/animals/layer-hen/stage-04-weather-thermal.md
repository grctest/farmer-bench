# Stage 04 — Weather and thermal conditions (good and bad)

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler → mutation | Night/scheduler | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|---|
| Daily temp/humidity | `get_weather` / `get_weather_forecast` | weather system runs each tick | `runWx.tMaxC`, `tMinC`, `relativeHumidityPct` | tick climate system | run-day weather | observation climate projection | — | `src/farmbench/engine/weather.ts` | source-verified |
| Thermal-stress factor | — | tick | `herdDiscipline` heat factor + `thermalReserveForHerd` (thermalMortality, thermalHealthPenalty, thermalFactor); `heatIntakeFactor` | `advanceHerdForTick` | `thermalFactor`, `healthPct` | `HERD_ATTRITION` | realized loss, mortality | `livestock-ration.ts#heatIntakeFactor`; `livestock-tick.ts#advanceHerdForTick` | source-verified |
| Hot spell hurts lay | — | `tMaxC >= 32` intake onset | `heatIntakeFactor` drops 0.95 → 0.7 to 38C; humidity/density/airflow/water adjust; `effectiveYieldMultiplier` includes heat | tick | `productUnits` lower | observed `eggsPerHenPerDay` | — | `heatIntakeFactor`; `productUnitsPerHead` | source-verified |
| Poultry heat sensitivity | — | `SPECIES_HEAT_RECOVERY_SHARE.layer = 0.35` | layer heat recovery is lower than cattle (0.4-0.5) | tick | — | — | — | `livestock-ration.ts#SPECIES_HEAT_RECOVERY_SHARE` | source-verified |
| Heat-window observation | `observe` / alerts | `observe-alerts.ts` forward window | `herd:heat_window:<id>` alert: "forecast tMax X C (32C intake threshold); prepare shelter and ventilation before egg output falls" | forecast authority | — | observation alert | — | `src/farmbench/engine/observe-alerts.ts` (~2018-2045) | source-verified |
| Cold snap | — | shelter/cold-wet assessment | `thermallyStressed` + cold function (livestock-ration) | tick | `healthPct` | cold alerts | — | `livestock-ration.ts#ColdWetAssessment` | source-verified |
| Photoperiod/season | `manage_poultry action=light` | `setLayerLightProgram` 8-18h | `layerLayMultiplier` uses photoperiod + shell + age; `layerProductionFactor` | tick (via `advanceHerdForTick` → `herdSufficiency`) | `batch.photoperiodHours`, `poultryCycle` | `poultryFlockObservation.photoperiodHours`; light alert | — | `poultry.ts#layerProductionFactor`, `#layerLayMultiplier` | source-verified |
| Forced molt | `manage_poultry action=molt` | `startForcedMolt` | 2,500c; `moltDay` stamped; production ×0.15 for 45 days | `advanceLayerProgramNight` recovers shell +4 after 45d | `batch.moltYearIndex/Day`, `moltCount` | `poultry:molt` alert, `moltRecoveryRemaining` | pay to `livestock`/`cash` | `poultry.ts#startForcedMolt`, `#advanceLayerProgramNight` | source-verified |

## Trace

1. Weather runs in the `climate` tick slot. The same run-day max temperature
   feeds `advanceHerdForTick` via `runWx`.
2. `heatIntakeFactor` slides from 1.0 at ≤32C to 0.7 at 38C; humidity uplift,
   airflow relief, density penalty and water outage reduce it further (floor
   0.35).
3. The intake factor multiplies `effectiveYieldMultiplier` in
   `advanceHerdForTick`, so a hot spell lowers egg units and body gain; thermal
   mortality and health penalties are folded in separately.
4. `observe-alerts.ts` emits a prior-day heat-window alert for layers (with the
   32C intake threshold) so the agent can shelter/ventilate before lay falls.
5. Photoperiod and molt are real persisted state: `setLayerLightProgram`
   (8-18h), `layerLayMultiplier` (light × shell × age), and `startForcedMolt`
   (45-day recovery, ×0.15 output). `poultryFlockObservation` publishes
   photoperiod, `daysToMolt`, `moltRecoveryRemaining` and an enabling tool.

## Gaps

- HPAI is covered in stage 05/11; heat does not itself force depopulation.
- `layerFeedIndex` seasonality is cost-side only (stage 03).
