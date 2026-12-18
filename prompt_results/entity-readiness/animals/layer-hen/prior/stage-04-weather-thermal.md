# Stage 4 - Weather and thermal conditions: good and bad

Probe basis: seed 1, ruleset `realism_v1`, default opening, 365-day horizon.
Runtime behavior **not re-probed**.

## What is claimed

Daily temperature and humidity reach a thermal-stress factor consumed by
`advanceHerdForTick`; a hot spell reduces intake and egg output and raises
mortality; `buildObservation` tells the agent a heat window is coming. Bad
conditions include a heatwave, a cold snap and a photoperiod drop that pushes
the flock into molt. `layerFeedIndex` and `layerProductionFactor` must be real
planning state, not cosmetic text.

## Trace

| Element | Evidence |
| --- | --- |
| Tool / schema | No direct weather tool is required; reads are `get_observation` (weather block), `manage_livestock action:microclimate` (brooder/airflow/predator flags), `manage_water` (thaw/treat). |
| Registration / availability | Weather is tick-driven (`src/farmbench/engine/weather.ts#weatherForRunDay`), not a tool gate. `microclimate` is an action of `manage_livestock`. |
| Handler | `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` (212), `src/farmbench/engine/livestock-ration.ts#thermalBandsForDay` (1121), `#heatFactorForHerd` (1022), `#heatIntakeFactor` (941), `#mitigateThermalLoad` (1076). |
| Engine mutation | `advanceHerdForTick` derives `thermalFactor`, `thermalMortality`, `thermalHealthPenalty`; `herdDiscipline` folds heat into gain/yield; `settleMortality` adds thermal mortality; health penalties reduce `healthPct`. Shelter relief comes from `herd.shelterKind`; ventilation hours from `herd.ventilationAirflowHours`. |
| Scheduler / Night caller | Livestock tick runs all four phases each day (`src/farmbench/engine/livestock.ts#createLivestockSystem`); mortality/health settle at Night. |
| Persisted state / invariants | `herd.healthPct`, `conditionScore`, `head`, `ventilationAirflowHours`, `shelterKind`, `waterQuality.frozenFraction`; `assertLivestock` bounds health 0..100. |
| Observation | `src/farmbench/engine/observe-alerts.ts` layer heat-window alert at lines 1723-1747 (`>= 32 C` today or tomorrow, enabling `manage_livestock action:shelter`); `buildObservation` weather block and forecast bands; `HERD_ATTRITION` notice from the tick when heat removes value; `HERD_PREVALENCE`/`COLD_STRESS_DANGER` notices. |
| Ledger / NAV | Thermal mortality settles through `settleMortality` and `settleHerdBookValue`; realized heat loss is disclosed in the `HERD_ATTRITION` notice but is a readout, not a separate posting. |
| Exact source symbols | `src/farmbench/engine/weather.ts#DailyWeather`, `#dailyWeather`, `#relativeHumidityForDay`, `#weatherForRunDay`; `src/farmbench/engine/livestock-ration.ts#HEAT_BANDS`, `#HEAT_INTAKE_FLOOR`, `#heatIntakeFactor`, `#heatFactorForHerd`, `#thermalBandsForDay`, `#SPECIES_HEAT_RECOVERY_SHARE`, `#heatRecoveryShareFor`; `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd`, `#advanceHerdForTick`; `src/farmbench/engine/poultry.ts#layerProductionFactor`, `#layerLayMultiplier`; `src/farmbench/engine/livestock-ration.ts#layerFeedIndex`. |
| Evidence class | source-verified. |

## Verified mechanics

- Heat is real and consequential. `HEAT_BANDS` onset 32 C, intake floor 38 C,
  health onset 32 C, mortality onset 35 C; humidity >= 55/70/80% compounds the
  intake loss; density above the housing cap deepens it; missing water subtracts
  0.1. `heatFactorForHerd` is consumed inside `thermalReserveForHerd` and lowers
  `finalizeHerdTick` yield and raises mortality.
- Cold is real too: wind chill below the cold-danger band adds health penalty
  and bounded mortality; frozen water fractions reduce drinkable water.
- `buildObservation` publishes a forward heat window for layers (one-day
  forecast at 32 C) naming `manage_livestock action:shelter`.
- Seasonality is real but narrow: `layerFeedIndex` moves ration cost
  (0.94..1.06) and `layerProductionFactor` applies photoperiod and molt.
  Photoperiod only changes when the agent calls `manage_poultry action=light`;

  there is no natural seasonal photoperiod decline and no natural molt.
- Heat sensitivity is only weakly species-specific: the base bands, health and
  mortality onsets are identical for all species. `SPECIES_HEAT_RECOVERY_SHARE.layer`
  (0.35) is applied only when shelter/shearing relief is active.

## Evidence matrix

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | pass | weather is in the observation; shelter/microclimate actions are on live tools. |
| Reachable | pass | no gate beyond herd ownership. |
| Executed | pass (source) | thermal factors run in the tick. |
| Effective | pass (source) | heat cuts intake/eggs and raises mortality; cold adds health load. |
| Observable / recoverable | partial | layer heat alert exists but forecasts from the hardcoded `'farmbench'` seed, not the run seed (LH-16). |
| Settled / durable | pass (source) | mortality settles through the herd value path. |
| Repeatable / economical | partial | species bands are generic; no seasonal molt/photoperiod cycle to plan around (LH-12). |

Stage verdict: **partially functional** - thermal stress is live; the photoperiod/molt
seasonality story and the layer-specific alert seed are incomplete.

## Findings touching this stage

- **LH-12 (Medium)** - no natural photoperiod decline/molt; 540-day horizon unenforced.
- **LH-16 (Low)** - hardcoded seed in the layer heat-window alert.
- **LH-02 (High)** - molt intervention has no persistency benefit.

## Runtime status

Not re-probed.
