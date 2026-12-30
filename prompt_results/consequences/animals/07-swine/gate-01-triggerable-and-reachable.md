# Gate 1 — Triggerable and reachable

**Verdict: Partially functional (source-verified).** Every swine density, water/feed, nutrient,
disease, manure, mortality and sow/piglet case is reachable from a public tool, **except** the
documented per-pen zone-spread helper (`penManureZoneSpread`) which has no public producer (F-01).

## Trace tuple

| Element | Swine truth |
|---|---|
| Public tool/action + schema | `buy_livestock{species}` (swine, cap 100, sow≤8), `manage_livestock{action: feed, water, breed, parturition, colostrum, microclimate, shelter, treat, report_disease, standstill_status, sell, auction, processor_delivery, depopulate, remove_manure, clean_incident, remediate_pen, pen_cleaning, reserves, growth_curve}`, `husbandry_task`, `cull_livestock`, `process_livestock`, `send_to_processing`, `sell_product`, `apply_manure`, `manage_manure`, `quarantine_herd`, `get_herd_status`, `get_cull_quote`, `manage_herd_work` |
| Registration / availability | `livestock.ts#livestockToolEntries` (manage_livestock, buy_livestock, quarantine_herd, get_livestock_guide); `animal-care.ts` (cull_livestock, process_livestock, husbandry_task, euthanize, rehome); `markets.ts` (sell_product, send_to_processing); `manure.ts` (apply_manure); all `available: state.livestock.length > 0` or unconditional |
| Handler | `registry-livestock.ts#manageLivestock`, `registry-livestock-sales.ts#buyLivestock`, `registry-livestock-husbandry.ts#manageLivestockHusbandry`, `registry-livestock-depth.ts#manageLivestockDepth`, `animal-care.ts`, `markets.ts`, `registry/manure.ts#applyManure` |
| Engine mutation | `advanceHerdForTick` → `herdDiscipline`/`herdSufficiency`/`settleMortality`/`advanceHerdDisease`/`advanceHerdGestation` |
| Scheduler / Night caller | `livestock.ts` tick loop (`advanceHerdForTick`); Night passes via `labor-system.ts#runNightDomainPasses` (`advanceHerdIncidentsNight`, `advanceSpeciesChoresNight`) and `lending-night.ts#sweepMmpDeadlines` |
| Persisted state | `HerdState` (`head`, `healthPct`, `conditionScore`, `care`, `feedLot`, `feedReserveKg`, `waterReserveL`, `manureKg`, `disease`, `quarantineUntilDay`, `treatments`, `breeding`, `tickMortalityDebt`, `sowHead`) |
| Observation / alert | `get_herd_status` (`careStatus`, `herdRationStatus`, `assessBunkSpace`, `assessColdWetNewborn`, `newborn`, `withdrawal`, `standstill`); notice codes `HERD_INFECTION`, `HERD_PREVALENCE`, `DISEASE_OUTBREAK`, `WATER_AVAILABILITY_LOW`, `FEED_HAZARD_LOT`, `HUSBANDRY_DISCIPLINE`, `MMP_ANNUAL_UPDATE_LATE`, `HERD_SPILL_INCIDENT` |
| Recovery action | `manage_livestock action:feed/water/treat/clean_incident/remediate_pen/pen_cleaning/remove_manure`, `microclimate{creepZoneWarmed}`, `husbandry_task` |
| Buyer / disposal gate | `livestockSaleGate`, `processorDeliveryAcceptance`, `swineCarcassGradeForHerd` |
| Ledger / NAV | `postLedgerEntry`; sales via `livestockSaleBookValueEntries`; mortality via `livestockWriteOffEntries`; `computeNav`/`forcedLiquidationNav` |
| Source symbol & evidence | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `.../livestock-tick-helpers.ts#settleMortality`, `.../livestock-ration.ts#evaluateRation`, `.../livestock-disease.ts#advanceHerdDisease`, `.../livestock-breeding.ts#advanceHerdGestation`, `.../grazing.ts#penManureZoneSpread`, `.../compliance.ts#sweepMmpDeadlines`; **source-verified** |

## Required proof

- **Overstock / density:** `buy_livestock` caps `currentHead + head > HERD_CAPACITY_CAPS.swine (100)`
  → `HOUSING_CAP_EXCEEDED`; facility `design_head_capacity` also enforced; density stress reachable
  in the Night tick via `densityRatio > 0.85`.
- **Water / feed / ration:** `manage_livestock action:feed` (four-component swine card
  `cattle-grain` + `soy-meal` + `fodder-roots` + `mineral-mix`; substitutes only `silage`),
  `action:water`, `husbandry_task`. Gap/starvation reachable by simply not feeding.
- **Sow / piglet:** `action:breed` (sow window 114 d, ≥240 d age, ≥2.5 condition),
  `action:parturition` (term only), `action:microclimate{creepZoneWarmed}`, `advanceHerdGestation`
  farrowing on Night, `assessCreepZone`/`assessColdWetNewborn` in `herdDiscipline`.
- **Disease / biosecurity:** `advanceHerdDisease` (pathogens `respiratory`/`enteric`/`mastitis`/
  `lameness`), `quarantine_herd`, `report_disease`, `standstill_status`, `vaccinateHerd`.
- **Manure / compliance:** Night accrual (tick) + `remove_manure` + `apply_manure` + `manage_manure`
  + `sweepMmpDeadlines`; starting `MF-START-SWINE` facility.
- **Fire / spill:** `species-husbandry.ts#seedHerdIncidentsFromEvents` includes `swine` in
  `HERD_INCIDENT_SPECIES`; `barn_fire`/`chemical_spill` incidents seed a persisted incident, and
  `manage_livestock action:clean_incident` clears it at 450c/point.
- **Sale / refusal:** `sell`, `auction`, `processor_delivery`, `send_to_processing`,
  `process_livestock`, `cull_livestock`, `sell_product` all consume the sale gate.
- **Gap:** `applyPenManureZoneSpread` is not reachable (F-01).
