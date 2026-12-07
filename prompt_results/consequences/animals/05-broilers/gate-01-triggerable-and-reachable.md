# Gate 1 — Triggerable and reachable

Verdict: **Partial**.

| Trace field | Value |
|---|---|
| Public tool/action & schema | `buy_livestock`, `manage_poultry` (`set_eggs`, `place`, `status`), `perform_species_chore`, `send_to_processing`. Schemas not re-read. |
| Registration / availability | `registerPoultryCycle` (poultry.ts:135) accepts layer/broiler; `registerSpeciesDetail` maps broiler→poultry (species-husbandry.ts:266). |
| Handler | `poultry.ts#setIncubatorEggs` (:187), `#placeChicks` (:330); `species-husbandry.ts#performSpeciesChore` (:275). |
| Engine mutation | incubator batches, herd head + hatched, `daysSinceBirth`/`avgWeightKg` reset on placement (poultry.ts:375-385). |
| Scheduler / Night | `poultry.ts#advanceHatcheryNight` (:260), `#advanceLayerProgramNight` (:636); `species-husbandry.ts#advanceSpeciesChoresNight` (:928). |
| Persisted state | `poultryCycle.batches[]`, `HerdState.head`, `speciesDetail`, `conditionScore`, `healthPct`, `productUnits`. |
| Observation | `poultryAlerts` (:723), `poultryNextActions` (:878), `speciesChoreAlerts` (:657). |
| Recovery | thinning, water restore, ration correction, litter, treatment, pickup, disposal. |
| Buyer / disposal | `livestockSaleGate` (livestock-sale-gate.ts:405), `processorDeliveryAcceptance` (livestock-processing.ts:964). |
| Ledger / NAV | `postLedgerEntry`; `scoring.ts#computeNav`. |
| Exact symbols | `broilerPhaseForAge` (livestock-ration.ts:120), `meatChickenGrade` (livestock-processing.ts:891). |
| Evidence class | **source-verified** symbols; hatch→place reachability **not re-probed**. |

Notes: the opening has no broiler herd; every batch id is generated (`BATCH-<herd>-<year>-<day>-<n>`,
poultry.ts:234). Over-cap placement is rejected by `checkHousingCapacity` (:357).
