# Gate 4 - Propagating

**Verdict: Partially functional.** Within-herd prevalence, dam-to-newborn mortality, neighbouring-herd pressure and material-vector exposure are real. Two propagation links the prompt asks for are not wired: shared-water contact is never passed to the contact factor, and cow-to-calf infection at individual level only exists when a detail seam is present.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `buy_livestock` (introduce an animal), `manage_livestock action=treat/vaccinate`, `manage_predation`, feed from a contaminated lot (`feedLivestock`) |
| Registration/availability predicate | A detail seam (`cohorts`/`individuals`) upgrades spread to per-head SEIR; otherwise the aggregate path applies (`livestock-tick.ts:772-777,1106`) |
| Handler | Night tick `advanceHerdDisease`, `advanceAnimalsSeir` via `advanceHerdDetail` |
| Engine mutation | `disease.withinHerdPrevalencePct`, per-head `healthStatus`, `colostrum.newborns/calvesFed`, `materialVectorEpisodeIds`, `healthEpisodes` |
| Scheduler/Night caller | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` Night branch; `advanceHerdDisease` (`src/farmbench/engine/livestock-disease.ts:188`); `advanceAnimalsSeir` (`src/farmbench/engine/livestock-cohorts.ts:542`) from `src/farmbench/engine/livestock-detail-tick.ts:481` |
| Persisted state | `disease`, `individuals[].healthStatus`, `colostrum`, `materialVectorEpisodeIds`, farm `healthEpisodes` |
| Observation/alert | `HERD_INFECTION`, `HERD_PREVALENCE`, `MATERIAL_VECTOR_EXPOSURE`, `withdrawal`/`standstill` observation |
| Recovery action | Treatment with withdrawal, vaccination, quarantine, `clean_incident`, lot disposal |
| Buyer/disposal gate | `livestockSaleGate` QUARANTINE_BLOCK / CLINICAL_SICK / WITHDRAWAL |
| Ledger/NAV settlement | Treatment ledger; mortality write-off of infected animals |
| Exact source symbol | `advanceHerdDisease` (`livestock-disease.ts:188-358`), `withinHerdContactFactor` (`:48-64`), `neighbourIntroductionMultiplier` (`:413-444`), `advanceAnimalsSeir` (`livestock-cohorts.ts:542-610`), `colostrumMortalityInputs` (`livestock-nutrition.ts:375-390`) |
| Evidence class | source-verified |

## Links that are real

- **Cow to calf (colostrum/dam disease):** an infected dam adds `damDiseaseNeonatal = severity * newbornShare * (1 - neonatalCover) * 0.02` to the mortality rate (`livestock-tick.ts:1258-1272`), and the colostrum cover is read from persisted `calvesFed/newborns` (`livestock-nutrition.ts:375-390`).
- **Pen-mates:** `advanceHerdDisease` grows `withinHerdPrevalencePct` by the capped incidence (`livestock-disease.ts:242-267`) and the aggregate tick prices it (`livestock-tick.ts:1180-1186`). With a per-head table, `penSeirPrevalencePct` is the single prevalence authority and `advanceAnimalsSeir` moves animals healthy -> exposed -> infected -> recovered/dead under pen pressure (`livestock-cohorts.ts:542-610`).
- **Neighbouring herd:** `neighbourIntroductionMultiplier` adds up to a 1.5 multiplier (then the caller clamps the product at 2) into the annual infection risk (`livestock-disease.ts:413-444`; call at `livestock-tick.ts:1121-1134`).
- **Material vector:** a hazardous active feed lot stamps an episode id on the herd and a farm episode (`livestock-tick.ts:1929-1964`; `src/farmbench/engine/livestock-movements.ts#resolveMaterialVectorExposure`, `#activeMaterialVectorEpisode`).
- **Shared bedding:** `beddingShort` is farm-wide and penalizes every bedding-sensitive herd in the same tick (`livestock.ts:413-495`, `adjustedHealthPct` poultry branch).

## Gaps

- `withinHerdContactFactor` accepts `sharedWater`, but `advanceHerdDisease` is called without it (`livestock-tick.ts:1108-1137`), so the `0.75` shared-water reduction is unreachable and the prompt's "shared water/mineral point" spread is only represented by density, not by an actual shared-water factor.
- Cow-to-calf *infection* (as opposed to neonatal mortality) is not a distinct caller: the calf is folded into herd head, and only the per-head SEIR table (when present) distinguishes individuals.
