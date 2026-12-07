# Stage 3 - Registration and chores

Species detail, sheep hoof/parasite chores, guardian-dog walks and feed/water/mineral actions must be gated and state-changing.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `register_species_detail`, `perform_species_chore`, `get_species_status` at `src/farmbench/tools/registry/species-husbandry.ts:25`, `:43`, `:81`; `manage_livestock` at `src/farmbench/tools/livestock/livestock.ts:86`; `husbandry_task` at `src/farmbench/tools/registry/animal-care.ts:344`. | source-verified |
| Reachable | Pass | `perform_species_chore` requires a qualified stock operator (`tools/registry/species-husbandry.ts:55-67`); chores are phase `M/A/E`. | source-verified |
| Executed | Pass | `performSpeciesChore` writes species detail, herd state and one ledger post (`src/farmbench/engine/species-husbandry.ts:275-580`). | source-verified |
| Effective | **Partial** | Species gating and chore effects are present, but the final health write uses the pre-care herd and overwrites the care task's health increment (`species-husbandry.ts:519-537`). | source-verified |
| Observable/recoverable | Pass | `PRECONDITION_FAILED`, `WRONG_SPECIES`, `INSUFFICIENT_FUNDS`; alerts name enabling tools (`species-husbandry.ts:657-789`). | source-verified |
| Settled/durable | Pass | `speciesDetail` stamps and care records persist; one charge per tool call. | source-verified |
| Repeatable/economical | Not re-probed | No runtime probe authorized. | not re-probed |

## Trace

- Public tool/schema: `perform_species_chore { herdId, choreId, operatorId, skill? }`.
- Registration/availability: order 94.7, livestock domain, phase `M/A/E`.
- Handler: registry invoke at `tools/registry/species-husbandry.ts:49`.
- Engine mutation: `performSpeciesChore` (`engine/species-husbandry.ts:275`); `recordCareTask` for bedding/foot_trim/deworm/water (`:345`, `:448`, `:452`, `:517`).
- Scheduler/Night caller: `advanceSpeciesChoresNight` for due/missed chores.
- Persisted state/invariants: `HerdState.speciesDetail`, `HerdState.care`.
- Observation/alert: `get_species_status`, `speciesChoreAlerts`.
- Ledger/NAV: labor debit / cash credit (`species-husbandry.ts:538-554`).
- Source symbol: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`.
- Evidence class: source-verified.

## Stage verdict

**Partially functional.** F12-03: care-task health recovery is overwritten. Runtime not re-probed.
