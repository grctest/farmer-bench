# Gate 4 - Propagating

Prompt `06-sheep` | Seed `1` | Ruleset `standard` (prompt default; source `realism_v1`) |
Observability `full` | Detail `herd` (prompt default; source `individual`) |
Perturbation `baseline` | Difficulty `standard` | Stance `pragmatist` | Horizon 365/730.

Evidence: **source-verified**; **runtime-probed: none**; prior reports **historical**.

## Trace tuple

- **Public tool/action and schema**: buy/breed sheep, graze shared paddocks, register
  predation, buy/assign guardian dogs, sell lamb/wool, process/cull.
- **Registration and availability predicate**: as Gate 1.
- **Handler**: as Gate 1.
- **Engine mutation and real spread paths**:
  - Within flock: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` applies
    disease prevalence, mortality share and the parasite health penalty to the whole
    herd; `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` adds the lamb
    crop (`head: herd.head + litter`), and a sick dam's health is the same herd health
    that grades wool and carcass. Newborn mortality reads dam health through
    `neonatalMortality`.
  - Neighbouring herds: `src/farmbench/engine/livestock-disease.ts#neighbourIntroductionMultiplier`
    raises another herd's introduction risk from a diseased herd on the same or nearby
    premises (floor 1, capped); `advanceHerdDisease` folds it into
    `introductionMultiplier`.
  - Material vectors: `src/farmbench/engine/livestock-movements.ts#resolveMaterialVectorExposure`
    and `#transferMaterialVectorExposure` stamp a herd and the farm-level
    `HealthEpisodeState` from a contaminated feed lot; the sale gate reads it.
  - Shared paddock: parasite load is stored on `PaddockState`, so a second herd grazing
    the same paddock inherits the load.
  - Guardian capacity: `src/farmbench/engine/predation.ts#assignGuardian` refuses a dog
    already protecting another herd (`GUARDIAN_ALREADY_ASSIGNED`) and `MAX_GUARDIAN_HERDS`
    = `WORKING_DOG_CAP` 4 bounds a single herd's claim on all dogs; a kill that empties
    the dog herd clears its walk stamp.
  - Buyers/processors: wool grade and sheep carcass grade travel on lots and are read at
    `sell_product`/`send_to_processing`.
  - Pasture/water: overstocking density is measured over assigned grazeable acres and
  drives condition and mortality; frozen or undersized water cuts intake for every
  species on the same troughs.
- **Scheduler/Night caller**: `updateLivestock`, `advanceHerdForTick`, `advancePredationNight`.
- **Persisted state**: herd disease/quarantine, paddock parasite, material-vector episode ids,
  guardian ids, lot grades.
- **Observation/alert**: `HERD_INFECTION`, `HERD_PREVALENCE`, quarantine sale code,
  predation risk view.
- **Recovery action**: treat/vet, quarantine, rest paddock, assign guardians/controls.
- **Buyer/disposal gate**: shared sale gate across live and product outlets.
- **Ledger/NAV settlement**: treatment cost, mortality write-off, lot value.
- **Exact source symbol and evidence class**: symbols above are **source-verified**.

## Verdict

**PASS with caveats.**

Real cross-entity paths exist for disease (neighbour multiplier and material vectors),
shared paddock parasite load, lamb crop via dam health, guardian capacity and buyer
grading. Caveats: predator pressure does **not** automatically draw guardians off another
herd (assignment is exclusive and there is no unassign action); the cross-herd effect is
capacity competition plus kill-induced loss of a dog. Ordinary fox raids are poultry-only
(F10), so sheep predation propagation exists only through the opt-in `manage_predation`
seam.
