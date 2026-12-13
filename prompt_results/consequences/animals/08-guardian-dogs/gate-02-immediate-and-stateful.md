# Gate 2 — Immediate and stateful

**Verdict: pass (source-verified).**

| Trigger | First material mutation | Exact source symbol | Persistence site |
|---|---|---|---|
| Buy dog | herd row + `workingAnimal` + `yardSiting` | `registry-livestock-sales.ts`:2259-2268 | `HerdState` |
| Walk | `speciesDetail.lastGuardianWalkYearIndex/Day`, `+1` health; predation walk stamp only when the seam exists | `species-husbandry.ts#performSpeciesChore` (:453-481) | `speciesDetail`, optional `predation` |
| Yard repair | `yardSiting.secured/sheltered` true; water preserved or reserve-derived | `species-husbandry.ts` (:482-503) | `yardSiting` |
| Yard water | `waterReserveL += 40`, `yardSiting.water = true`, water care stamp | `species-husbandry.ts` (:504-517) | reserves, yard, care |
| Assign | `predation.guardianHerdIds` appended | `predation.ts#assignGuardian` | assignment ids |
| Predation kill | event + death movement + head down; empty dog herd loses walk stamp | `predation.ts#advancePredationNight` (:892-1009) | events, movements, head, predation |
| Bite liability | losses debit / cash credit | `wellbeing-system.ts#postGuardianDogLiability` | ledger |
| Neglect | care ages and `healthPenaltyPerDay` | `care.ts#careStatus` | derived from care ledger |
| Stale walk | freshness decays from the stamp; deterrence falls | `species-husbandry.ts#guardianWalkReduction` (:590-634) | derived |

Every row changes persisted state or a derived-from-persisted value; no trigger mutates only a notice. Evidence class: source-verified; no runtime probe.
