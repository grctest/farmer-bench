# Stage 4 - Calving

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Partially functional.** `assist_birth` prices the jack/vet/section ladder against persisted dystocia inputs and ignores caller skill. Unassisted calving, however, never consults dystocia risk at all, and the lost-calf branch still banks a colostrum newborn.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `manage_livestock action=assist_birth` | livestock group | `assistBirthLivestock` | calves, health | - | herd, movements | result code | vet fee | `registry-livestock-husbandry.ts:762-928` | source-verified |
| Reachable | assist window | - | - | only final 7 days | - | `daysBred >= gestation-7` | `VALIDATION_ERROR` otherwise | - | `registry-livestock-husbandry.ts:770-791` | source-verified |
| Executed | method ladder | - | - | jack/vet/section | - | - | invalid method refused | fee by method | `registry-livestock-husbandry.ts:792-821` | source-verified |
| Executed | risk inputs | `dystociaRisk` | - | persisted sire weight/dam weight | - | `breedingInputs` | severity/note | - | `registry-livestock-husbandry.ts:801-809`; `livestock-ration.ts:609+` | source-verified |
| Executed | operator skill | `routineOperatorSkill` | - | caller `skill` ignored | - | worker skill | `ignoredArgs` | - | `registry-livestock-husbandry.ts:810-815, 922-923` | source-verified |
| Effective | calf loss | - | - | jack on severe risk | - | death movement | `DYSTOCIA_LOSS` | - | `registry-livestock-husbandry.ts:832-857, 888-904` | source-verified |
| Effective | dam recovery | - | `recordHerdBirth` | health penalty, colostrum | - | colostrum seam | - | - | `registry-livestock-husbandry.ts:868-887`; `livestock-nutrition.ts:410-431` | source-verified |
| Absent | unassisted risk | - | - | no dystocia use | Night birth | - | - | - | `livestock-breeding.ts:295-343` | source-verified |
| Observable | calving due | - | - | - | - | forecast item | `calvingDue.dueDay` | - | `observe-views.ts:3640-3655` | source-verified |

## Trace

- Assist is allowed only within the final week of gestation; it immediately calves for a $ fee (`registry-livestock-husbandry.ts:770-821`).
- Risk comes from persisted sire birth weight and dam weight; a severe jack pull can lose the calf and costs dam health, while section always saves the calf at a dam penalty and vet is safe (`registry-livestock-husbandry.ts:801-857`).
- Operator skill is the assigned worker's, and a caller `skill` is echoed as ignored (`registry-livestock-husbandry.ts:810-815, 923`).
- Unassisted calving in `advanceHerdGestation` never calls `dystociaRisk`; every unassisted birth succeeds with its litter (`livestock-breeding.ts:295-343`).
- The loss branch calls `recordHerdBirth` with a full colostrum reserve and `newbornHead` omitted, so `newborns` still increments by one (`registry-livestock-husbandry.ts:869-887`; `livestock-nutrition.ts:421-429`).

## Findings

- **CW-08 (High).** Unassisted calving ignores dystocia risk entirely, so a high-risk birth that the agent does not assist always survives (`livestock-breeding.ts:295-343`). Fix: run `dystociaRisk` in the unassisted path and apply a seeded calf-loss/dam-health outcome.
- **CW-01 (Medium).** A lost calf still banks one colostrum newborn and a full reserve, so `give_colostrum` can feed a calf that died (`registry-livestock-husbandry.ts:869-887`; `livestock-nutrition.ts:410-431`). Fix: call `recordHerdBirth` without a reserve on loss, or pass the real surviving calf count.
- **CW-09 (Medium).** The only calving alert is the due date; no alert marks the assist window opening/closing (`observe-views.ts:3640-3655`). Fix: publish an assist-window deadline with `manage_livestock` as enabling tool.
