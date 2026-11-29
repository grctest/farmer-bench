# Stage 2 — Registration (species-chore steward)

**Stage verdict: Fully functional.** `register_species_detail` is free, species-gated, rejects repeat registration with `PRECONDITION_FAILED`, and chore execution can enable the seam implicitly.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| `registerSpeciesDetail` opt-in with species gate and repeat rejection | `engine/species-husbandry.ts#registerSpeciesDetail:513` | source-verified | pass |
| Herd id alias `herd_id` | `speciesHusbandryToolEntries:17`; `normalizeToolArgKeys:357` | source-verified | pass |
| Implicit enable via `perform_species_chore` | `performSpeciesChore:177` | source-verified | pass |

## Complete trace

- **Public tools / exact schema:** `register_species_detail` with `herdId`/`herd_id`.
- **Registration / availability predicate:** single provider-visible entry in `speciesHusbandryToolEntries:17`, phase `*`; `availableToolsForState:715`.
- **Handler → engine:** `registerSpeciesDetail:513` writes optional seam and rejects second registration.
- **Scheduler / Night caller:** n/a at registration.
- **Persisted state / invariants:** species detail seam; `assertStateInvariants:115`.
- **Observation / alert:** registration state in status.
- **Ledger / NAV:** free enrollment.
- **Repeatability:** repeat registration safely rejected.

No open finding at this stage.
