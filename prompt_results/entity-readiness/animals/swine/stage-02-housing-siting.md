# Stage 2 - Housing and siting (best and worst)

**Status: Partially functional (source-verified).** Confinement housing, density-scaled welfare, paid ventilation and water levers are live. Facility stage is not enforced and the welfare index treats all species the same way; there is no swine-specific siting disclosure.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Housing cap 100 is the density denominator | welfare/heat/ammonia reads | `livestock-constants.ts#HERD_HOUSING_CAPS` in `livestock-welfare.ts#herdWelfare` (`density = head/cap`), `livestock-ration.ts#heatFactorForHerd`, `livestock-husbandry.ts#ammoniaPpmForHerd` | derived | `get_herd_status` welfare band | welfare premium | source-verified |
| Welfare from persisted housing/density/ventilation | observation, sale | `herdWelfare`: space 25/20/10/0 at 0.6/0.85/1.0, health 20 %, facilities 4+3+3, bedding, care, `HOUSING_GUIDE_MATRIX` | housing id, head, bedding, water | `get_herd_status` | processor floor 50 | source-verified |
| Assigning a nonexistent/full facility is rejected | `buy_livestock`, `build_housing`, `move_herd` | `housing.ts#checkHousingCapacity` (`HOUSING_FULL`), facility `UNKNOWN_ID`, duplicate housing id | none | rejection data | none | source-verified |
| Ventilation changes thermal outcome next tick | `manage_livestock action:microclimate` | `livestock-husbandry.ts#microclimateLivestock` (airflow 0-24 h, 4,000 c) persists `ventilationAirflowHours`; `heatIntakeFactor` `airflowHours` lever adds up to +0.12 | `herd.ventilationAirflowHours` | result `airflowHours` | paid ledger | source-verified |
| Water outage deepens heat and cuts production | `manage_water`, tick | `heatIntakeFactor` `waterAvailable` -0.1; `livestock-tick-helpers.ts#waterAvailabilityForHerd`; `livestock.ts#updateLivestock` usable-water share | `waterReserveL, waterQuality` | reserve report alerts | sufficiency/mortality | source-verified |
| Predation is a real seam for swine | `manage_predation` | `predation.ts#predationRisk` (swine fly band 0; predator controls), `#advancePredationNight` posts kill movements | predation seam | `predationAlerts` | death movements | source-verified |
| Siting/heat disclosed before buying | `get_livestock_guide` | `tools/livestock/livestock.ts#livestockGuide` is dairy-only | n/a | n/a | n/a | source-verified |

## Trace

Housing binds a structure and an optional catalog facility. The species cap (100)
is the welfare/heat/ammonia denominator and is enforced on the buy side. Welfare is
one derived 0-100 index with capped components so good housing cannot offset
cruelty. Airflow and water availability are persisted levers read by the same
`heatIntakeFactor` the tick uses, so an intervention changes the next tick's
thermal math rather than emitting a notice. Predation for swine is the generic
seam (guardian dogs, controls, dead-stock disposal), not a swine-specific model.

## Findings

- **SW-M2 (Medium):** facility stage is not enforced - see stage 1.
- **SW-L2 (Low):** `get_livestock_guide` is hard-coded to `dairy_cow`, so a swine buyer gets no pre-purchase swine guide (housing density, 8 L water, heat onset, four-part ration). Fix: parameterise by species and publish the swine card. Positive: `species:swine` returns swine facts. Negative: the dairy guide is unchanged.
