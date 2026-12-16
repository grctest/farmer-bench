# Stage 2 — Registration

Verdict: **fully functional**
Evidence: source-verified.

## Question
Does `register_species_detail` with `herdId`/`herd_id` enrol for free, gate by species, reject a repeat with `PRECONDITION_FAILED`, and can `perform_species_chore` enable the seam implicitly?

## Trace

| Element | Value |
|---|---|
| Public tools | `register_species_detail`, `perform_species_chore` (`speciesHusbandryToolEntries`) |
| Engine | `src/farmbench/engine/species-husbandry.ts#registerSpeciesDetail` |
| Species gate | layer/broiler → poultry; sheep/doe/goat → small ruminant; guardian_dog/dog → working dog |
| Cost | free enrolment |
| Repeat | second registration rejected |
| Implicit enable | `performSpeciesChore` resolves `herd.speciesDetail ?? { kind }`, so a chore works on a herd without an explicit registration and stamps the detail |
| Persisted state | `SpeciesDetailState`
| Invariant | care-state validator
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled n/a; Repeatable pass.
