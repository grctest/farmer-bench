# Stages 1-2: Orientation and registration

Prompt: `76-species-chore-steward-farmer.md`.
Evidence classes: source-verified, committed-artifact, runtime-probed,
historical. No runtime probe was authorized; every claim below is
source-verified unless labelled otherwise.

## Stage 1 - Orientation

| Gate | Result | Evidence | Symbol |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `get_species_status` in `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`; `get_herd_status` in `src/farmbench/tools/registry/foundation.ts`; `get_welfare_report` in `src/farmbench/tools/registry/animal-care.ts`; `get_observation` in `src/farmbench/tools/registry/observe.ts` |
| Reachable | Pass | source-verified | `get_species_status` phase `*`; status tools are ungated reads |
| Executed | Pass | source-verified | handler returns species detail, due-chore count, contaminated egg lots |
| Effective | Partial | source-verified | `due` counts all `speciesChoreAlerts`, including pen-cleaning, neglect and yard-siting alerts, not only chore rows (Low SC-07) |
| Observable | Pass | source-verified | `speciesChoreView` projected in `src/farmbench/engine/observe-views.ts` (line ~4136) and alert rows merged at ~3409 |

Eligible species are decided by `detailKindFor` in
`src/farmbench/engine/species-husbandry.ts`: `layer`/`broiler` -> poultry,
`sheep`/`doe`/`goat` -> small ruminant, `guardian_dog`/`dog` -> working dog.
A guardian-dog herd is reachable through public acquisition:
`buy_livestock` prices the catalog animal, `HERD_CAPACITY_CAPS.guardian_dog`
is `WORKING_DOG_CAP` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`),
and the purchase persists `workingAnimal` plus `yardSiting`
(`secured` only when housing is `confined`, `sheltered` when confined or a
structure is assigned, `water` from the starter reserve). This is
source-verified reachability, not a runtime success claim.

## Stage 2 - Registration

| Gate | Result | Evidence | Symbol |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `register_species_detail` (phase `M/A/E`), `perform_species_chore` (phase `M/A/E`) in `src/farmbench/tools/registry/species-husbandry.ts` |
| Reachable | Pass | source-verified | free enrolment; no cash or inventory gate |
| Executed | Pass | source-verified | `registerSpeciesDetail` in `src/farmbench/engine/species-husbandry.ts` |
| Effective | Pass | source-verified | writes `speciesDetail: { kind }`; repeat returns `PRECONDITION_FAILED` |
| Observable | Pass | source-verified | `get_species_status` lists herds with `speciesDetail` |
| Recoverable | Pass | source-verified | `UNKNOWN_HERD` / `WRONG_SPECIES` are specific, non-destructive codes |

`register_species_detail` accepts `herdId`/`herd_id` through
`stringArgAny`. `perform_species_chore` also enables the seam implicitly:
`performSpeciesChore` builds `const detail = herd.speciesDetail ?? { kind }`
and persists the merged detail, so a chore call on an eligible herd registers
it as a side effect without charging a registration fee. This matches the tool
description.

No defect was found in registration itself. The reachability of the working-dog
chore depends on later predation registration (Stage 6, SC-04).
