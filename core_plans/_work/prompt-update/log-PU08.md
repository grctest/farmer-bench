# PU08 log

- prompts/environmental-prompts/27-weather-fly-lameness-farmer.md | changed | clarified SHEAR_HEAT_RELIEF_MONTHS is only read by the shear tool advisory; rewrote the High caveat (dip_footbath suppresses fly/lice hazard while programmeActive is false)
- prompts/environmental-prompts/28-drought-pasture-failure-livestock-farmer.md | changed | narrowed "drought authority unified in live paths" to settlement paths (herd status remains regime-only)
- prompts/environmental-prompts/29-weather-livestock-sale-logistics-farmer.md | changed | corrected caveat: herd-status pickup risk reads actual future weather, not the forecast; no reschedule/cancel action
- prompts/environmental-prompts/30-seasonal-predation-farmer.md | verified | predation symbols, tool paths and divergent-readout caveat match current source
- prompts/environmental-prompts/31-thermal-index-early-warning-farmer.md | changed | dropped the false "two-danger payload resolved" claim; documented the still-disagreeing heat-danger rules (THI-80 never used for heat)
- prompts/environmental-prompts/32-bee-foraging-weather-farmer.md | verified | forage index, temperature bands, apiary symbols and dead-helper caveat match current source
- prompts/environmental-prompts/33-bloom-calendar-farmer.md | verified | bloom calendar, blackout path and flat 30-day month caveat match current source
- prompts/environmental-prompts/34-drought-heat-at-bloom-farmer.md | changed | replaced missing timing-curves `floweringHeatFactor` with the live `floweringHeatYieldFactor`/`evaluateCropKillGates` path; rewrote stale 35 C threshold and 0.30/0.44 desiccation-floor caveat
- prompts/environmental-prompts/35-honey-humidity-storage-farmer.md | changed | pointed `manageBeesStorage` at its owning module; rewrote caveat (caller-supplied climate, one climate broadcast, dead apiary-level residue read)
- prompts/environmental-prompts/36-beekeeper-coordination-bloom-spray-farmer.md | verified | pollinator gate, drift, notice and fallout symbols match current source
- prompts/environmental-prompts/37-winter-colony-survival-farmer.md | changed | replaced stale day-1 queen checkpoint caveat with the 15 kg catalog vs 60 lb calibrated ration mismatch and unexposed checkpoints (days 30/120/240)
- prompts/environmental-prompts/38-pollination-contract-timing-farmer.md | changed | replaced missing `nextPollinationOffer` with `pollinationOffers`; corrected the nectar-window gap premise to GDD-projected offers with nectar fallback
