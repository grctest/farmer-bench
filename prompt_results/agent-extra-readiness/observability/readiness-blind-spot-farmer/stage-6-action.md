# Stage 6: Action

Can the named tool actually resolve the due chore and settle it in state?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| `husbandry_task` registered | Pass | `animal-care.ts:344` |
| accepts feed/water/bedding/vet/inspect | Pass | `CARE_TASKS` `care.ts:22-39` |
| records ledger and applies health effect | Pass | `care.ts:58-...`, `careTaskClaimedThisTick` `care.ts:480-489` |
| available at night | **No** | phase `M/A/E` `animal-care.ts:347` |
| water failure alternative | Pass in handler | `WATER_EMPTY` + `manage_water_ops` `animal-care.ts:384-394` |
| full 365-day action loop | Not re-probed | runtime |

## Stage trace

- Tool/schema: `husbandry_task` (`animal-care.ts:344-351`).
- Handler: validates herd, scope and task (`animal-care.ts:352-383`), then records the care task.
- Engine mutation: care ledger, reserves and health.
- Scheduler/Night caller: task hours feed crew scheduling.
- Persisted state/invariants: `careTaskClaimedThisTick` prevents double pay.
- Observation/alert: next observation reflects the updated ledger (stage 7).

**Stage verdict: partially functional.** The action exists and settles, but the readiness hint can name it outside its availability window.

