# Stage 2 — Best and worst assignment and working conditions

Work-order binding enforces the 0.5 skill floor, instruction clarity is a real hours input, and fatigue follows the documented formula.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Skill gate (work orders) | `worker.skill < FIELD_WORK_MIN_SKILL` → unqualified (`scheduler/index.ts:335`) |
| Skill gate (chores) | `planChore` returns `INSUFFICIENT_SKILL` against `TASK_KIND_SPECS[kind].minSkill` (`task-assignments.ts:920-930`) |
| Vague instructions | `scoreTaskInstruction` quality → `effectiveHours *= VAGUE_HOURS_MULTIPLIER (1.5)` (`task-assignments.ts:203`, `1040-1060`); also a crew clarity factor (`scheduler/capacity.ts:380-390`) |
| Fatigue formula | `fatigueGainForHours = min(100, 5 × max(0, hours − 8))` (`labor.ts:163-168`) |
| Night recovery | 12 points (`labor.ts:336-339`) |
| Availability | `workerAvailable` (`labor.ts:465-476`) |
| Escalation | low-skill critical chores need a named contact (`task-assignments.ts:931-949`) |

## Trace

- Public action: `assign_task`, `activate_work_order`, `delegate_work_order`.
- Handler/engine: task assignments; scheduler.
- Engine mutation: `taskAssignments`, fatigue, pay.
- Scheduler/Night: binding and Night recovery.
- Persisted state/invariants: `WorkerState`, `InstructionAudit`.
- Observation/alert: rejection codes with enabling tool.
- Ledger/NAV: chore pay.
- Evidence: source-verified.

## Findings

- **FW-04 (Low):** the same vague-instruction signal is charged twice: `planChore` inflates the chore's effective hours by 1.5× (`task-assignments.ts:1054`) and `capacityResourcesForState` reduces crew hours by the vague share (`scheduler/capacity.ts:380-390`). Whether the double penalty is intended is undocumented.

## Verdict

**Fully functional.**
