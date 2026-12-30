# Stage 5 — Health and biosecurity

**Verdict:** Fully functional (source-verified; no runtime probe).

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Health state | `herd.healthPct` persisted; `assertLivestock` requires 0..100; nightly tick changes it | `state/invariants-livestock.ts#assertLivestock`; `livestock-tick.ts` | source-verified |
| Treatment | `manage_livestock action=treat` → `recordTreatment(groupId, product, startedTick, withdrawalTicks, animalIds?)` persists a `TreatmentRecord` with withdrawal; `checkLivestockSaleAllowed` reads it | `engine/livestock-health.ts#recordTreatment` | source-verified |
| Working capacity | `guardianWalkReduction` = 0 below 40% health, full at 70%; `assignGuardian` rejects `<70` health (`GUARDIAN_UNHEALTHY`) | `species-husbandry.ts#guardianWalkReduction`; `predation.ts#assignGuardian` | source-verified, committed-artifact |
| Disease | `advanceHerdDisease` advances persisted disease; `predationIntroductionMultiplier` scales disease introduction by barn hygiene/carcasses; ticks read persisted state | `engine/livestock-disease.ts#advanceHerdDisease`; `predation.ts#predationIntroductionMultiplier` | source-verified |
| No caller healthy bypass | Health is only changed by engine writes; `assignGuardian`/deterrence read persisted `healthPct`, not tool args | `predation.ts#assignGuardian` | source-verified |
| Biosecurity chores | `vaccinate`, `deworm`, `inspect`, `vet` care tasks persist `care.lastVet*` and treatment records; `husbandry_task` and `manage_livestock action=treat` exist | `engine/care.ts#CARE_TASK_SPECS`; `registry/animal-care.ts` | source-verified |
| No reproduction | `breedLivestock` rejects guardian_dog with `PRECONDITION_FAILED` and a specific reason; `BREEDING_WINDOWS` has no dog key; purchase ignores `daysBred` | `registry-livestock-husbandry.ts#breedLivestock`; `livestock-breeding.ts#BREEDING_WINDOWS` | source-verified |
| Incidents/liability | Fire/spill incidents affect dog herds (`HERD_INCIDENT_SPECIES`); handling liability posts bounded CDT via `postGuardianDogLiability` at Night for freshly walked dogs | `species-husbandry.ts`; `wellbeing-system.ts#postGuardianDogLiability` | source-verified |
| Death removes effect | `advanceHerdDisease`/tick mortality reduces head; at `head=0` the walk stamp is cleared (`withoutGuardianWalkStamp`), and `guardianWalkReduction` returns 0 | `livestock-tick.ts` (~1838); `species-husbandry.ts#withoutGuardianWalkStamp` | source-verified |
| Invariant | walk stamp on `head: 0` rejected; `assertPredationState` bounded | `state/invariants-livestock.ts#assertPredationState` | source-verified |

## Trace

`manage_livestock action=treat` → `recordTreatment` → persisted
`herd.treatments[]` (withdrawal clock) → `checkLivestockSaleAllowed`/sale gate and
`livestockSaleGate` read it. Health changes from feed/water shortfall, thermal
stress, disease, incidents and tick mortality. A dog below 40% health contributes
nothing; a dog with `head: 0` has its walk stamp removed the same night and
`predationRisk` returns to baseline on the next tick.

No tool accepts a caller `healthy`/`disease` label; all reads are from persisted
state. A sick dog can still be assigned only if health ≥ 70% and walked, else
`GUARDIAN_UNHEALTHY` / `GUARDIAN_WALK_STALE`.

## Gaps

- **GD-10 (Low):** `assignGuardian` refuses `<70%` health while deterrence starts
  above 40%; an existing assignment at 55% health still deters but cannot be
  re-assigned after release.
- No guardian-specific disease vector (working dogs can carry disease between
  enterprises) beyond the generic herd disease/seam; scope note, not a blocker.
