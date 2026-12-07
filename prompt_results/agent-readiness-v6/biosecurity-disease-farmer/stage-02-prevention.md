# Stage 2: Prevention

Whether vaccination, health programmes, barn hygiene, predator control and disposal actually reduce disease risk, and whether a paid task is distinguished from immunity.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `husbandry_task task=vaccinate`, `schedule_health_programme`, `run_herd_diagnostic` (`tools/registry/herd-health.ts:20-140`), `manage_predation` (`tools/registry/predation.ts`). |
| Reachable | Verified | Livestock ownership and programme prerequisites; animal-care registry handlers. |
| Executed | Verified (symbol) | `vaccinateHerd` (`engine/livestock-disease.ts:361`), `advancePredationNight` from `createLaborSystem` (`engine/labor-system.ts:505`). |
| Effective | Partial | Vaccination coverage feeds `advanceHerdDisease` (`livestock-disease.ts:226-231,277-282`), but cold-chain efficacy is not passed into the Night tick (BF-04). |
| Observable | Verified | `get_herd_health_status`, `manage_predation` status. |
| Settled | Verified | Paid tasks post cash through their handlers; vaccine records are bounded to five (`livestock-disease.ts:387`). |
| Repeatable | Verified | 30-day minimum vaccination interval (`:79,369-376`). |

## Trace

- Public tool/action: `husbandry_task task=vaccinate`, `schedule_health_programme`, `run_herd_diagnostic kind=vaccinate`, `manage_predation action=register|install|hygiene|dispose`.
- Registration/availability: livestock / animal-care domains.
- Handler: herd-health and predation registry entries.
- Engine mutation: `herd.vaccinations`, programme tasks, predator-control state, hygiene.
- Scheduler/Night caller: `advancePredationNight` (labor-system); disease tick in `advanceHerdForTick`.
- Persisted state/invariants: `HerdVaccinationRecord[]`, `healthProgramme`, predation seam.
- Observation/alert: herd-health status and notices.
- Ledger/NAV: task cost; predation install/hygiene cost.
- Source symbol: `src/farmbench/engine/livestock-disease.ts#vaccinateHerd`.
- Evidence class: source-verified.

## Verdict

Partially functional. Vaccination and predation effects are live, but fridge-excursion efficacy never reaches the primary disease roll (BF-04), so a paid dose reads as full immunity regardless of cold chain.
