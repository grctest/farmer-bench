# Stage 2 - Care actions

Can the agent take care actions that actually move the welfare score upward?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Care score input | `careStatus(herd, clock)` penalties | `src/farmbench/engine/livestock-welfare.ts:169-182` | source-verified |
| Procedure score input | `husbandryProcedureScore(herd.procedures, day)` | `src/farmbench/engine/livestock-welfare.ts:198-207` | source-verified |
| Facility score input | bunk/trough/creep adequacy | `src/farmbench/engine/livestock-welfare.ts:124-144` | source-verified |
| Care tasks | animal-care tool actions update the care ledger | `src/farmbench/tools/registry/animal-care.ts` (care task handlers) | source-verified |
| Procedure sale effect | `procedureSaleMultiplier` | `src/farmbench/engine/livestock-welfare.ts:234-240` | source-verified |

## Trace

The welfare score is a weighted sum of space, housing, health, bedding, SCC, care, procedure and
facility components. Care and procedure components read persisted ledgers that the animal-care
tools write, so performing care/procedures raises the score; neglect lowers it.

## Verdict

Fully functional.
