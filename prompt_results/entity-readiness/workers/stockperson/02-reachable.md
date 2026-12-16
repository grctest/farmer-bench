# Stage 2 - Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Care-task mapping | `SPECIALTY_FOR_CARE_TASK` (`workforce.ts:123`, `:292`) | source-verified |
| Task-kind requirements | `SPECIALTY_TASK_REQUIREMENTS` (`src/farmbench/engine/task-assignments.ts:447-470`, `:966`) | source-verified |
| Skill floor | `setWorkerSpecialty` (`workforce.ts:1002`) | source-verified |

## Trace

- Tool: `manage_workforce roster` / `assign_task`
- Handler: duty + chore
- Symbols: `SPECIALTY_FOR_CARE_TASK`, `SPECIALTY_TASK_REQUIREMENTS`
- Class: source-verified

## Assessment

Pass for chores and care tasks.
