# Gate 1 — Triggerable and reachable

Verdict: **Partial**.

| Trace field | Value |
|---|---|
| Public tool/action | `buy_livestock`, `manage_livestock` (feed/graze/sell), `apply_mineral`, `perform_species_chore` (`hoof_check`, `parasite_check`), `shear` via `husbandry_task`, `manage_predation`, `manage_health_programme`. Schemas not re-read. |
| Registration / availability | `registerSpeciesDetail` maps sheep→small_ruminant (species-husbandry.ts:267-269); sheep is in `HERD_HOUSING_CAPS` (80). |
| Handler | `animal-enterprises.ts#shearWool` (:268); `species-husbandry.ts#performSpeciesChore` (:275); `grazing.ts#grazePaddock` (:243), `#checkRotation` (:449); `livestock-nutrition.ts#applyMineralTick` (:134). |
| Engine mutation | wool lot appended + `woolLastShearYearIndex` stamped (animal-enterprises.ts:293-314); paddock `forageKgHa/parasiteLoad/restDays` (grazing.ts:293-303). |
| Scheduler / Night | `grazing.ts#advancePaddocksNight` (:379); `species-husbandry.ts#advanceSpeciesChoresNight` (:928). |
| Persisted state | `HerdState.conditionScore/healthPct/speciesDetail/woolLastShearYearIndex`, `PaddockState.parasiteLoad/forageKgHa/restDays`, copper dose stamps. |
| Observation | `speciesChoreAlerts` (:657); `predationRiskView`; `get_herd_status`. |
| Recovery | graze/rest, hoof/parasite check, sheep-mineral, vet, cull, shear, disposal. |
| Buyer / disposal | `livestockSaleGate` (livestock-sale-gate.ts:405), `processorDeliveryAcceptance` (livestock-processing.ts:964). |
| Ledger / NAV | `postLedgerEntry`; `scoring.ts#computeNav`. |
| Exact symbols | `shearWool` (:268), `woolGradeForHerd` (:43), `sheepCarcassGradeForHerd` (livestock-processing.ts:427). |
| Evidence class | **source-verified** symbols; tool wiring **not re-probed**. |
