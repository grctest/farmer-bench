# Gate 4 - Propagating

Verdict: **PARTIAL.** One sick cow does reach her calf and pen-mates through the live SEIR and
aggregate disease paths, and a sick herd raises the neighbouring herd's introduction hazard. The
shared-water contact input has no live caller, and there is no herd-to-herd path from a shared hay
lot or crew.

## Trace tuple - `beef_cow_calf`

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock` (`feed`, `breed`, `treat`, `movement`, `report_disease`), `buy_livestock`, `quarantine_herd`, `manage_predation`, `send_to_processing` [source-verified] |
| Registration/availability predicate | Livestock domain active [source-verified] |
| Handler | `manageLivestock` -> feed/breed/treat/movement handlers; `buyLivestock` [source-verified] |
| Engine mutation | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` -> `src/farmbench/engine/livestock-cohorts.ts#withinHerdIncidencePct`; `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail` -> `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir`/`#penSeirPrevalencePct`; `src/farmbench/engine/livestock-disease.ts#neighbourIntroductionMultiplier`; `src/farmbench/engine/predation.ts#predationIntroductionMultiplier` [source-verified] |
| Scheduler/Night caller | `advanceHerdForTick` Night path (SEIR only when `night`, `livestockDetail` individual/cohort, or a detail seam exists) [source-verified] |
| Persisted state | `disease` (severity, daysRemaining, quarantined, `withinHerdPrevalencePct`), `individuals[].healthStatus` (healthy/exposed/infected/treated/recovered/dead), `vaccinations[]`, `materialVectorEpisodeIds`, `healthEpisodes` [source-verified] |
| Observation/alert | `HERD_INFECTION`, `HERD_PREVALENCE`, `PREDATION_EVENT`, `MATERIAL_VECTOR_EXPOSURE`, herd observation `welfare.issues` [source-verified] |
| Recovery action | `call_vet` with vet script (clears disease), `treat` (halves within-herd spread while withdrawal is active), vaccination (`vaccinateHerd`), quarantine (halves spread), disposal/hygiene, `register_predation` + controls [source-verified] |
| Buyer/disposal gate | `livestockSaleGate` `QUARANTINE_BLOCK` for disease and material-vector episodes; `movement` refuses under standstill (`issueMovementCertificate`) [source-verified] |
| Ledger/NAV settlement | Disease cuts value through condition/health/welfare and mortality write-off, not a separate posting [source-verified] |
| Evidence class | Source-verified; no runtime probe |

## Real coupling

1. **Cow to calf and pen-mates.** At a new herd infection `advanceHerdDetail` seeds the first pen at
   pressure `0.9` and affected pens at `0.3`; `advanceAnimalsSeir` rolls exposure per animal on the
   registered `herd.individual` stream. A newborn calf is appended to its dam's cohort
   (`calveAnimals` copies `dam.cohortId`), so it shares the dam's pen pressure. Pen isolation is
   structural: an outbreak in one pen never touches a clean pen.
2. **Herd-wide prevalence.** `advanceHerdDisease` grows `withinHerdPrevalencePct` by
   `withinHerdIncidencePct` from prevalence, head and bounded contact (`WITHIN_HERD_CONTACT_CAP = 2`),
   less a 0.1 recovery decay; `livestock-tick.ts#withinHerdMortalityFor` converts it to a capped
   mortality share and raises `HERD_PREVALENCE`.
3. **Neighbour herd.** `neighbourIntroductionMultiplier` adds `severity x proximity x 0.25` per
   diseased herd (proximity 1 on shared premises, 0.5 otherwise, seeded draw, cap 1.5) and is folded
   into `introductionMultiplier` with the predation hygiene multiplier.
4. **Predation/hygiene.** Uncollected carcasses and stale bedding raise `predationRisk` and
   `predationIntroductionMultiplier`; a killed animal appends a `death` movement that feeds the
   disposal clock.
5. **Material vector.** Feeding a hazardous lot stamps the herd marker and (from the feed tool only)
   a farm-level `HealthEpisodeState` that blocks the sale gate; the marker blocks for
   `MATERIAL_VECTOR_MARKER_FRESH_DAYS = 14`.

## Gaps

- `advanceHerdDisease` accepts `sharedWater` for `withinHerdContactFactor`, but no live caller passes
  it; the shared water/mineral point is not a spread input (FB-21).
- A shared hay lot does not couple herds: `feedHazard` is evaluated per herd from the active lot, but
  there is no herd-to-herd transmission from a common lot, and the Night marker never materializes
  the farm episode (FB-20).
- Crew-borne spread is not modelled: worker illness/availability affects labour, not herd disease.
