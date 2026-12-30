# Gate 4 — Propagating

## Verdict

**Functional with coupling caveats.** A sick herd can expose its own newborn calves, raise within-herd prevalence, share water with a co-located herd, receive neighbour pressure, and create contaminated-feed and material-vector holds. The paddock daily-intake seam is not yet the same authority as the rotation/parasite seam (F-06).

## Trace tuple

| Required element | Current evidence |
|---|---|
| Public tool/action and schema | `manage_livestock` `treat`, `colostrum`, `call_vet`, `movement`, `clean_incident`, `remove_manure`; `buy_livestock` with `daysBred`; `move_herd`/`rotate_pasture`; `manage_predation`; `run_herd_diagnostic`; `get_herd_health_status` and `get_herd_status`. |
| Registration / availability | All require a live herd; movement and sale are date/current-tick gated by `livestockSaleGate`; diagnostics require cash/skill/certification. |
| Handler | `advanceHerdDisease`, `advanceAnimalsSeir`, `herdSharesWaterWith`, `neighbourIntroductionMultiplier`, `withinHerdIncidencePct`, `advanceHerdDetail`, `damDiseaseNeonatal` in `advanceHerdForTick`, `resolveMaterialVectorExposure`, and `migrateHerdHealthStamps`. |
| Engine mutation | `advanceHerdDisease` increments `withinHerdPrevalencePct` through `withinHerdIncidencePct`, with quarantine/treated/vaccination reductions; `advanceHerdDetail` runs pen-scoped SEIR and rolls `perHeadPrevalencePct`/`disease.withinHerdPrevalencePct`; `colostrumMortalityInputs` drives newborn mortality; `neighbourIntroductionMultiplier` multiplies a herd's hazard; `herdSharesWaterWith` raises contact when two live herds share a paddock. |
| Scheduler / Night caller | `createLivestockSystem` calls `advanceHerdForTick`; inside it `advanceHerdDisease` runs each Night, and `advanceHerdDetail` runs when a detail seam/table exists; `advanceHerdIncidentsNight` consumes contaminated events. |
| Persisted state | `disease.pathogen`, `severity`, `daysRemaining`, `quarantined`, `withinHerdPrevalencePct`, `perHeadPrevalencePct`, `individuals[].healthStatus`, `treatments`, `care.diagnostics`, `materialVectorEpisodeIds`, `paddockId`, `premisesId`, `movements`, and `vaccinations`. |
| Observation / alert | `get_herd_status`, `get_herd_health_status`, `buildObservation` disease/contact/neighbour details, `NOTICE-HERD-ATTRITION`, `NOTICE-MATVEC`, `NOTICE-DISPOSAL*`, and `herdHealthAlerts`. |
| Recovery action | `call_vet` clears non-reportable disease only after a paid vet script; quarantine cannot be bypassed by transfer because `migrateHerdHealthStamps` carries disease/quarantine/withdrawal; movement certs and standstills survive into the next herd. |
| Buyer / disposal gate | `livestockSaleGate` refuses `QUARANTINE_BLOCK`, `STANDSTILL_BLOCK`, `CONTROL_ZONE_BLOCK`, and withdrawal; `advanceDisposalCompounding` seeds an enteric outbreak from stale dead stock; `processorDeliveryAcceptance` rejects quarantined/withdrawn/clinical loads. |
| Ledger / NAV settlement | Disease treatment costs and vet fees post to veterinary/cash; mortality write-downs post to ledger and NAV; a contaminated feed lot has `feedHazardHealthFactor` and a food-safety hold before sale. |
| Exact source symbols | `src/farmbench/engine/livestock-disease.ts#HERD_PATHOGENS`, `#advanceHerdDisease`, `#herdSharesWaterWith`, `#neighbourIntroductionMultiplier`; `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir`, `#withinHerdIncidencePct`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps`; `src/farmbench/engine/livestock-nutrition.ts#colostrumMortalityInputs`. |
| Evidence class | `source-verified`; no runtime probe. |

## Propagation chain

1. A newly infected herd gets `disease` with `quarantined:true`; `advanceHerdDetail` writes `healthy → exposed → infected` per animal, and the pen's per-head prevalence is rolled back onto the herd `disease.withinHerdPrevalencePct` (the pen SEIR authority replaces the aggregate incidence).
2. The next Night's `settleMortality` includes disease mortality, within-herd mortality, and `damDiseaseNeonatal`; a newborn with no colostrum coverage receives both the colostrum-mortality and dam-disease newborn terms. This is the cow-to-calf coupling.
3. `neighbourIntroductionMultiplier` and `herdSharesWaterWith` provide real cross-herd coupling into `advanceHerdDisease`; material-vector exposure is persisted as an episode and sale block.
4. **F-06 gap:** daily `pastureIntake` and `stockingDensityAuHa` read the farm's `fields`, while `rotate_pasture`/`graze_paddock`/`checkRotation` update `paddocks`. A herd assigned to a bare paddock can still draw forage from other fields, and resting a paddock does not change daily intake. The parasite load from the assigned paddock does feed `parasiteLoadForHerd`, so the propagation and feed legs are not one authority.
5. A sick cow also taints shared water/hay through the state-derived `feedQuality`/`sharedWater` terms and the `feedHazardHealthFactor` on a hazardous lot, so one neglected animal can affect pen-mates through real callers rather than a caller label.
