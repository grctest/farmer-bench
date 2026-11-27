# Stage 7 — Daily management chores

**Verdict: Mostly functional.** Daily husbandry chores bind labour and post wages once; sheep-specific FAMACHA/scrapie are generic care/procedure seams. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `CARE_TASK_SPECS` feed/water/deworm/shear/vet/inspect with hours/cost/health | `src/farmbench/engine/care.ts:19-35`, `:54-135` | source-verified |
| Chore ledger distinguishes performed vs neglected | `care.ts:1-16`, `:374`, `:603` | source-verified |
| Species chores incl. `parasite_check` / `hoof_check` for small ruminants | `src/farmbench/engine/species-husbandry.ts:100-143` | source-verified |
| Workforce binds qualified workers by task hours | `src/farmbench/engine/workforce.ts:254`, `:874-910` | source-verified |
| Idempotence: duplicate chore in a phase detected | `src/farmbench/engine/species-husbandry.ts:65-95` (`choreOrdinal` stamp) | source-verified |

## Full trace

- **Public tool / exact schema.** `husbandry_task` for `CARE_TASK_SPECS` tasks; `perform_species_chore` for `SPECIES_CHORES`; work orders for seasonal shearing.
- **Registration / availability.** Provider-visible care/livestock domains; worker capacity required.
- **Handler / engine mutation.** Each care task posts `labor`/`cash` once and records the task on the herd; `parasite_check` stamps `lastParasiteCheck*` and records a `deworm` care task (`species-husbandry.ts:283-287`).
- **Scheduler/Night caller.** `advanceHerdForTick` reads care staleness for health penalty; `careStatus` feeds `herdWelfare` (`livestock-welfare.ts:142-168`).
- **Persisted state + invariants.** `herd.care.recentTasks`, `speciesDetail` stamps; bounded task records.
- **Observation / alert.** `buildObservation` and species-chore alerts name the next enabling tool; blocked chores leave a recoverable unperformed state.
- **Ledger / NAV settlement.** Care wages charged once; no feed/animal minting (`care.ts` task costs are fixed).
- **Exact source symbols.** `CARE_TASK_SPECS` `care.ts:54`; `SPECIES_CHORES` `species-husbandry.ts:100`; `careStatus` `care.ts`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Annual shear is a real task (`CARE_TASK_SPECS.shear`, cost 2000, hours 1.5) plus the `shearWool` production path (stage 8), with an annual gate.
- "FAMACHA scoring" and "scrapie ID tagging" are **not** literal exposed task ids; the live equivalents are `parasite_check`/`deworm` and husbandry procedures. SH-06 (Low).
