# Stage 4 - Routine procedures

Direct procedures and mustered herd-work sessions must share qualification, cash, complication and recovery rules without duplicating a procedure.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `manage_livestock` (`src/farmbench/tools/livestock/livestock.ts:86`), `manage_herd_work` (`src/farmbench/tools/registry/herd-work.ts:92`). | source-verified |
| Reachable | Pass | Procedures are species-gated and require cash/operator qualification (`src/farmbench/engine/routine-husbandry.ts:213-244`). | source-verified |
| Executed | Pass | `applyRoutineProcedure` writes bounded procedure records and a ledger cost (`routine-husbandry.ts:245-361`); herd-work sessions persist at `src/farmbench/engine/herd-work.ts:246-315`. | source-verified |
| Effective | Pass | Operator skill is read from state, never caller input (`routine-husbandry.ts:125-135`); complications are seeded and bounded (`:182-195`, `:259+`). | source-verified |
| Observable/recoverable | Pass | `SKILL_TOO_LOW`, `OPERATOR_NOT_QUALIFIED`, `SPECIES_NOT_ALLOWED`, `ALREADY_CONTAINED`, `CAPACITY_EXCEEDED`. | source-verified |
| Settled/durable | Pass | `herd.procedures` retains at most 20 records (`routine-husbandry.ts:255-258`); sessions persist. | source-verified |
| Repeatable/economical | Not re-probed | No runtime probe authorized. | not re-probed |

## Trace

- Public tool/schema: `manage_livestock` actions `dehorn|castrate|tag_id|hoof_trim|dental`; `manage_herd_work` actions `schedule|trim|weigh|drench`.
- Registration/availability: livestock domain, phase-gated.
- Handler: registry livestock husbandry (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts`) and herd-work registry.
- Engine mutation: `applyRoutineProcedure`; `scheduleHerdWorkDay`, `runHoofTrimSession`, `runWeighSession`, `runDrenchDecision`.
- Scheduler/Night caller: `advanceHerdWorkNight` (`herd-work.ts:584`).
- Persisted state/invariants: `herd.procedures`, `procedureSequence`, herd-work sessions.
- Observation/alert: procedure/complication records; due-work alerts.
- Ledger/NAV: labor/veterinary debit against cash.
- Source symbol: `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure`.
- Evidence class: source-verified.

## Stage verdict

**Fully functional at source level.** Runtime not re-probed.
