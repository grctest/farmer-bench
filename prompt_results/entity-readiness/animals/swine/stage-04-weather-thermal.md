# Stage 4 - Weather and thermal: good and bad

**Verdict: Partially functional.**

**Evidence basis:** source-verified. Runtime not re-probed (operator constraint).

**Persona record:** seed `farmbench-swine-audit-01`; ruleset `realism_v1`;
detail `individual`; opening `standard`; horizon 365 days.

## What the design intends

Moderate temperature, ventilation matched to density and plentiful water are
good. A heat wave with insufficient airflow, crowded pens, a water outage, or
cold drafts on young pigs are bad. Heat must consume persisted temperature,
ventilation and density; reduced intake must flow into gain and welfare; a heat
event must be published before mortality so the agent can act. A ventilation or
water intervention must change persisted thermal state on the next tick.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_livestock action=microclimate` with `airflowHours` 0-24 | `registry-livestock-husbandry.ts#microclimateLivestock` | same | `ventilationAirflowHours` | Night heat read | herd field; invariant via herd state | result echoes airflow | 4,000-cent fee on change | same | source-verified |
| Exposed | `manage_water` fill/thaw and `manage_livestock action=water` | livestock/water registries | water handlers | `waterReserveL`, `waterQuality.heated` | Night heat and freeze reads | reserve >= 0 | water sizing, freeze alerts | published costs | `src/farmbench/engine/livestock-husbandry.ts#effectiveWaterHeated` | source-verified |
| Reachable | daily weather is seeded state (`weatherForRunDay`); a caller cannot pass tMax/tMin into the tick | `src/farmbench/engine/weather.ts#weatherForRunDay` | `advanceHerdForTick` | none | Night | climate regime persisted | forecast band | none | same | source-verified |
| Executed | `thermalReserveForHerd` calls `thermalBandsForDay` and, at tMax >= 32, `heatFactorForHerd` with persisted humidity, airflow, `head/100`, water availability and shelter | `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` | Night tick | scales thermal health/mortality; publishes gain/yield multiplier | `advanceHerdForTick` | no new fields | THERMAL_SHELTERED, COLD_STRESS_DANGER | none | same | source-verified |
| Effective | `heatIntakeFactor` slides 0.95 at 32 C to 0.7 at 38 C, humidity uplift, +0.12 airflow, -0.15 crowding, -0.1 water outage, floor 0.35 | `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor` | pure helper | none | called by tick and husbandry | input persisted levers | relief note | none | same | source-verified |
| Effective | shelter relief: barn heat x0.5/cold x0.1, shelter 0.6/0.35, windbreak 0.8/0.6, open none; confinement resolves to barn | `shelterThermalRelief`, `herdHousingSeams` | pure | none | tick | housing kind | THERMAL_SHELTERED message | none | `src/farmbench/engine/housing.ts#herdHousingSeams` | source-verified |
| Effective | swine heat-recovery share 0.3 when shelter/shorn relief applies | `SPECIES_HEAT_RECOVERY_SHARE.swine` | pure | none | tick | none | relief note | none | same | source-verified |
| Effective | water freeze fraction from tMin and heated trough; frozen reserve stays physical but undrinkable | `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction` | tick | `waterQuality.frozenFraction` | Night | retained on herd | freeze alert at >= 0.5 | none | same | source-verified |
| Observable | heat-window alerts exist for layer, feedlot and broiler only | `src/farmbench/engine/observe-alerts.ts` | `buildObservation` | none | none | forecasts | **no swine heat alert** | none | same | source-verified |
| Observable | cold-wet newborn alert is species-agnostic and covers swine piglets | `assessColdWetNewborn` branch in `observe-alerts.ts` | observation | none | none | colostrum newborns | COLD_WET_RISK alert | none | same | source-verified |
| Settled | thermal penalties persist into `healthPct`, condition and mortality in the same tick and survive the next | `adjustedHealthPct`, `settleMortality` | Night | health, head | Night | herd state invariants | HERD_ATTRITION from the tick | mortality write-off | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | source-verified |
| Repeatable | every day re-derives weather from seed/day; a ventilation change persists across days | weather + herd field | tick | none | nightly | no decay of airflow setting | n/a | none | same | source-verified |

## Trace

1. `advanceHerdForTick` reads the seeded daily weather through
   `weatherForRunDay`/`runWx`; no tool argument can set the day's temperature.
2. `thermalBandsForDay` produces heat/cold health and mortality bands, with a
   humid-heat addition on the same onset bands.
3. At tMax >= 32 the tick builds `densityRatio = head / HERD_HOUSING_CAPS.swine`
   and reads `ventilationAirflowHours` and `waterReserveL` from the herd, then
   calls `heatFactorForHerd`. A paid ventilation change (4,000 cents) therefore
   changes the factor on the following Night tick.
4. Shelter relief (`barn` for confinement) scales heat and cold penalties.
5. Cold wind chill adds a health penalty; the sheltered herd cuts it.
6. Frozen trough water reduces drinkable share even when the reserve is full;
   `manage_water` thaw/fill and trough heaters restore it.
7. `observe-alerts.ts` raises heat-window alerts for layer, feedlot and
   broiler - not swine - and raises cold-wet newborn alerts for any species.

## Findings

- **SW-10** (Medium): no swine heat-window alert and no heat/ventilation term in
  `herdWelfare`.
- **SW-06** (High): the thermal load is applied to an animal already at market
  weight, so the heat-effect on gain cannot be observed as weight change.

## Stage verdict rationale

The thermal calculation is real, persisted-lever-driven and consequential for
health and mortality, and interventions do persist. The forward-looking alert
and the welfare linkage are missing for swine, so the agent cannot see a heat
event before mortality as the design requires. Partial.
