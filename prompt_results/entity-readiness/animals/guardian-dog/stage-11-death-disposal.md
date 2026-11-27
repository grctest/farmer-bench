# Stage 11 — Death, disposal and disease failure

**Verdict: Mostly functional.** A dead dog stops protecting immediately and cannot become cash. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Dead guard cannot be walked | `src/farmbench/engine/species-husbandry.ts:287-296` | source-verified |
| Death clears walk stamp and reduces head | `src/farmbench/engine/predation.ts:671-689` (`withoutGuardianWalkStamp`) | source-verified |
| `guardianWalkReduction` returns 0 for head 0 / health <40 | `species-husbandry.ts:400-407` | source-verified |
| Deadstock sale code | `src/farmbench/engine/livestock-cohorts.ts:1525-1537` | source-verified |
| Disposal has a real cost | `predation.ts:519-551` | source-verified |

## Full trace

- **Public tool / exact schema.** `perform_species_chore` and `manage_predation action=dispose`; sale attempt with a dead dog refused.
- **Handler / engine mutation.** Death removes head, stamps movement, clears the guardian walk stamp; next `predationRisk` recomputes with zero contribution.
- **Night caller.** `advancePredationNight` and `advanceHerdForTick`.
- **State + invariants.** Head/status/death movement ledger; `DEADSTOCK_NOT_SALEABLE`.
- **Observation / alert.** Predation kill/death notices with next tools.
- **Ledger / NAV.** Disposal fee posted; no receivable for the dog.
- **Exact source symbols.** `withoutGuardianWalkStamp` `species-husbandry.ts:436`; `advancePredationNight` `predation.ts:595`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Rollback: a chore attempted with a dead dog returns `PRECONDITION_FAILED` before any wage posting.
- No receivable for dead dog at source. Pass.
