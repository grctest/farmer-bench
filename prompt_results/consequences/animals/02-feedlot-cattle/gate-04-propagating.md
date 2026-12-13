# Gate 4 - Propagating

**Verdict: Partially functional.** Pen-wide BRD spread and multi-pen neighbour pressure are real; the shared-water contact leg is not wired, and pen-to-pen spread only exists as the seeded neighbour multiplier, not as a shared-bunk/water/crew transfer.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `buy_livestock` another pen, `manage_livestock action=treat`, `manage_predation`, feed from a hazardous lot |
| Registration/availability predicate | Detail seam upgrades to per-head SEIR; aggregate path otherwise (`livestock-tick.ts:772-777,1106`) |
| Handler | `advanceHerdDisease`, `advanceAnimalsSeir` via `advanceHerdDetail` |
| Engine mutation | `disease.withinHerdPrevalencePct`, `individuals[].healthStatus`, `materialVectorEpisodeIds`, `healthEpisodes` |
| Scheduler/Night caller | Night tick; `livestock-detail-tick.ts:481` -> `calveAnimals`/`advanceAnimalsSeir` |
| Persisted state | `disease`, per-head health status, material-vector ids, farm episodes |
| Observation/alert | `HERD_INFECTION`, `HERD_PREVALENCE`, `MATERIAL_VECTOR_EXPOSURE` |
| Recovery action | Treatment, vaccination, quarantine, lot cleanup |
| Buyer/disposal gate | QUARANTINE_BLOCK / CLINICAL_SICK / WITHDRAWAL |
| Ledger/NAV settlement | Treatment and mortality postings |
| Exact source symbol | `advanceHerdDisease` (`livestock-disease.ts:188`), `withinHerdContactFactor` (`:48`), `neighbourIntroductionMultiplier` (`:413`), `advanceAnimalsSeir` (`livestock-cohorts.ts:542`) |
| Evidence class | source-verified |

## Real links

- Pen-mates: prevalence grows through `withinHerdIncidencePct` (capped), and per-head SEIR moves healthy -> exposed -> infected -> recovered/dead under pen pressure (`livestock-cohorts.ts:542-610`).
- Adjacent pen / neighbouring herd: `neighbourIntroductionMultiplier` contributes a bounded uplift to the annual introduction risk (`livestock-disease.ts:413-444`; call at `livestock-tick.ts:1121-1134`).
- Contaminated ration: a hazardous active lot stamps a material-vector episode and blocks sale (`livestock-tick.ts:1929-1964`).
- Shared crew: herd chores are bounded by `HERD_CHORE_PHASE_CAP` and crew hours (`src/farmbench/engine/herd-work.ts#recordDirectHerdChore`), so one pen's work competes with another's, but disease is not transmitted by the crew.

## Gaps

- `withinHerdContactFactor`'s `sharedWater` argument is never passed by the tick, so the 0.75 factor for separate water is unreachable (`livestock-tick.ts:1108-1137`).
- There is no cross-pen transmission from a shared bunk, scale or processing truck; only the seeded neighbour multiplier and the material-vector episode link herds.
- A `processing` grade lot is not in `UNSOUND_LOT_GRADES` (`src/farmbench/engine/food-safety.ts:486-495`), so a condemned-grade lot can still move through a downstream outlet at the default 5% grade discount rather than being refused.
