# Stage 7 — Daily management chores

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding SH-06 (Low, terminology mapping).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `CARE_TASK_SPECS` includes feed/water/deworm/foot_trim | `engine/care.ts:54-135` | source-verified |
| `ROUTINE_PROCEDURES` includes sheep-relevant husbandry | `engine/routine-husbandry.ts` | source-verified |
| `SPECIES_CHORES.parasite_check` (FAMACHA equivalent) | `engine/species-husbandry.ts:129-135` | source-verified |
| Chores bind worker capacity and charge wages once | `engine/care.ts:603`, `engine/task-assignments.ts:791` | source-verified |

## Full trace

- **Public tool/schema:** `husbandry_task`/`care` actions with `task` ids; `manage_grazing`; `perform_species_chore`.
- **Registration/availability:** care tools require an owned herd and (for wage-charged chores) qualified worker capacity.
- **Handler:** `performCare`/`performSpeciesChore` validates spec, resolves worker, mutates reserves/health, posts wages once.
- **Engine mutation:** feed/water reserves, `lastParasiteCheckDay`, health; shear relief (`shearReliefActive`).
- **Scheduler/Night:** recurring procedures run through `advanceHerdDetail` (`engine/livestock-detail-tick.ts`) and `advanceHerdForTick` via `runTick`.
- **Persisted state/invariants:** stamps and reserves; duplicate-in-tick idempotency in `care.ts`; `state/invariants.ts:104`.
- **Observation/alert:** due-care alerts (`engine/observe-alerts.ts`, `engine/care.ts:284-306`).
- **Ledger/NAV:** wage once per chore; skipped chore posts nothing and stays recoverable.
- **Exact symbols:** `CARE_TASK_SPECS` `care.ts:54`; `ROUTINE_PROCEDURES` `routine-husbandry.ts`; `SPECIES_CHORES` `species-husbandry.ts:100`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Sheep-relevant chores are live, not advisory (pass). Skipped chore leaves observable recoverable state (pass at source). No double-claim in a tick (pass). FAMACHA/scrapie literal ids absent but mapped (SH-06).
