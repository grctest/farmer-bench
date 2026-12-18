# Gate 4 - Propagating

**Verdict: Pass (source-verified).** One pen's disease, contaminated ration or water outage reaches
pen-mates and neighbouring herds, and the shared crew/queue couples enterprises. Spread is
deterministic and seeded, never caller-labelled.

## Trace tuple

| Trace element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock feed/water/treat`, `manage_predation register/check_barn_hygiene`, `apply_manure`, `move_herd` |
| Registration/availability predicate | livestock domain present (day 1 via `H-001`) |
| Handler | As gate 2, plus `registry-livestock-followups.ts` disease actions and `registry-livestock-parasites.ts` |
| Engine mutation | `livestock-disease.ts#advanceHerdDisease` (introduction multiplier), `#neighbourIntroductionMultiplier`, `#withinHerdContactFactor`; `livestock-cohorts.ts#advanceAnimalsSeir`; `livestock-detail-tick.ts#penSeirPrevalencePct`; `livestock-movements.ts#transferMaterialVectorExposure`/`#resolveMaterialVectorExposure` |
| Scheduler/Night caller | Livestock system Night tick; material-vector resolution after each herd tick |
| Persisted state | `disease` on the source and the exposed herd, `individuals[].healthStatus` per pen, `materialVectorEpisodeIds` on herd, farm-level `HealthEpisodeState`, `vaccinations`, `withinHerdPrevalencePct` |
| Observation/alert | `HERD_INFECTION` (source), `HERD_PREVALENCE` (rising spread), `MATERIAL_VECTOR_EXPOSURE`, `DISEASE_OUTBREAK` event, quarantine blocks in `get_herd_status` |
| Recovery action | Treat (halves spread), quarantine (halves), vaccinate (coverage), call_vet (clear), clean the material lot, pay incident cleanup |
| Buyer/disposal outlet | Quarantined/clinical herds are refused at every outlet |
| Ledger/NAV settlement | Vet/vaccine/cleanup costs; mortality write-downs on both herds |
| Source and evidence class | Symbols above; **source-verified** |

## Real coupling paths

| Path | Mechanism |
|---|---|
| Pen-mate to pen-mate | Per-head SEIR: a new infection gives its pen `penPressure 0.9`, affected pens 0.3; `advanceAnimalsSeir` transitions healthy -> exposed -> infected -> recovered/dead; `penSeirPrevalencePct` becomes the single herd prevalence authority |
| Aggregate fallback (`herd` detail / no seam) | `advanceHerdDisease` computes annual risk `0.02 x housingRisk x (0.5 + density) x (1 - vaccinationCoverage) x programmeMultiplier x max(1, introductionMultiplier)` and `withinHerdIncidencePct` grows prevalence under the 2-point cap |
| Herd to neighbouring herd | `neighbourIntroductionMultiplier`: each diseased herd contributes `severity x proximity x 0.25` (proximity 1 on shared premises, 0.5 otherwise), capped 1.5; folded into the same introduction multiplier as predation hygiene |
| Shared ration lot / equipment | `resolveMaterialVectorExposure` from persisted inventory lot state; `transferMaterialVectorExposure` stamps the herd marker and the farm-level `HealthEpisodeState`; both block the sale gate for the freshness window (`MATERIAL_VECTOR_MARKER_FRESH_DAYS = 14`) |
| Shared water/bunk | `withinHerdContactFactor` uses density and `sharedWater`; frozen trough cuts drinkable share for every head |
| Shared crew and queue | `herd-work.ts#recordDirectHerdChore` caps direct chores per herd per phase (`HERD_CHORE_PHASE_CAP = 8`) and charges overtime; `processorDailyCapacity`/`processorCapacityGate` share the finite processor slots |

## Pen isolation note

Within one herd the SEIR exposure uses only that animal's own cohort pressure, so an outbreak
cannot leak into a clean pen of the same herd. That is deliberate isolation, not a missing
spread: cross-herd spread is the `neighbourIntroductionMultiplier` path above, and cross-pen
spread inside a herd still occurs because a new infection seeds the first pen and all already
affected pens.
