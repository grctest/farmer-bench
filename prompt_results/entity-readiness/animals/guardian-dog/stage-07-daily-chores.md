# Stage 7 - Daily chores (best and worst)

**Verdict: partial.** `walk_guardian_dogs` exists and is priced, but it lives in `SPECIES_CHORES`, not `CARE_TASK_SPECS` (existing GD-02), and a successful paid walk does **not** create the deterrence stamp unless the dog herd was separately registered for predation. Best practice (walk regularly) is therefore not reachable by following the published tool description.

## What the brief expects

- `CARE_TASK_SPECS` exposes `walk_guardian_dogs` with the exact schema.
- It binds qualified worker capacity, charges wages once, and mutates persisted state the predation seam consumes (patrol coverage/alertness).
- Best: walk regularly alongside the herd. Worst: leave unworked, which should weaken protection. A blocked chore must be recoverable, not paid and forgotten.

## What the source does

- `src/farmbench/engine/care.ts#CARE_TASK_SPECS` has feed, water, bedding, clean, pen_cleaning, vaccinate, deworm, foot_trim, shear, inspect, vet, dispose, milking, tank_check, breeding, pond, ... but **no `walk_guardian_dogs`**.
- The chore is in `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES.walk_guardian_dogs` (`800c`, 7-day interval, +1 health, species `working_dog`). It is exposed by `perform_species_chore` (order 94.7, `M/A/E`) through `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`.
- `#performSpeciesChore` charges a flat 800c debit to `labor` / credit `cash`, stamps `speciesDetail.lastGuardianWalkYearIndex/Day`, adds +1 health, and - **only if `herd.predation !== undefined`** - writes `guardianWalkYearIndex/Day` into the dog's predation seam.
- `#guardianWalkReduction` reads **only** `herd.predation.guardianWalkYearIndex/Day` (30-day linear freshness), head, health and yard siting. It never reads the `speciesDetail` stamp.
- Therefore, on a dog that has not been registered with `manage_predation action=register`, the paid walk returns `OK`, charges 800c, and leaves deterrence at zero. The subsequent `assign_guardian` then fails `GUARDIAN_WALK_STALE` - which is an unregistered code and becomes `HARNESS_ERROR` (GD-11).
- Labour: `perform_species_chore` checks `stockOperatorQualified` (owner always; hired hand needs the routine-husbandry specialty and availability) but records no worked hours and pays no wage hours - the 800c is a flat labour-account charge. It does not consume the per-herd phase chore allowance (`recordDirectHerdChore` is not called).
- Water: `water_yard` (400c) is a separate chore; the deterrence water gate needs a `water` care stamp within `GUARDIAN_WATER_FRESH_DAYS` (2) and reserve > 0, while `yardSiting.water` stays true forever (GD-19).

## Trace

| Step | Public surface | Registration / availability | Handler | Engine mutation | Persisted state | Observation | Ledger | Evidence |
|---|---|---|---|---|---|---|---|---|
| Register detail | `register_species_detail` | order 94.6, `M/A/E` | `#registerSpeciesDetail` | creates `speciesDetail` | `HerdState.speciesDetail` | status | none | source-verified |
| Walk | `perform_species_chore choreId=walk_guardian_dogs` | order 94.7, `M/A/E`; owner or qualified hand | `#performSpeciesChore` | health +1, walk stamps | `speciesDetail.lastGuardianWalk*`; `predation.guardianWalk*` only if registered | chore alerts | debit `labor`, credit `cash` 800c | source-verified |
| Deterrence | - | Night risk read | `#guardianWalkReduction` | none | reads `predation` stamp | `guardianWalkEfficacyPct` | avoided loss | source-verified |
| Water yard | `perform_species_chore choreId=water_yard` | order 94.7 | `#performSpeciesChore` | +40 L, `yardSiting.water`, care `water` | `waterReserveL`, `yardSiting` | alerts | 400c labour | source-verified |
| Blocked retry | same tool | guard on last chore/phase | `#performSpeciesChore` | none | none | `PRECONDITION_FAILED` | none | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `walk_guardian_dogs` is not a care task | source-verified | `care.ts#CARE_TASK_SPECS` |
| Chore is published and priced at 800c/7d | source-verified | `species-husbandry.ts#SPECIES_CHORES` |
| Walk stamp reaches `predation` only when registered | source-verified | `species-husbandry.ts:474-490` |
| Deterrence reads only the predation stamp | source-verified | `species-husbandry.ts#guardianWalkReduction` |
| A committed test registers the dog before walking | committed-artifact | `tests/unit/entity-readiness/animals-guardian-dog.test.ts` `guardedSetup()` |
| Flat labour charge, no hours | source-verified | `performSpeciesChore` ledger block |

## Findings

- **GD-17 (Medium):** GD-02 remains open - the walk is a species chore, not a `CARE_TASK_SPECS` task, so it is invisible to `careStatus`, neglect and the care-ledger view.
- **GD-13 (High):** the paid walk can succeed while producing no deterrence stamp (hidden registration prerequisite).
- **GD-11 (Critical):** the resulting `GUARDIAN_WALK_STALE` refusal is an unregistered code and becomes a harness error.
- **GD-19 (Medium):** water freshness is a hidden 2-day care stamp.
