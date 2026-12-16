# Stage 3 — Method choice

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do `husbandry_task task=dispose` (`renderer|compost`, compost needs fresh bedding) and `manage_predation action=dispose` (`render|compost|bury`, requires predation registration) record completion and clear the clock?

## Trace

| Element | Value |
|---|---|
| Public tools | `husbandry_task` (`animal-care.ts`), `manage_predation` (`predationToolEntries`) |
| Registration | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`; `src/farmbench/tools/registry/predation.ts#predationToolEntries` |
| Handler | `animal-care.ts` dispose branch (line 655, dispatch 1678) writes the shared duty via `recordDisposalCareTask`/`pairedDisposalClear`; `predation.ts` dispose case (line 98) |
| Engine | `src/farmbench/engine/predation.ts#DISPOSAL_METHODS` (line 134), `#chooseDisposalMethod` (line 735) |
| Prerequisite | predation disposal requires a registered predation seam; compost requires fresh bedding in the animal-care path |
| Persisted state | herd dead-stock rows retired; disposal duty cleared; method history |
| Observation/alert | duty and deadline cleared after completion |
| Ledger/NAV | method cost posts |
| Invariant | predation/waste invariants |
| Evidence class | source-verified |

## Gates
Exposed pass (two distinct vocabularies on two tools, each registered once); Reachable pass; Executed pass; Effective pass (both clear the shared clock); Observable pass; Settled pass; Repeatable pass.
