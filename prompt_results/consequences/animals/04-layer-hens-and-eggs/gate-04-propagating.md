# Gate 4 - Propagating

**Gate verdict: PASS WITH GAPS** - disease reaches flock-mates, the herd and buyers through
real state coupling; two named vectors (shared water point, crew) are not wired.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action=report_disease\|standstill_status\|movement`, `manage_poultry`, buy (diseased purchase is not direct - disease enters by draw, disposal contamination or evasion), `perform_species_chore`. |
| Registration/availability predicate | Live at day 1. |
| Handler | `reportDiseaseFollowup`, `movementFollowup`, `depopulateFollowup` (`registry-livestock-followups.ts`). |
| Engine mutation | Aggregate: `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` seeds `withinHerdPrevalencePct = 100/head`, grows it by `src/farmbench/engine/livestock-cohorts.ts#withinHerdIncidencePct` (cap 2 points/Night) and decays 10%; `WITHIN_HERD_CONTACT_CAP = 2` bounds density/housing/water contact; quarantine and active treatment halve spread; vaccination coverage cuts it. Per-head: `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir` with per-pen `penPressure` (new infection seeds the first pen at 0.9). Cross-herd: `neighbourIntroductionMultiplier`; `orderStandstill` writes `controlZoneMiles`; `depopulationPlan` removes head. |
| Scheduler/Night caller | `advanceHerdForTick` (Night branch) -> `advanceHerdDisease` + `advanceHerdDetail`; `advanceSpeciesChoresNight` floors egg contamination. |
| Persisted state | `herd.disease { pathogen, severity, daysRemaining, quarantined, withinHerdPrevalencePct, controlZoneMiles }`, `individuals[].healthStatus` (`exposed/infected/recovered/treated/dead`), `vaccinations[]`, egg lot `grade: 'contaminated'`, `quarantined: true`. |
| Observation/alert | `HERD_INFECTION` ("herd quarantined"), `HERD_PREVALENCE`, `STANDSTILL_ORDER`, `HERD_ATTRITION`, `poultry:*`, `species:*`, sale-gate refusals `QUARANTINE_BLOCK`/`STANDSTILL_BLOCK`/`CONTROL_ZONE_BLOCK`. |
| Recovery action | `treat` (withdrawal), `call_vet` (vet script clears disease), `report_disease` (order standstill), `depopulate` (removes head, pays indemnity). |
| Buyer/disposal gate | `livestockSaleGate` (quarantine/standstill/control-zone/withdrawal/clinical), `livestockProductGateBlock` for eggs, `lotFoodSafetyBlock` for contaminated lots. |
| Ledger/NAV settlement | Disease mortality writes down herd value (`livestockWriteOffEntries`); depopulation posts 50% indemnity (cash debit / `gov_payments` credit) plus a write-off. |
| Exact source symbol | `WITHIN_HERD_CONTACT_CAP`, `WITHIN_HERD_QUARANTINE_FACTOR`, `WITHIN_HERD_RECOVERY_DECAY`, `POULTRY_HPAI_ANNUAL_RISK` 0.001, `POULTRY_HPAI_SPECIES`, `CALIBRATED_DISEASE_RESPONSE.poultryHpai { depopulate: true, controlZoneMiles: 6.2, indemnityApplies: true }`, `DEPOPULATION_INDEMNITY_RATE` 0.5. |
| Evidence class | source-verified. |

## What is proven

- **One bird -> flock-mates**: with the forced `individual` detail, a new infection seeds pen pressure 0.9 and affected pens 0.3, and `advanceAnimalsSeir` moves healthy -> exposed -> infected -> recovered/dead on seeded per-head draws. The aggregate path additionally grows `withinHerdPrevalencePct` every Night and feeds `withinHerdMortalityFor`.
- **Herd -> egg lot / buyer**: floor-egg contamination is stamped onto the collected lot, and every egg outlet runs the whole-herd `livestockSaleGate` for the lot's source herd, so a quarantined flock cannot sell eggs through `sell_product`.
- **Herd -> other herds**: `neighbourIntroductionMultiplier` raises a herd's infection hazard from another herd's persisted severity; a reported HPAI order persists `controlZoneMiles = 6.2` and the sale gate refuses other avian flocks in the zone (`CONTROL_ZONE_BLOCK`, including the fail-closed case when distance cannot be resolved).
- **HPAI -> flock-wide depopulation**: a natural HPAI infection is `high_path_ai`, quarantined and reportable, so `depopulationPlan` accepts a depopulation with `DEPOPULATION_INDEMNITY_RATE = 0.5`; an explicit order adds the control zone. Evasion forfeits indemnity.
- **Reportable standstill**: 30 days for HPAI, ASF/PRRS use the calibrated 30-day trace-back lock.

## What is not proven / gaps

- **Shared water point**: `withinHerdContactFactor` accepts `sharedWater`, but no live caller passes it (grep shows only the disease module itself). The "feed/water points" vector is therefore not implemented in the herd path; only density and ranging shape contact. FB-LY-08 (Low).
- **Crew**: no source path models workers as a disease vector. The prompt's "shared crew" coupling does not exist; this is a documented gap, not a hidden one.
- **Litter as a disease vector**: litter condition feeds health/floor-egg degradation, but there is no pathogen transfer from litter into `advanceHerdDisease`; disease introduction uses `introductionMultiplier` from predation hygiene and neighbours only.
- Cross-pen spread is deliberately isolated: pen SEIR never leaks between pens, so "flock-wide" spread in per-head detail is pen-scoped by design.
