# Stage 4 - Daily care

Question: do feed/water/collect, `manage_water`, species chores, husbandry tasks and
predation actions mutate persisted truth, charge once, expose recovery tools and reject
incompatible species?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Feed/water/collect | `manage_livestock` | action handlers `feedLivestock`, `waterLivestock`, `collectLivestock` | `src/farmbench/tools/livestock/registry-livestock.ts:3560-3600`, `:385-420` | source-verified (registration) |
| Water wrapper | `manage_water` | fill/test/treat/thaw/repair | `src/farmbench/tools/livestock/livestock.ts:184-200`; `registry-livestock.ts:2090-2260` | source-verified |
| Water must exist | `manage_livestock water` | working water_system structure | `registry-livestock.ts` (water path); `lat.md/livestock-systems.md` | source-verified |
| Species chores | `perform_species_chore` | check_brooder, manage_litter, collect_eggs, hoof_check, parasite_check, walk_guardian_dogs, mortality_pickup | `src/farmbench/tools/registry/species-husbandry.ts:43-77`; `src/farmbench/engine/species-husbandry.ts:175-275` | source-verified |
| Chore cost | engine | 700c collect_eggs, 1,400c brooder, etc. | `src/farmbench/engine/species-husbandry.ts:180-220` | source-verified |
| Chore capacity | tool | qualification only; no hours consumed | `src/farmbench/tools/registry/species-husbandry.ts:49-77` | source-verified |
| Husbandry task | `husbandry_task` | crew capacity and hours bound | `src/farmbench/tools/registry/animal-care.ts:424-500` | source-verified |
| Egg collect | chore | draws `productUnits`, books graded egg lot | `src/farmbench/engine/species-husbandry.ts:380-470` | source-verified |
| Floor eggs | Night | age/broken/contamination patch | `src/farmbench/engine/species-husbandry.ts:852-940` | source-verified |
| Predation | `manage_predation` | register/install/hygiene/status/dispose | `src/farmbench/tools/registry/predation.ts`; `lat.md/livestock-systems.md` | source-verified (registration) |
| Daily dedupe | chore | once per chore per phase tick / per day | `src/farmbench/engine/species-husbandry.ts:298-330` | source-verified |

## What works

- Chores are persisted, cash-charged, species-gated and de-duplicated per phase tick; repeat calls return `PRECONDITION_FAILED` instead of paying twice.
- Egg collection draws from the same `productUnits` bucket as `manage_livestock collect`, so units cannot be minted twice, and it books a graded, origin-stamped lot.
- Uncollected eggs degrade at Night (floor-egg age, wet litter, temperature), so neglect has a price.
- `husbandry_task` genuinely consumes qualified crew hours and refuses when none remain.
- Predation has a full action set (register/install/hygiene/status/dispose) and range flocks face fox raids.

## What is broken or missing

- **`perform_species_chore` bypasses crew capacity.** The handler checks operator qualification but never hours or the phase crew budget (`registry/species-husbandry.ts:49-77`), while the sibling `husbandry_task` does (`animal-care.ts:424-500`). An agent can run unlimited chores per phase with a single qualified operator as long as cash lasts.
- **The `collect_eggs` description contradicts the implementation.** The tool description says "counting only, no saleable lot" (`species-husbandry.ts:43-77`), but the engine books a graded egg lot (`:380-470`).
- **The chore cost is not itemized in the result.** The handler returns the engine data but not the 700c/1,400c charge or the remaining cash, so the agent cannot reconcile the cost.
- **Water requires a structure but the rejection is only discovered at call time**; there is no pre-flight read of the water system's condition in the poultry status.

## Verdict for this stage

Partially functional: the care mechanics are real and persisted, but two chore surfaces disagree on labor accounting and one description is wrong.

## Fixes

1. Route `perform_species_chore` through `bindChoreCapacity` (the `husbandry_task` helper) so chores consume the same crew hours, or document the free-chore exception.
2. Fix the `collect_eggs` description to say it books a graded egg lot.
3. Include `costCents` and remaining cash in chore results.
4. Add water-system condition to `manage_poultry status`.

## Regression scenarios

- Positive: a chore with sufficient crew hours succeeds and records the task once per day.
- Negative: a second identical chore in the same phase is refused; a chore without an available qualified operator returns `OPERATOR_NOT_QUALIFIED` with `manage_workforce`.
- Negative: collecting eggs when no laying batch exists returns `PRECONDITION_FAILED` and books no lot.
