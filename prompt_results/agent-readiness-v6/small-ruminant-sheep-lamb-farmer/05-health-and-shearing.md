# Stage 5 - Health and shearing

Vaccination, treatment with withdrawal, FEC/drench and both shearing tools are registered and wired. The wool clip is a single annual authority shared by both shear producers. The direct drench path diverges from the mustered drench session (F12-03).

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Vaccinate | `husbandry_task` (`vaccinate`) | `animalCareToolEntries` | Care handler | Records vet care, cold-chain checks in the mustered path | herd-work Night | Care ledger | Care status | Cost posted | `src/farmbench/tools/registry/animal-care.ts:344`; `src/farmbench/engine/herd-work.ts#checkVaccineFridge` | source-verified |
| Treat with withdrawal | `manage_livestock action=treat` | `livestock` registry | Husbandry handler | `recordTreatment` sets withdrawal ticks; sale gate reads it | - | Withdrawal blocks sales | Sale rejection | Cost posted | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`; `src/farmbench/engine/livestock-health.ts#recordTreatment` | source-verified |
| FEC test | `manage_livestock action=fec_test` | Same | `handleParasiteActions` | Seeded burden from health, fee 2,500c, persists `lastFecYearIndex/Day` and `fecEpg` | - | Programme record | `drenchAdvised` when burden >= 200 | Fee posted | `src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions:35-104` | source-verified |
| Direct drench | `manage_livestock action=drench` | Same | Same | `drenchEfficacy` from persisted FEC/days-since-FEC/product; fee 1,500c; appends a treatment with a literal 48-tick withdrawal; no catalog product/species check; no once-guard | - | `drenchPlanId` only | `RESISTANCE_RISK` code | Fee posted | `src/farmbench/tools/livestock/registry-livestock-parasites.ts:106-189` | source-verified |
| Mustered drench | `manage_herd_work action=drench` | `herdWorkToolEntries` | `runDrenchDecision` | Validates `TREATMENT_PRODUCT_RULES` and species; one session completion; catalog `defaultWithdrawalTicks`; resistance tracked per herd | - | Session `complete` flag | Result note | Overtime cost | `src/farmbench/engine/herd-work.ts#runDrenchDecision` | source-verified |
| Direct shear | `shear_wool` | `cropAnimalExpansionToolEntries` order | Registry invoke | `shearWool`: species/head/annual gates; grades fleece; `recordCareTask('shear')`; `applyWoolClip` | - | `woolLastShearYearIndex` + care shear stamps | - | One wool lot | `src/farmbench/tools/registry/crop-animal-expansion.ts:447`; `src/farmbench/engine/animal-enterprises.ts#shearWool` | source-verified |
| Care shear | `husbandry_task` (`shear`) | `animalCareToolEntries` | Care handler | Records the shear care task and then clips through the same authority | - | Same annual gate | - | One wool lot | `src/farmbench/engine/livestock-husbandry.ts#applyWoolClip:2037-2119` | source-verified |
| Annual gate | Both shear tools | - | `applyWoolClip` | Rejects `ALREADY_SHEARED` on the herd year index or an existing `WOOL-<year>-<herd>` lot; consumes collectable wool units | - | One positive integer lb lot per herd-year | - | - | `src/farmbench/engine/livestock-husbandry.ts#applyWoolClip`; `#shearingYield`; `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts` | source-verified |

## Walk decision

- FEC evidence, resistance, cold chain, treatment records and the annual wool gate: **present**.
- Shared annual gate without double-clipping: **present** (lot id plus herd year index).
- One path bypasses catalog withdrawal and species validation: **F12-03**.
- Fully functional: **partially**.
