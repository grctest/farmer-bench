# Stage 2 - Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Skill floor enforced | `operatorQualifiedForOperation` requires the mapped specialty and `worker.skill >= FIELD_WORK_MIN_SKILL` (`scheduler/index.ts:323-345`) | source-verified |
| Machine capability gate | `machineCapabilityVerdict` (`src/farmbench/engine/scheduler/machine-capability.ts`) | source-verified |
| No false spray cert gate for this role | cert gates apply only when the operation is spray (`scheduler/index.ts:327-372`) | source-verified |

## Trace

- Tool: `create_work_order`, `activate_work_order`
- Handler: scheduler
- Symbols: `operatorQualifiedForOperation`, `machineCapabilityVerdict`
- Class: source-verified

## Assessment

Pass.
